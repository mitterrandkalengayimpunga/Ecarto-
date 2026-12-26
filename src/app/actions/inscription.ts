"use server";

import { cleSecreteConfiguree, createAdminClient } from "@/lib/supabase/admin";
import { essaiIpAutorise } from "@/lib/limites";
import { jetonValide } from "@/lib/anti-robot";
import { alerterNouvelleDemande } from "@/lib/notifications";
import { envoyerLienVerification } from "@/lib/verification-email";
import { after } from "next/server";
import {
  estEmailProfessionnel,
  FORMAT_EMAIL,
  FORMAT_RCCM,
  FORMAT_TELEPHONE,
  FORMES_JURIDIQUES,
  motDePasseFort,
  PROVINCES,
} from "@/lib/inscription";

// Compte du directeur bloqué jusqu'à la validation par l'équipe Ecarto
// (100 ans : débloqué explicitement à l'acceptation).
const BLOCAGE_EN_ATTENTE = "876000h";
const CHAMPS_SECRETS = new Set(["mot_de_passe", "confirmation", "jeton", "site_web"]);

export type EtatDemande = {
  erreur?: string;
  champ?: string; // champ en faute, pour y placer le curseur
  envoyee?: { entreprise: string; email: string };
  // Ce qui a été saisi, pour le remettre dans le formulaire après une erreur.
  valeurs?: Record<string, string>;
  // Change à chaque réponse : le formulaire est redessiné avec les valeurs
  // (React vide sinon les listes déroulantes après l'envoi).
  jeton?: number;
};

function texte(formData: FormData, nom: string, max = 200): string {
  return String(formData.get(nom) ?? "").trim().replace(/\s+/g, " ").slice(0, max);
}

// Demande d'inscription déposée depuis le site public. L'entreprise choisit
// le mot de passe de SON compte (e-mail professionnel de l'entreprise) : le
// compte est créé tout de suite mais BLOQUÉ. Ecarto ne garde jamais le mot
// de passe (Supabase Auth le chiffre). L'équipe Ecarto vérifie le RCCM et
// l'abonnement puis accepte (compte débloqué, entreprise créée) ou refuse
// (compte supprimé). L'e-mail du directeur n'est qu'un contact.
export async function deposerDemande(etat: EtatDemande, formData: FormData): Promise<EtatDemande> {
  return { ...(await traiterDemande(etat, formData)), jeton: (etat.jeton ?? 0) + 1 };
}

async function traiterDemande(_etat: EtatDemande, formData: FormData): Promise<EtatDemande> {
  // Piège à robots : champ invisible pour un humain.
  if (texte(formData, "site_web")) return { envoyee: { entreprise: "", email: "" } };

  const d = {
    raison_sociale: texte(formData, "raison_sociale", 120),
    sigle: texte(formData, "sigle", 30) || null,
    forme_juridique: texte(formData, "forme_juridique", 20),
    rccm: texte(formData, "rccm", 40).toUpperCase(),
    id_nat: texte(formData, "id_nat", 40).toUpperCase() || null,
    nif: texte(formData, "nif", 40).toUpperCase() || null,
    adresse: texte(formData, "adresse", 200),
    ville: texte(formData, "ville", 60),
    province: texte(formData, "province", 60),
    telephone: texte(formData, "telephone", 20),
    email: texte(formData, "email", 120).toLowerCase(),
    nombre_stations: Number.parseInt(texte(formData, "nombre_stations", 4), 10),
    offre: texte(formData, "offre", 10),
    dg_nom_complet: texte(formData, "dg_nom_complet", 100),
    dg_telephone: texte(formData, "dg_telephone", 20),
    dg_email: texte(formData, "dg_email", 120).toLowerCase() || null,
    message: texte(formData, "message", 1000) || null,
  };

  const valeurs: Record<string, string> = {};
  // Les mots de passe ne sont jamais renvoyés au navigateur.
  for (const [k, v] of formData.entries())
    if (typeof v === "string" && !k.startsWith("$") && !CHAMPS_SECRETS.has(k)) valeurs[k] = v;
  const motDePasse = String(formData.get("mot_de_passe") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  const faute = (champ: string, erreur: string): EtatDemande => ({ champ, erreur, valeurs });
  if (d.raison_sociale.length < 2) return faute("raison_sociale", "Indiquez la raison sociale.");
  if (!(FORMES_JURIDIQUES as readonly string[]).includes(d.forme_juridique))
    return faute("forme_juridique", "Choisissez la forme juridique.");
  if (!FORMAT_RCCM.test(d.rccm) || !d.rccm.includes("RCCM"))
    return faute("rccm", "Numéro RCCM invalide. Exemple : CD/KNG/RCCM/23-B-01234.");
  if (d.adresse.length < 5) return faute("adresse", "Indiquez l’adresse du siège.");
  if (d.ville.length < 2) return faute("ville", "Indiquez la ville.");
  if (!(PROVINCES as readonly string[]).includes(d.province)) return faute("province", "Choisissez la province.");
  if (!FORMAT_TELEPHONE.test(d.telephone)) return faute("telephone", "Téléphone de l’entreprise invalide (ex. +243 81 234 5678).");
  if (!FORMAT_EMAIL.test(d.email)) return faute("email", "E-mail de l’entreprise invalide.");
  if (!estEmailProfessionnel(d.email))
    return faute("email", "E-mail professionnel de l’entreprise exigé (pas Gmail, Yahoo, Outlook…).");
  if (!Number.isInteger(d.nombre_stations) || d.nombre_stations < 1 || d.nombre_stations > 500)
    return faute("nombre_stations", "Nombre de stations : entre 1 et 500.");
  if (d.offre !== "station" && d.offre !== "reseau") return faute("offre", "Choisissez une offre.");
  if (d.dg_nom_complet.length < 3) return faute("dg_nom_complet", "Indiquez le nom du directeur général.");
  if (!FORMAT_TELEPHONE.test(d.dg_telephone)) return faute("dg_telephone", "Téléphone du directeur invalide.");
  if (d.dg_email && !FORMAT_EMAIL.test(d.dg_email)) return faute("dg_email", "E-mail du directeur invalide.");
  if (!motDePasseFort(motDePasse, d.email))
    return faute("mot_de_passe", "Mot de passe trop faible : suivez les critères affichés sous le champ.");
  if (confirmation !== motDePasse) return faute("confirmation", "Les deux mots de passe ne sont pas identiques.");
  if (formData.get("certification") !== "oui")
    return faute("certification", "Cochez la case pour certifier les informations.");

  // Jeton signé à l'affichage : faux, trop vieux ou renvoyé trop vite.
  if (!jetonValide(formData)) {
    return { erreur: "Le formulaire a expiré ou a été envoyé trop vite. Rechargez la page et réessayez.", valeurs };
  }

  if (!cleSecreteConfiguree()) {
    return { erreur: "L’inscription en ligne n’est pas encore ouverte. Contactez l’équipe Ecarto.", valeurs };
  }

  // Frein par connexion : 3 demandes par heure depuis une même adresse IP.
  if (!(await essaiIpAutorise("inscription", 3, 60))) {
    return { erreur: "Trop de demandes depuis cette connexion. Réessayez dans une heure.", valeurs };
  }

  const admin = createAdminClient();
  // Frein aux envois en masse : au plus 30 demandes par heure sur tout le site.
  const { count } = await admin
    .from("demandes_inscription")
    .select("id", { count: "exact", head: true })
    .gte("cree_le", new Date(Date.now() - 3600_000).toISOString());
  if ((count ?? 0) >= 30) return { erreur: "Trop de demandes en ce moment. Réessayez dans une heure.", valeurs };

  // Demande déjà en cours pour ce RCCM : rien à créer.
  const { count: enCoursRccm } = await admin
    .from("demandes_inscription")
    .select("id", { count: "exact", head: true })
    .eq("rccm", d.rccm)
    .eq("statut", "en_attente");
  if (enCoursRccm) return faute("rccm", "Une demande pour ce RCCM est déjà en cours de traitement.");

  // Compte de l'entreprise (son e-mail professionnel), bloqué jusqu'à la
  // validation. À l'acceptation, il devient le directeur général.
  const { data: cree, error: erreurCompte } = await admin.auth.admin.createUser({
    email: d.email,
    password: motDePasse,
    email_confirm: true,
    ban_duration: BLOCAGE_EN_ATTENTE,
    user_metadata: { nom_complet: d.dg_nom_complet },
  });
  if (erreurCompte || !cree.user) {
    const existe = erreurCompte?.code === "email_exists" || erreurCompte?.status === 422;
    // Ne pas révéler qu'un compte existe : même réponse qu'une réussite,
    // et l'équipe Ecarto est prévenue pour rappeler l'entreprise.
    if (existe) {
      after(() => alerterNouvelleDemande(d, "Adresse déjà liée à un compte Ecarto : aucune demande créée. Rappelez l’entreprise."));
      return { envoyee: { entreprise: d.raison_sociale, email: d.email } };
    }
    if (erreurCompte?.code === "weak_password")
      return faute("mot_de_passe", "Mot de passe refusé car trop courant. Choisissez-en un autre.");
    return { erreur: "La demande n’a pas pu être enregistrée. Réessayez dans un instant.", valeurs };
  }

  const { data: demande, error } = await admin
    .from("demandes_inscription")
    .insert({ ...d, dg_user_id: cree.user.id })
    .select("id")
    .single();
  if (error || !demande) {
    // Pas de compte sans demande.
    await admin.auth.admin.deleteUser(cree.user.id);
    if (error?.code === "23505") {
      return faute("rccm", "Une demande pour ce RCCM est déjà en cours de traitement.");
    }
    return { erreur: "La demande n’a pas pu être enregistrée. Vérifiez les champs et réessayez.", valeurs };
  }
  // Après la réponse : alerte à l'équipe Ecarto (e-mail, WhatsApp) et lien
  // de vérification envoyé à l'e-mail de l'entreprise.
  after(() => alerterNouvelleDemande(d));
  after(() => envoyerLienVerification({ id: demande.id, email: d.email, raison_sociale: d.raison_sociale }));
  return { envoyee: { entreprise: d.raison_sociale, email: d.email } };
}
