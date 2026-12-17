"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { cleSecreteConfiguree, createAdminClient } from "@/lib/supabase/admin";
import { estDirection, lireSession, LIBELLES_ROLES } from "@/lib/membre";
import { motDePasseProvisoire } from "@/lib/mot-de-passe";
import type { RoleMembre } from "@/lib/types";

export type EtatEquipe = {
  erreur?: string;
  ok?: string;
  // Affiché UNE fois à la direction, jamais enregistré en clair.
  identifiants?: { nom: string; email: string; motDePasse: string };
};

// Rôles que la direction ajoute depuis cet écran. Les pompistes auront
// leur connexion par matricule et code (prompt 4), ajoutée plus tard.
const ROLES_AJOUTABLES: readonly RoleMembre[] = [
  "comptable",
  "agent_comptable",
  "directeur_financier",
  "directeur_general",
  "chef_site",
];

function texte(formData: FormData, nom: string): string {
  return String(formData.get(nom) ?? "").trim();
}

// Contrôle rapide côté serveur. La vraie barrière reste la RLS : toutes les
// écritures ci-dessous passent par le client de l'utilisateur connecté.
async function direction() {
  const session = await lireSession();
  if (!session?.membre || !estDirection(session.membre)) return null;
  return session.membre;
}

export async function ajouterMembre(_etat: EtatEquipe, formData: FormData): Promise<EtatEquipe> {
  const moi = await direction();
  if (!moi) return { erreur: "Accès réservé à la direction." };
  if (!cleSecreteConfiguree()) {
    return { erreur: "Le serveur n'est pas configuré (clé secrète absente). Voir .env.example." };
  }

  const role = texte(formData, "role") as RoleMembre;
  const nomComplet = texte(formData, "nom_complet");
  const matricule = texte(formData, "matricule").toUpperCase();
  const telephone = texte(formData, "telephone");
  const email = texte(formData, "email").toLowerCase();
  const station = texte(formData, "station") || null;
  const stationsSuivies = formData.getAll("stations_suivies").map(String).filter(Boolean);

  if (!ROLES_AJOUTABLES.includes(role)) return { erreur: "Choisissez un rôle." };
  if (!nomComplet || !matricule || !email) {
    return { erreur: "Nom, matricule et e-mail sont obligatoires." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erreur: "Adresse e-mail invalide." };
  if (!/^[A-Z0-9-]{2,20}$/.test(matricule)) {
    return { erreur: "Matricule : 2 à 20 lettres, chiffres ou tirets (ex. CPT002)." };
  }
  if (telephone && !/^\+?[0-9 ]{6,20}$/.test(telephone)) {
    return { erreur: "Téléphone : chiffres et espaces, avec + au début (ex. +243 81 234 5678)." };
  }
  if (role === "chef_site" && !station) return { erreur: "Choisissez la station du chef de site." };

  const supabase = await createClient();

  // Le matricule est unique dans l'entreprise : on le vérifie avant de
  // créer un compte, pour ne pas avoir à le retirer ensuite.
  const { data: dejaPris } = await supabase
    .from("membres")
    .select("id")
    .eq("entreprise_id", moi.entreprise_id)
    .eq("matricule", matricule)
    .maybeSingle();
  if (dejaPris) return { erreur: `Le matricule ${matricule} est déjà utilisé.` };

  // 1. Le compte de connexion (seul le serveur peut le créer).
  const admin = createAdminClient();
  const motDePasse = motDePasseProvisoire();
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
      erreur: existe ? "Un compte existe déjà avec cet e-mail." : "Le compte n'a pas pu être créé.",
    };
  }

  // 2. La fiche de membre, écrite au nom de la direction (RLS).
  const { data: membre, error: erreurMembre } = await supabase
    .from("membres")
    .insert({
      entreprise_id: moi.entreprise_id,
      user_id: cree.user.id,
      role,
      matricule,
      nom_complet: nomComplet,
      telephone: telephone || null,
      station_id: role === "chef_site" ? station : null,
    })
    .select("id")
    .single();
  if (erreurMembre || !membre) {
    await admin.auth.admin.deleteUser(cree.user.id);
    return { erreur: "Le membre n'a pas pu être ajouté. Rien n'a été créé." };
  }

  // 3. Les stations que suit un agent comptable.
  let avertissement = "";
  if (role === "agent_comptable" && stationsSuivies.length > 0) {
    const { error } = await supabase.from("stations_suivies").insert(
      stationsSuivies.map((station_id) => ({
        entreprise_id: moi.entreprise_id,
        membre_id: membre.id,
        station_id,
      })),
    );
    if (error) avertissement = " Les stations n'ont pas pu être affectées : réessayez ci-dessous.";
  }

  revalidatePath("/equipe");
  return {
    ok: `${nomComplet} ajouté(e) comme ${LIBELLES_ROLES[role].toLowerCase()}.${avertissement}`,
    identifiants: { nom: nomComplet, email, motDePasse },
  };
}

export async function affecterStation(_etat: EtatEquipe, formData: FormData): Promise<EtatEquipe> {
  const moi = await direction();
  if (!moi) return { erreur: "Accès réservé à la direction." };
  const membreId = texte(formData, "membre_id");
  const stationId = texte(formData, "station_id");
  if (!stationId) return { erreur: "Choisissez une station." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("stations_suivies")
    .insert({ entreprise_id: moi.entreprise_id, membre_id: membreId, station_id: stationId });
  if (error) {
    return {
      erreur: error.code === "23505" ? "Cette station est déjà suivie." : "La station n'a pas pu être affectée.",
    };
  }
  revalidatePath("/equipe");
  return { ok: "Station affectée." };
}

export async function retirerStation(_etat: EtatEquipe, formData: FormData): Promise<EtatEquipe> {
  const moi = await direction();
  if (!moi) return { erreur: "Accès réservé à la direction." };
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("stations_suivies")
    .delete({ count: "exact" })
    .eq("id", texte(formData, "id"));
  if (error || !count) return { erreur: "La station n'a pas pu être retirée." };
  revalidatePath("/equipe");
  return { ok: "Station retirée." };
}

// Un membre n'est jamais supprimé : il est désactivé (et peut être réactivé).
export async function changerActif(_etat: EtatEquipe, formData: FormData): Promise<EtatEquipe> {
  const moi = await direction();
  if (!moi) return { erreur: "Accès réservé à la direction." };
  const id = texte(formData, "id");
  const actif = texte(formData, "actif") === "oui";
  if (id === moi.id) return { erreur: "Vous ne pouvez pas vous désactiver vous-même." };

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("membres")
    .update({ actif }, { count: "exact" })
    .eq("id", id);
  if (error) {
    return {
      erreur: error.message.includes("au moins un membre actif de la direction")
        ? "L'entreprise doit garder au moins un membre actif de la direction."
        : "Le changement n'a pas pu être enregistré.",
    };
  }
  if (!count) return { erreur: "Membre introuvable." };
  revalidatePath("/equipe");
  return { ok: actif ? "Membre réactivé." : "Membre désactivé : il ne peut plus rien voir." };
}
