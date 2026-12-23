"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cleSecreteConfiguree, createAdminClient } from "@/lib/supabase/admin";
import {
  emailPompiste,
  FORMAT_CODE_ENTREPRISE,
  FORMAT_CODE_PERSONNEL,
  FORMAT_MATRICULE,
  identifiantPompiste,
  motDePassePompiste,
} from "@/lib/pompiste";

export type EtatConnexion = { erreur?: string };

// N'accepte qu'un chemin interne, pour éviter une redirection vers un autre site.
function cheminSur(suite: FormDataEntryValue | null): string {
  const v = typeof suite === "string" ? suite : "";
  return v.startsWith("/") && !v.startsWith("//") ? v : "/tableau-de-bord";
}

export async function seConnecter(
  _etat: EtatConnexion,
  formData: FormData,
): Promise<EtatConnexion> {
  const email = String(formData.get("email") ?? "").trim();
  const motDePasse = String(formData.get("mot_de_passe") ?? "");
  if (!email || !motDePasse) return { erreur: "Saisissez l’e-mail et le mot de passe." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password: motDePasse });
  // Compte bloqué = demande d'inscription pas encore validée (on dit
  // seulement qu'une demande attend, aucune donnée de l'entreprise).
  if (error?.code === "user_banned") {
    return { erreur: "Votre demande d’inscription est en cours de validation par l’équipe Ecarto." };
  }
  // Message volontairement vague : ne pas dire si le compte existe.
  if (error) return { erreur: "Identifiants incorrects." };

  redirect(cheminSur(formData.get("suite")));
}

// Connexion d'un pompiste : code entreprise + matricule + code à 6 chiffres.
// Après 5 échecs, l'identifiant est bloqué 15 minutes (24 h après 10).
export async function seConnecterPompiste(
  _etat: EtatConnexion,
  formData: FormData,
): Promise<EtatConnexion> {
  const entreprise = String(formData.get("entreprise") ?? "").trim().toUpperCase();
  const matricule = String(formData.get("matricule") ?? "").trim().toUpperCase();
  const code = String(formData.get("code") ?? "").trim();
  if (!FORMAT_CODE_ENTREPRISE.test(entreprise)) return { erreur: "Code entreprise : 6 caractères." };
  if (!FORMAT_MATRICULE.test(matricule)) return { erreur: "Matricule invalide." };
  if (!FORMAT_CODE_PERSONNEL.test(code)) return { erreur: "Le code personnel compte 6 chiffres." };
  if (!cleSecreteConfiguree()) return { erreur: "Connexion des pompistes indisponible : serveur non configuré." };

  const admin = createAdminClient();
  const identifiant = identifiantPompiste(entreprise, matricule);
  const { data: autorisee, error: erreurVerrou } = await admin.rpc("connexion_autorisee", {
    p_identifiant: identifiant,
  });
  if (erreurVerrou) return { erreur: "Connexion impossible pour l’instant. Réessayez." };
  if (!autorisee) {
    return { erreur: "Trop d’essais. Réessayez plus tard ou demandez un nouveau code à la direction." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: emailPompiste(entreprise, matricule),
    password: motDePassePompiste(entreprise, code),
  });
  await admin.rpc("noter_connexion", { p_identifiant: identifiant, p_reussie: !error });
  if (error) return { erreur: "Matricule ou code incorrect." };

  redirect("/mon-service");
}

export async function seDeconnecter() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/connexion");
}
