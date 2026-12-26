import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/lib/types";
import { supabaseConfigure, supabasePublishableKey, supabaseUrl } from "@/lib/env";

// Pages accessibles sans être connecté.
const PAGES_PUBLIQUES = ["/", "/connexion", "/fonctionnement", "/offres", "/a-propos", "/contact", "/verifier-email"];
const PAGE_MOT_DE_PASSE = "/mot-de-passe";

// Rafraîchit la session Supabase à chaque requête et renvoie vers
// /connexion quand une page protégée est demandée sans session.
// Ce n'est qu'un confort de navigation : la vraie barrière est la RLS.
export async function mettreAJourSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (!supabaseConfigure()) return response;

  const supabase = createServerClient<Database>(supabaseUrl(), supabasePublishableKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // getClaims vérifie la signature du jeton : ne rien placer entre
  // createServerClient et cet appel.
  const { data } = await supabase.auth.getClaims();
  const connecte = Boolean(data?.claims);

  const chemin = request.nextUrl.pathname;
  // Les tâches planifiées ont leur propre contrôle (secret CRON_SECRET).
  const publique = PAGES_PUBLIQUES.includes(chemin) || chemin.startsWith("/api/taches/");

  if (!connecte && !publique) {
    const url = request.nextUrl.clone();
    url.pathname = "/connexion";
    url.searchParams.set("suite", chemin);
    return NextResponse.redirect(url);
  }

  // Mot de passe provisoire (compte créé par l'équipe Ecarto ou la direction) :
  // rien d'autre n'est accessible tant qu'il n'est pas changé. Le drapeau est
  // dans app_metadata, que l'utilisateur ne peut pas modifier lui-même.
  const provisoire = data?.claims?.app_metadata?.mot_de_passe_provisoire === true;
  if (connecte && provisoire && chemin !== PAGE_MOT_DE_PASSE) {
    const url = request.nextUrl.clone();
    url.pathname = PAGE_MOT_DE_PASSE;
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}
