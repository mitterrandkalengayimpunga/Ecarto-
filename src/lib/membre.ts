import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { cleSecreteConfiguree, createAdminClient } from "@/lib/supabase/admin";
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
  comptable: "Comptable général",
  agent_comptable: "Agent comptable",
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

// L'interface de chaque rôle (prompt 4, point 4). L'agent comptable
// partage le tableau général, limité par la base à ses stations.
export function interfaceDuRole(role: Membre["role"]): string {
  if (role === "vendeur") return "/mon-service";
  if (role === "chef_site") return "/ma-station";
  return "/tableau-de-bord";
}

// À appeler en tête de chaque page de rôle : renvoie vers la connexion,
// vers l'espace équipe, ou vers l'interface du rôle si ce n'est pas la bonne.
// La RLS reste la vraie barrière : ceci évite seulement une page vide.
export async function exigerRole(
  roles: readonly Membre["role"][],
  chemin: string,
): Promise<Session & { membre: Membre }> {
  const session = await lireSession();
  if (!session) redirect(`/connexion?suite=${encodeURIComponent(chemin)}`);
  if (!session.membre) {
    if (await estOperateur(session.userId)) redirect("/administration");
    redirect("/sans-acces");
  }
  if (!roles.includes(session.membre.role)) redirect(interfaceDuRole(session.membre.role));
  noterActivite(session.userId);
  return session as Session & { membre: Membre };
}

// « Dernière activité » vue par l'admin d'Ecarto : notée APRÈS la réponse
// (n'allonge pas la page), au plus une fois toutes les 5 minutes (la
// fonction noter_activite, réservée au serveur, ignore les appels rapprochés).
function noterActivite(userId: string) {
  if (!cleSecreteConfiguree()) return;
  after(async () => {
    await createAdminClient().rpc("noter_activite", { p_user: userId });
  });
}

// Liens de navigation de la direction et du tableau général.
export function liensNavigation(membre: Membre, actif: string) {
  const liens = [{ href: "/tableau-de-bord", libelle: "Tableau général" }];
  if (estDirection(membre)) {
    liens.push({ href: "/equipe", libelle: "Équipe" }, { href: "/stations", libelle: "Stations" });
  }
  return liens.length > 1 ? liens.map((l) => ({ ...l, actif: l.href === actif })) : [];
}
