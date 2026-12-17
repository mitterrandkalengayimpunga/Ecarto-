// Configuration du produit : nom, textes, pays, devise et offres.
// Valeurs génériques du socle, à remplacer (prompt 2).

export type Plan = {
  id: string;
  nom: string;
  prixUsd: number;
  unite: string;
  description: string;
  inclus: string[];
  hypothese: boolean;
};

export const siteConfig = {
  nom: "Mon produit",
  slogan: "Le slogan du produit",
  description: "La description du produit en une phrase.",
  pays: "",
  devise: "USD",
  locale: "fr-FR",
  fuseau: "UTC",
  plans: [] as Plan[],
} as const;

export type SiteConfig = typeof siteConfig;
