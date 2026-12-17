"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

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
  if (!email || !motDePasse) return { erreur: "Saisissez l'e-mail et le mot de passe." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password: motDePasse });
  // Message volontairement vague : ne pas dire si le compte existe.
  if (error) return { erreur: "Identifiants incorrects." };

  redirect(cheminSur(formData.get("suite")));
}

export async function seDeconnecter() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/connexion");
}
