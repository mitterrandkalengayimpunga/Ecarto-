"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cleSecreteConfiguree, createAdminClient } from "@/lib/supabase/admin";
import { essaiIpAutorise } from "@/lib/limites";
import {
  ancienMotDePassePompiste,
  emailPompiste,
  FORMAT_CODE_ENTREPRISE,
  FORMAT_CODE_PERSONNEL,
  FORMAT_MATRICULE,
  identifiantPompiste,
  motDePassePompiste,
  secretPompisteConfigure,
} from "@/lib/pompiste";

export type EtatConnexion = { erreur?: string };

// N'accepte qu'un chemin interne connu, pour éviter une redirection vers un
// autre site (« //site », « /\site », tabulations… sont tous refusés).
const DEBUTS_PERMIS = ["/tableau-de-bord", "/equipe", "/stations", "/ma-station", "/mon-service", "/saisie", "/admin", "/administration", "/mot-de-passe"];
function cheminSur(suite: FormDataEntryValue | null): string {
  const v = typeof suite === "string" ? suite : "";
  if (!/^\/[A-Za-z0-9\-/?=&%._]*$/.test(v) || v.startsWith("//")) return "/tableau-de-bord";
  const base = "https://ecarto.invalid";
  const u = new URL(v, base);
  if (u.origin !== base) return "/tableau-de-bord";
  return DEBUTS_PERMIS.some((d) => u.pathname === d || u.pathname.startsWith(`${d}/`)) ? u.pathname + u.search : "/tableau-de-bord";
}

export async function seConnecter(
  _etat: EtatConnexion,
  formData: FormData,
): Promise<EtatConnexion> {
  const email = String(formData.get("email") ?? "").trim();
  const motDePasse = String(formData.get("mot_de_passe") ?? "");
  if (!email || !motDePasse) return { erreur: "Saisissez l’e-mail et le mot de passe." };
  if (email.length > 254 || motDePasse.length > 72) return { erreur: "Identifiants incorrects." };
  if (!(await essaiIpAutorise("connexion", 20, 15))) {
    return { erreur: "Trop d’essais depuis cette connexion. Réessayez dans un quart d’heure." };
  }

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

  if (!(await essaiIpAutorise("pompiste", 30, 15))) {
    return { erreur: "Trop d’essais depuis ce téléphone. Réessayez dans un quart d’heure." };
  }

  const admin = createAdminClient();
  const identifiant = identifiantPompiste(entreprise, matricule);
  // L'essai est compté AVANT la tentative, dans une opération verrouillée :
  // des requêtes simultanées ne peuvent pas dépasser la limite.
  const { data: autorisee, error: erreurVerrou } = await admin.rpc("tenter_connexion", {
    p_identifiant: identifiant,
  });
  if (erreurVerrou) return { erreur: "Connexion impossible pour l’instant. Réessayez." };
  if (!autorisee) {
    return { erreur: "Trop d’essais. Réessayez plus tard ou demandez un nouveau code à la direction." };
  }

  const supabase = await createClient();
  const email = emailPompiste(entreprise, matricule);
  const nouveau = motDePassePompiste(entreprise, matricule, code);
  let { data, error } = await supabase.auth.signInWithPassword({ email, password: nouveau });
  // Compte créé avant la revue de sécurité : on essaie l'ancienne forme,
  // puis on passe le compte à la nouvelle (une seule fois).
  if (error && secretPompisteConfigure()) {
    ({ data, error } = await supabase.auth.signInWithPassword({ email, password: ancienMotDePassePompiste(entreprise, code) }));
    if (!error && data.user) await admin.auth.admin.updateUserById(data.user.id, { password: nouveau });
  }
  if (error) return { erreur: "Matricule ou code incorrect." };
  await admin.rpc("noter_connexion", { p_identifiant: identifiant, p_reussie: true });

  // Changement de pompiste depuis la saisie : retour direct à la saisie.
  redirect(formData.get("suite") === "/saisie" ? "/saisie" : "/mon-service");
}

// Téléphone partagé : le pompiste suivant se connecte et revient à la saisie.
export async function changerDePompiste() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/connexion?mode=pompiste&suite=/saisie");
}

export async function seDeconnecter() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/connexion");
}
