import "server-only";

import { cache } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// La porte de /admin. Trois contrôles côté serveur :
// 1. src/proxy.ts renvoie vers /connexion sans session ;
// 2. le layout et CHAQUE lecture appellent exigerAdmin() : pas admin = 404
//    (un curieux ne doit même pas savoir que /admin existe) ;
// 3. CHAQUE action revérifie avec adminConnecte() avant d'agir.
// La vérification se fait dans la base (est_admin() lit la table admins,
// que personne ne peut lire ni modifier depuis le site).

export const adminConnecte = cache(async (): Promise<string | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;
  const { data: estAdmin, error } = await supabase.rpc("est_admin");
  return !error && estAdmin === true ? userId : null;
});

export async function exigerAdmin(): Promise<string> {
  const userId = await adminConnecte();
  if (!userId) notFound();
  return userId;
}

// E-mail du compte admin connecté (affiché en bas de la barre latérale).
export const emailAdmin = cache(async (): Promise<string | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = data?.claims?.email;
  return typeof email === "string" ? email : null;
});
