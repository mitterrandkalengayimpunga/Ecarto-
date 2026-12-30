import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

// Manifeste de l'application web : rend Ecarto installable sur téléphone
// (Android, iPhone) et sur ordinateur (Chrome, Edge), avec son icône et
// sans la barre du navigateur.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: siteConfig.nom,
    short_name: siteConfig.nom,
    description: siteConfig.description,
    lang: "fr",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0b2545",
    theme_color: "#0b2545",
    categories: ["business", "finance", "productivity"],
    icons: [
      { src: "/icones/icone-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icones/icone-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icones/icone-masquable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Saisie du terrain", short_name: "Saisie", url: "/saisie" },
      { name: "Se connecter", short_name: "Connexion", url: "/?acces=connexion" },
      { name: "Inscrire mon entreprise", short_name: "Inscription", url: "/?acces=inscription" },
    ],
  };
}
