import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { ROLES_DIRECTION, type Membre } from "@/lib/types";

export type Session = {
  userId: string;
  email: string;
  // null : compte connecté mais rattaché à aucune entreprise (ou désactivé).
  membre: Membre | null;
};

// Lit l'utilisateur connecté et sa fiche de membre active, une fois par requête.
// La RLS ne rend que la propre fiche d'un vendeur ou d'un chef de site.
export const lireSession = cache(async (): Promise<Session | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: membre } = await supabase
    .from("membres")
    .select("*")
    .eq("user_id", claims.sub)
    .eq("actif", true)
    .limit(1)
    .maybeSingle();

  return { userId: claims.sub, email: String(claims.email ?? ""), membre: membre ?? null };
});

export function estDirection(membre: Membre | null): boolean {
  return membre !== null && ROLES_DIRECTION.includes(membre.role);
}

export const LIBELLES_ROLES: Record<Membre["role"], string> = {
  vendeur: "Vendeur",
  chef_site: "Chef de site",
  comptable: "Comptable",
  directeur_financier: "Directeur financier",
  directeur_general: "Directeur général",
};

// Vrai si l'utilisateur connecté est un opérateur Ecarto actif.
// La RLS ne rend que sa propre ligne de la table operateurs.
export const estOperateur = cache(async (userId: string): Promise<boolean> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("operateurs")
    .select("actif")
    .eq("user_id", userId)
    .maybeSingle();
  return data?.actif === true;
});
