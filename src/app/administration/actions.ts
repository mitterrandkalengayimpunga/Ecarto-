"use server";

import { revalidatePath } from "next/cache";
import { estOperateur, lireSessionActive } from "@/lib/membre";
import { cleSecreteConfiguree, createAdminClient } from "@/lib/supabase/admin";
import { motDePasseProvisoire } from "@/lib/mot-de-passe";
import { envoyerLienVerification, verificationPossible } from "@/lib/verification-email";

export type EtatInscription = {
  erreur?: string;
  // Affiché UNE fois à l'opérateur, jamais enregistré en clair.
  succes?: { entreprise: string; email: string; motDePasse: string };
};

function texte(formData: FormData, nom: string): string {
  return String(formData.get(nom) ?? "").trim().slice(0, 200);
}

export async function inscrireEntreprise(
  _etat: EtatInscription,
  formData: FormData,
): Promise<EtatInscription> {
  // 1. Seul un opérateur Ecarto actif peut inscrire une entreprise.
  const session = await lireSessionActive();
  if (!session || !(await estOperateur(session.userId))) {
    return { erreur: "Accès réservé à l’équipe Ecarto." };
  }
  if (!cleSecreteConfiguree()) {
    return { erreur: "Le serveur n’est pas configuré (clé secrète absente). Voir .env.example." };
  }

  // 2. Contrôle des champs.
  const entreprise = texte(formData, "entreprise");
  const nomComplet = texte(formData, "nom_complet");
  const matricule = texte(formData, "matricule").toUpperCase();
  const telephone = texte(formData, "telephone");
  const email = texte(formData, "email").toLowerCase();

  if (!entreprise || !nomComplet || !matricule || !email) {
    return { erreur: "Entreprise, nom du directeur, matricule et e-mail sont obligatoires." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erreur: "Adresse e-mail invalide." };
  if (!/^[A-Z0-9-]{2,20}$/.test(matricule)) {
    return { erreur: "Matricule : 2 à 20 lettres, chiffres ou tirets (ex. DG001)." };
  }
  if (telephone && !/^\+?[0-9 ]{6,20}$/.test(telephone)) {
    return { erreur: "Téléphone : chiffres et espaces, avec + au début (ex. +243 81 234 5678)." };
  }

  const admin = createAdminClient();
  const motDePasse = motDePasseProvisoire();

  // 3. Compte du directeur général. Mot de passe provisoire : il devra le
  //    changer à sa première connexion (drapeau dans app_metadata, que
  //    l'utilisateur ne peut pas modifier lui-même).
  const { data: cree, error: erreurCompte } = await admin.auth.admin.createUser({
    email,
    password: motDePasse,
    email_confirm: true,
    app_metadata: { mot_de_passe_provisoire: true },
    user_metadata: { nom_complet: nomComplet },
  });
  if (erreurCompte || !cree.user) {
    const existe = erreurCompte?.code === "email_exists" || erreurCompte?.status === 422;
    return {
      erreur: existe
        ? "Un compte existe déjà avec cet e-mail."
        : "Le compte du directeur n’a pas pu être créé.",
    };
  }

  // 4. Entreprise + membre directeur_general, tout ou rien (fonction SQL).
  const { error: erreurInscription } = await admin.rpc("inscrire_entreprise", {
    p_operateur: session.userId,
    p_nom_entreprise: entreprise,
    p_dg_user_id: cree.user.id,
    p_dg_nom_complet: nomComplet,
    p_dg_matricule: matricule,
    p_dg_telephone: telephone,
  });
  if (erreurInscription) {
    // Ne pas laisser un compte sans entreprise.
    await admin.auth.admin.deleteUser(cree.user.id);
    return { erreur: "L’entreprise n’a pas pu être inscrite. Rien n’a été créé." };
  }

  revalidatePath("/administration");
  return { succes: { entreprise, email, motDePasse } };
}

export type EtatTraitement = {
  erreur?: string;
  ok?: string;
  // motDePasse absent : le directeur a choisi le sien à la demande.
  succes?: { entreprise: string; email: string; motDePasse?: string };
};

// Accepter une demande déposée sur le site, tout ou rien :
// - demande récente : le compte du directeur existe déjà (mot de passe
//   choisi par lui, compte bloqué) → débloqué puis rattaché ;
// - demande ancienne (avant 0009) : compte créé ici, mot de passe provisoire.
export async function accepterDemande(_etat: EtatTraitement, formData: FormData): Promise<EtatTraitement> {
  const session = await lireSessionActive();
  if (!session || !(await estOperateur(session.userId))) return { erreur: "Accès réservé à l’équipe Ecarto." };
  if (!cleSecreteConfiguree()) return { erreur: "Le serveur n’est pas configuré (clé secrète absente)." };

  const id = texte(formData, "id");
  const matricule = texte(formData, "matricule").toUpperCase();
  if (!/^[A-Z0-9-]{2,20}$/.test(matricule)) {
    return { erreur: "Matricule du directeur : 2 à 20 lettres, chiffres ou tirets (ex. DG001)." };
  }
  if (formData.get("verifiee") !== "oui") {
    return { erreur: "Vérifiez d’abord la demande auprès de l’entreprise (appel, WhatsApp ou e-mail), puis cochez la case." };
  }

  const admin = createAdminClient();
  const { data: d } = await admin
    .from("demandes_inscription")
    .select("raison_sociale, dg_nom_complet, email, statut, dg_user_id")
    .eq("id", id)
    .maybeSingle();
  if (!d || d.statut !== "en_attente") return { erreur: "Cette demande n’est plus en attente." };

  if (d.dg_user_id) {
    const { error: erreurDeblocage } = await admin.auth.admin.updateUserById(d.dg_user_id, { ban_duration: "none" });
    if (erreurDeblocage) return { erreur: "Le compte du directeur n’a pas pu être débloqué. Rien n’a été créé." };
    const { error } = await admin.rpc("accepter_demande", {
      p_operateur: session.userId,
      p_demande: id,
      p_dg_user_id: d.dg_user_id,
      p_dg_matricule: matricule,
    });
    if (error) {
      // Revenir en arrière : le compte reste bloqué.
      await admin.auth.admin.updateUserById(d.dg_user_id, { ban_duration: "876000h" });
      return {
        erreur: error.message.includes("RCCM")
          ? "Une entreprise avec ce RCCM est déjà inscrite. Rien n’a été créé."
          : "La demande n’a pas pu être acceptée. Rien n’a été créé.",
      };
    }
    revalidatePath("/administration");
    return { succes: { entreprise: d.raison_sociale, email: d.email } };
  }

  const motDePasse = motDePasseProvisoire();
  const { data: cree, error: erreurCompte } = await admin.auth.admin.createUser({
    email: d.email,
    password: motDePasse,
    email_confirm: true,
    app_metadata: { mot_de_passe_provisoire: true },
    user_metadata: { nom_complet: d.dg_nom_complet },
  });
  if (erreurCompte || !cree.user) {
    const existe = erreurCompte?.code === "email_exists" || erreurCompte?.status === 422;
    return { erreur: existe ? "Un compte existe déjà avec l’e-mail de l’entreprise." : "Le compte n’a pas pu être créé." };
  }

  const { error } = await admin.rpc("accepter_demande", {
    p_operateur: session.userId,
    p_demande: id,
    p_dg_user_id: cree.user.id,
    p_dg_matricule: matricule,
  });
  if (error) {
    await admin.auth.admin.deleteUser(cree.user.id);
    return {
      erreur: error.message.includes("RCCM")
        ? "Une entreprise avec ce RCCM est déjà inscrite. Rien n’a été créé."
        : "La demande n’a pas pu être acceptée. Rien n’a été créé.",
    };
  }

  revalidatePath("/administration");
  return { succes: { entreprise: d.raison_sociale, email: d.email, motDePasse } };
}

export async function refuserDemande(_etat: EtatTraitement, formData: FormData): Promise<EtatTraitement> {
  const session = await lireSessionActive();
  if (!session || !(await estOperateur(session.userId))) return { erreur: "Accès réservé à l’équipe Ecarto." };
  const motif = texte(formData, "motif").slice(0, 500);
  if (motif.length < 3) return { erreur: "Indiquez le motif du refus." };

  const admin = createAdminClient();
  const { data: refusees, error } = await admin
    .from("demandes_inscription")
    .update({ statut: "refusee", motif_refus: motif, traitee_par: session.userId, traitee_le: new Date().toISOString() })
    .eq("id", texte(formData, "id"))
    .eq("statut", "en_attente")
    .select("dg_user_id");
  if (error || !refusees?.length) return { erreur: "Le refus n’a pas pu être enregistré." };
  // Le compte bloqué du directeur n'a plus de raison d'être.
  const compte = refusees[0].dg_user_id;
  if (compte) await admin.auth.admin.deleteUser(compte);
  revalidatePath("/administration");
  return { ok: "Demande refusée." };
}

// Message de contact traité (ou remis à traiter).
export async function marquerMessage(formData: FormData): Promise<void> {
  const session = await lireSessionActive();
  if (!session || !(await estOperateur(session.userId)) || !cleSecreteConfiguree()) return;
  const id = texte(formData, "id");
  if (!/^[0-9a-f-]{36}$/.test(id)) return;
  await createAdminClient()
    .from("messages_contact")
    .update({ traite: formData.get("traite") === "oui" })
    .eq("id", id);
  revalidatePath("/administration");
}

// Renvoie le lien de vérification à l'e-mail de l'entreprise (demande en attente).
export async function renvoyerVerification(_etat: EtatTraitement, formData: FormData): Promise<EtatTraitement> {
  const session = await lireSessionActive();
  if (!session || !(await estOperateur(session.userId))) return { erreur: "Accès réservé à l’équipe Ecarto." };
  if (!cleSecreteConfiguree()) return { erreur: "Clé secrète absente." };
  if (!verificationPossible()) return { erreur: "Envoi impossible : Resend ou POMPISTE_SECRET n’est pas configuré." };
  const id = texte(formData, "id");
  if (!/^[0-9a-f-]{36}$/.test(id)) return { erreur: "Demande introuvable." };
  const { data: d } = await createAdminClient()
    .from("demandes_inscription")
    .select("id, email, raison_sociale, statut, email_verifie_le")
    .eq("id", id)
    .maybeSingle();
  if (!d || d.statut !== "en_attente") return { erreur: "Demande introuvable ou déjà traitée." };
  if (d.email_verifie_le) return { ok: "Cet e-mail est déjà confirmé." };
  const envoye = await envoyerLienVerification(d);
  return envoye ? { ok: `Lien envoyé à ${d.email}.` } : { erreur: "L’envoi a échoué. Réessayez plus tard." };
}
