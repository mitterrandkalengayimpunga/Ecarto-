import type { NextConfig } from "next";

// Ecarto n'active pas `cacheComponents` : chaque page dépend de l'utilisateur
// connecté et de données confidentielles (ventes, caisses). Tout est calculé
// à la requête, rien n'est mis en cache côté serveur.
// Hôte exact du projet Supabase (photos signées, API, temps réel).
const supabase = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").host;
  } catch {
    return "";
  }
})();

// En-têtes de sécurité, sur toutes les pages.
// - frame-ancestors / X-Frame-Options : interdit d'afficher Ecarto dans un
//   cadre (clickjacking sur « Désactiver », « Suspendre »…).
// - CSP : scripts, styles et polices du site seulement ; données vers
//   Supabase seulement ; aucun plugin ; formulaires vers le site seulement.
//   'unsafe-inline' reste nécessaire aux scripts d'amorçage de Next.js.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${supabase ? ` https://${supabase}` : ""}`,
  "font-src 'self'",
  `connect-src 'self'${supabase ? ` https://${supabase} wss://${supabase}` : ""}`,
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "upgrade-insecure-requests",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
      // Service worker de l'application installable : toujours la dernière
      // version, jamais gardé en cache par le navigateur ni par Vercel.
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Les photos des index et des bons viennent du stockage privé Supabase,
  // servies par des URL signées de courte durée.
  images: {
    remotePatterns: supabase ? [{ protocol: "https", hostname: supabase }] : [],
  },
};

export default nextConfig;
