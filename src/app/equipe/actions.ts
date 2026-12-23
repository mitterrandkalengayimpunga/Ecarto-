"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { cleSecreteConfiguree, createAdminClient } from "@/lib/supabase/admin";
import { estDirection, lireSessionActive, LIBELLES_ROLES } from "@/lib/membre";
import { motDePasseProvisoire } from "@/lib/mot-de-passe";
import {
  codeProvisoire,
  emailPompiste,
  identifiantPompiste,
  motDePassePompiste,
} from "@/lib/pompiste";
import type { RoleMembre } from "@/lib/types";

export type EtatEquipe = {
  erreur?: string;
  ok?: string;
  // Affiché UNE fois à la direction, jamais enregistré en clair.
  identifiants?: { nom: string; email: string; motDePasse: string };
  // Pompiste : code entreprise + matricule + code provisoire à 6 chiffres.
  pompiste?: { nom: string; entreprise: string; matricule: string; code: string };
};

// Rôles que la direction ajoute depuis cet écran. Le pompiste (vendeur)
// n'a pas d'e-mail : il se connecte par matricule et code à 6 chiffres.
const ROLES_AJOUTABLES: readonly RoleMembre[] = [
  "vendeur",
  "comptable",
  "agent_comptable",
  "directeur_financier",
  "directeur_general",
  "chef_site",
];

function texte(formData: FormData, nom: string): string {
  return String(formData.get(nom) ?? "").trim().slice(0, 200);
}

// Contrôle rapide côté serveur. La vraie barrière reste la RLS : toutes les
// écritures ci-dessous passent par le client de l'utilisateur connecté.
async function direction() {
  const session = await lireSessionActive();
  if (!session?.membre || !estDirection(session.membre)) return null;
  return session.membre;
}

export async function ajouterMembre(_etat: EtatEquipe, formData: FormData): Promise<EtatEquipe> {
  const moi = await direction();
  if (!moi) return { erreur: "Accès réservé à la direction." };
  if (!cleSecreteConfiguree()) {
    return { erreur: "Le serveur n’est pas configuré (clé secrète absente). Voir .env.example." };
  }

  const role = texte(formData, "role") as RoleMembre;
  const nomComplet = texte(formData, "nom_complet");
  const matricule = texte(formData, "matricule").toUpperCase();
  const telephone = texte(formData, "telephone");
  const email = texte(formData, "email").toLowerCase();
  const station = texte(formData, "station") || null;
  const stationsSuivies = formData.getAll("stations_suivies").map(String).filter(Boolean);

  if (!ROLES_AJOUTABLES.includes(role)) return { erreur: "Choisissez un rôle." };
  const pompiste = role === "vendeur";
  if (!nomComplet || !matricule || (!pompiste && !email)) {
    return { erreur: pompiste ? "Nom et matricule sont obligatoires." : "Nom, matricule et e-mail sont obligatoires." };
  }
  if (!pompiste && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erreur: "Adresse e-mail invalide." };
  if (!/^[A-Z0-9-]{2,20}$/.test(matricule)) {
    return { erreur: "Matricule : 2 à 20 lettres, chiffres ou tirets (ex. CPT002)." };
  }
  if (telephone && !/^\+?[0-9 ]{6,20}$/.test(telephone)) {
    return { erreur: "Téléphone : chiffres et espaces, avec + au début (ex. +243 81 234 5678)." };
  }
  const terrain = role === "chef_site" || pompiste;
  if (terrain && !station) return { erreur: "Choisissez la station." };

  const supabase = await createClient();
  const { data: entreprise } = await supabase
    .from("entreprises")
    .select("code_connexion")
    .eq("id", moi.entreprise_id)
    .single();
  if (!entreprise) return { erreur: "Entreprise introuvable." };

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
  const code = pompiste ? codeProvisoire() : "";
  const motDePasse = pompiste ? motDePassePompiste(entreprise.code_connexion, matricule, code) : motDePasseProvisoire();
  const { data: cree, error: erreurCompte } = await admin.auth.admin.createUser({
    email: pompiste ? emailPompiste(entreprise.code_connexion, matricule) : email,
    password: motDePasse,
    email_confirm: true,
    app_metadata: { mot_de_passe_provisoire: true },
    user_metadata: { nom_complet: nomComplet },
  });
  if (erreurCompte || !cree.user) {
    const existe = erreurCompte?.code === "email_exists" || erreurCompte?.status === 422;
    return {
      erreur: existe
        ? pompiste
          ? `Un compte existe déjà pour le matricule ${matricule}.`
          : "Un compte existe déjà avec cet e-mail."
        : "Le compte n’a pas pu être créé.",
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
      station_id: terrain ? station : null,
    })
    .select("id")
    .single();
  if (erreurMembre || !membre) {
    await admin.auth.admin.deleteUser(cree.user.id);
    return { erreur: "Le membre n’a pas pu être ajouté. Rien n’a été créé." };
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
    if (error) avertissement = " Les stations n’ont pas pu être affectées : réessayez ci-dessous.";
  }

  revalidatePath("/equipe");
  const ok = `Compte créé pour ${nomComplet} (${LIBELLES_ROLES[role].toLowerCase()}).${avertissement}`;
  if (pompiste) {
    return { ok, pompiste: { nom: nomComplet, entreprise: entreprise.code_connexion, matricule, code } };
  }
  return { ok, identifiants: { nom: nomComplet, email, motDePasse } };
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
      erreur: error.code === "23505" ? "Cette station est déjà suivie." : "La station n’a pas pu être affectée.",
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
  if (error || !count) return { erreur: "La station n’a pas pu être retirée." };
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
        ? "L’entreprise doit garder au moins un membre actif de la direction."
        : "Le changement n’a pas pu être enregistré.",
    };
  }
  if (!count) return { erreur: "Membre introuvable." };
  revalidatePath("/equipe");
  return { ok: actif ? "Membre réactivé." : "Membre désactivé : il ne peut plus rien voir." };
}

// Nouveau code provisoire pour un pompiste qui l'a oublié (ou bloqué).
export async function nouveauCode(_etat: EtatEquipe, formData: FormData): Promise<EtatEquipe> {
  const moi = await direction();
  if (!moi) return { erreur: "Accès réservé à la direction." };
  if (!cleSecreteConfiguree()) return { erreur: "Le serveur n’est pas configuré (clé secrète absente)." };

  // Lu au nom de la direction : la RLS ne rend que les membres de son entreprise.
  const supabase = await createClient();
  const [{ data: membre }, { data: entreprise }] = await Promise.all([
    supabase.from("membres").select("user_id, nom_complet, matricule, role").eq("id", texte(formData, "id")).maybeSingle(),
    supabase.from("entreprises").select("code_connexion").eq("id", moi.entreprise_id).single(),
  ]);
  if (!membre || membre.role !== "vendeur" || !entreprise) return { erreur: "Pompiste introuvable." };

  const admin = createAdminClient();
  const code = codeProvisoire();
  const { error } = await admin.auth.admin.updateUserById(membre.user_id, {
    password: motDePassePompiste(entreprise.code_connexion, membre.matricule, code),
    app_metadata: { mot_de_passe_provisoire: true },
  });
  if (error) return { erreur: "Le code n’a pas pu être changé." };
  // Lève un éventuel blocage après des essais ratés.
  await admin.rpc("noter_connexion", {
    p_identifiant: identifiantPompiste(entreprise.code_connexion, membre.matricule),
    p_reussie: true,
  });

  return {
    ok: "Nouveau code créé.",
    pompiste: {
      nom: membre.nom_complet,
      entreprise: entreprise.code_connexion,
      matricule: membre.matricule,
      code,
    },
  };
}

export async function changerStation(_etat: EtatEquipe, formData: FormData): Promise<EtatEquipe> {
  const moi = await direction();
  if (!moi) return { erreur: "Accès réservé à la direction." };
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("membres")
    .update({ station_id: texte(formData, "station_id") }, { count: "exact" })
    .eq("id", texte(formData, "id"))
    .in("role", ["vendeur", "chef_site"]);
  if (error || !count) return { erreur: "La station n’a pas pu être changée." };
  revalidatePath("/equipe");
  return { ok: "Station changée." };
}
