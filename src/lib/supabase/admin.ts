import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types";
import { supabaseUrl } from "@/lib/env";

// Client « serveur » avec la clé secrète : il PASSE la RLS.
// Réservé aux actions qui ne peuvent pas se faire au nom de l'utilisateur
// (créer un compte, inscrire une entreprise). Toujours vérifier AVANT
// l'appel que l'utilisateur connecté a le droit de le faire.
// `server-only` fait échouer la compilation si ce fichier est importé
// dans un composant du navigateur.

export function cleSecreteConfiguree(): boolean {
  return Boolean(process.env.SUPABASE_SECRET_KEY);
}

export function createAdminClient() {
  const cle = process.env.SUPABASE_SECRET_KEY;
  if (!cle) throw new Error("SUPABASE_SECRET_KEY manque (variables d’environnement du serveur).");
  return createClient<Database>(supabaseUrl(), cle, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
