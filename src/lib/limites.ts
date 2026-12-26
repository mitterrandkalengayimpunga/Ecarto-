import "server-only";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { cleSecreteConfiguree, createAdminClient } from "@/lib/supabase/admin";

// Limite d'essais par adresse IP (migration 0012). L'adresse n'est jamais
// stockée : seulement une empreinte SHA-256 tronquée.
// Sur Vercel, x-forwarded-for est réécrit par la plateforme (le client ne
// peut pas y glisser une fausse adresse en tête).
async function empreinteIp(): Promise<string> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "inconnue").trim();
  return createHash("sha256").update(`ecarto:${ip}`).digest("hex").slice(0, 32);
}

// Vrai si l'essai est permis. Contrôle secondaire : sans clé secrète ou si
// la base ne répond pas, on laisse passer (les autres protections restent).
export async function essaiIpAutorise(action: "connexion" | "pompiste" | "inscription" | "mot-de-passe" | "contact" | "verification-email", max: number, minutes: number) {
  if (!cleSecreteConfiguree()) return true;
  const { data, error } = await createAdminClient().rpc("essai_ip_autorise", {
    p_cle: `${action}:${await empreinteIp()}`,
    p_max: max,
    p_minutes: minutes,
  });
  return error ? true : data !== false;
}
