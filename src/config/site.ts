// Configuration du produit : nom, textes, pays, devise et offres.
// Les prix sont des HYPOTHÈSES à tester dans les 17 conversations,
// jamais des promesses (cahier des charges, document A).

export type Plan = {
  id: "station" | "reseau";
  nom: string;
  prixUsd: number;
  unite: string;
  fraisMiseEnRouteUsd?: number;
  description: string;
  inclus: string[];
  disponible: boolean;
  hypothese: boolean;
};

export const siteConfig = {
  nom: "Ecarto", // provisoire : marque, OAPI et nom de domaine à vérifier
  slogan: "Chaque litre, chaque franc, chaque soir.",
  description:
    "Ecarto compare à chaque poste les index des pompes, la jauge des cuves et la caisse de chaque vendeur, et envoie l’écart à la direction chaque soir.",
  pays: "République démocratique du Congo",
  codePays: "CD",
  devise: "CDF",
  locale: "fr-CD",
  fuseau: "Africa/Kinshasa",
  plans: [
    {
      id: "station",
      nom: "Station",
      prixUsd: 40,
      unite: "par station et par mois",
      fraisMiseEnRouteUsd: 50,
      description: "Pour l’entreprise qui exploite de 2 à 10 stations.",
      inclus: [
        "Comptes vendeurs illimités",
        "Saisie des index avec photo, même sans réseau",
        "Écart à trois : index, cuve, caisse",
        "Rapport du soir sur WhatsApp et export Excel",
        "Mise en route : 50 $ par station (une seule fois)",
      ],
      disponible: true,
      hypothese: true,
    },
    {
      id: "reseau",
      nom: "Réseau",
      prixUsd: 60,
      unite: "par station et par mois",
      description: "Pour les distributeurs de 20 stations et plus.",
      inclus: [
        "Tout le plan Station",
        "Zones et chefs de département",
        "Envoi automatique du rapport à heure fixe",
      ],
      disponible: false, // arrive après les 10 premiers clients
      hypothese: true,
    },
  ] satisfies Plan[],
} as const;

export type SiteConfig = typeof siteConfig;
