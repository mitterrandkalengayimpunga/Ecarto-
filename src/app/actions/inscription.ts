"use server";

import { cleSecreteConfiguree, createAdminClient } from "@/lib/supabase/admin";
import {
  FORMAT_EMAIL,
  FORMAT_RCCM,
  FORMAT_TELEPHONE,
  FORMES_JURIDIQUES,
  PROVINCES,
} from "@/lib/inscription";

export type EtatDemande = {
  erreur?: string;
  champ?: string; // champ en faute, pour y placer le curseur
  envoyee?: { entreprise: string; email: string };
  // Ce qui a été saisi, pour le remettre dans le formulaire après une erreur.
  valeurs?: Record<string, string>;
};

function texte(formData: FormData, nom: string, max = 200): string {
  return String(formData.get(nom) ?? "").trim().replace(/\s+/g, " ").slice(0, max);
}

// Demande d'inscription déposée depuis le site public. Aucun compte n'est
// créé ici : l'équipe Ecarto vérifie le RCCM et l'abonnement, puis accepte
// la demande dans son espace (création de l'entreprise et du directeur).
export async function deposerDemande(_etat: EtatDemande, formData: FormData): Promise<EtatDemande> {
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
    dg_email: texte(formData, "dg_email", 120).toLowerCase(),
    message: texte(formData, "message", 1000) || null,
  };

  const valeurs: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string" && !k.startsWith("$")) valeurs[k] = v;
  const faute = (champ: string, erreur: string): EtatDemande => ({ champ, erreur, valeurs });
  if (d.raison_sociale.length < 2) return faute("raison_sociale", "Indiquez la raison sociale.");
  if (!(FORMES_JURIDIQUES as readonly string[]).includes(d.forme_juridique))
    return faute("forme_juridique", "Choisissez la forme juridique.");
  if (!FORMAT_RCCM.test(d.rccm) || !d.rccm.includes("RCCM"))
    return faute("rccm", "Numéro RCCM invalide. Exemple : CD/KNG/RCCM/23-B-01234.");
  if (d.adresse.length < 5) return faute("adresse", "Indiquez l'adresse du siège.");
  if (d.ville.length < 2) return faute("ville", "Indiquez la ville.");
  if (!(PROVINCES as readonly string[]).includes(d.province)) return faute("province", "Choisissez la province.");
  if (!FORMAT_TELEPHONE.test(d.telephone)) return faute("telephone", "Téléphone de l'entreprise invalide (ex. +243 81 234 5678).");
  if (!FORMAT_EMAIL.test(d.email)) return faute("email", "E-mail de l'entreprise invalide.");
  if (!Number.isInteger(d.nombre_stations) || d.nombre_stations < 1 || d.nombre_stations > 500)
    return faute("nombre_stations", "Nombre de stations : entre 1 et 500.");
  if (d.offre !== "station" && d.offre !== "reseau") return faute("offre", "Choisissez une offre.");
  if (d.dg_nom_complet.length < 3) return faute("dg_nom_complet", "Indiquez le nom du directeur général.");
  if (!FORMAT_TELEPHONE.test(d.dg_telephone)) return faute("dg_telephone", "Téléphone du directeur invalide.");
  if (!FORMAT_EMAIL.test(d.dg_email)) return faute("dg_email", "E-mail du directeur invalide.");
  if (formData.get("certification") !== "oui")
    return faute("certification", "Cochez la case pour certifier les informations.");

  if (!cleSecreteConfiguree()) {
    return { erreur: "L'inscription en ligne n'est pas encore ouverte. Contactez l'équipe Ecarto.", valeurs };
  }

  const admin = createAdminClient();
  // Frein aux envois en masse : au plus 30 demandes par heure sur tout le site.
  const { count } = await admin
    .from("demandes_inscription")
    .select("id", { count: "exact", head: true })
    .gte("cree_le", new Date(Date.now() - 3600_000).toISOString());
  if ((count ?? 0) >= 30) return { erreur: "Trop de demandes en ce moment. Réessayez dans une heure.", valeurs };

  const { error } = await admin.from("demandes_inscription").insert(d);
  if (error) {
    if (error.code === "23505") {
      return faute("rccm", "Une demande pour ce RCCM est déjà en cours de traitement.");
    }
    return { erreur: "La demande n'a pas pu être enregistrée. Vérifiez les champs et réessayez.", valeurs };
  }
  return { envoyee: { entreprise: d.raison_sociale, email: d.dg_email } };
}
