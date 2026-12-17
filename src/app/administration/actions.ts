"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { estOperateur, lireSession } from "@/lib/membre";
import { cleSecreteConfiguree, createAdminClient } from "@/lib/supabase/admin";

export type EtatInscription = {
  erreur?: string;
  // Affiché UNE fois à l'opérateur, jamais enregistré en clair.
  succes?: { entreprise: string; email: string; motDePasse: string };
};

// Sans 0/O, 1/l/I : le mot de passe se dicte au téléphone sans erreur.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";

function motDePasseProvisoire(): string {
  let s = "";
  for (let i = 0; i < 12; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
}

function texte(formData: FormData, nom: string): string {
  return String(formData.get(nom) ?? "").trim();
}

export async function inscrireEntreprise(
  _etat: EtatInscription,
  formData: FormData,
): Promise<EtatInscription> {
  // 1. Seul un opérateur Ecarto actif peut inscrire une entreprise.
  const session = await lireSession();
  if (!session || !(await estOperateur(session.userId))) {
    return { erreur: "Accès réservé à l'équipe Ecarto." };
  }
  if (!cleSecreteConfiguree()) {
    return { erreur: "Le serveur n'est pas configuré (clé secrète absente). Voir .env.example." };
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
    return { erreur: "Matricule : 2 à 20 lettres, chiffres ou tirets (ex. DG001)." };
  }
  if (telephone && !/^\+?[0-9 ]{6,20}$/.test(telephone)) {
    return { erreur: "Téléphone : chiffres et espaces, avec + au début (ex. +243 81 234 5678)." };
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
        : "Le compte du directeur n'a pas pu être créé.",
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
    return { erreur: "L'entreprise n'a pas pu être inscrite. Rien n'a été créé." };
  }

  revalidatePath("/administration");
  return { succes: { entreprise, email, motDePasse } };
}
