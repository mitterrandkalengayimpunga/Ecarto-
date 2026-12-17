"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/types";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";

// Client Supabase du navigateur. Il n'a que la clé publique :
// ce qu'il peut lire ou écrire est décidé par la RLS dans la base.
export function createClient() {
  return createBrowserClient<Database>(supabaseUrl(), supabasePublishableKey());
}
