import type { NextConfig } from "next";

// Ecarto n'active pas `cacheComponents` : chaque page dépend de l'utilisateur
// connecté et de données confidentielles (ventes, caisses). Tout est calculé
// à la requête, rien n'est mis en cache côté serveur.
const nextConfig: NextConfig = {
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
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
};

export default nextConfig;
