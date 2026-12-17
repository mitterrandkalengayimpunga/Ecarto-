import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/lib/types";
import { supabaseConfigure, supabasePublishableKey, supabaseUrl } from "@/lib/env";

// Pages accessibles sans être connecté.
const PAGES_PUBLIQUES = ["/", "/connexion"];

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
  const publique = PAGES_PUBLIQUES.includes(chemin);

  if (!connecte && !publique) {
    const url = request.nextUrl.clone();
    url.pathname = "/connexion";
    url.searchParams.set("suite", chemin);
    return NextResponse.redirect(url);
  }

  return response;
}
