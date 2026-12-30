import type { MoyenPaiement, PeriodePoste, Produit } from "@/lib/types";

export const NOMS_PRODUITS: Record<Produit, string> = {
  essence: "Essence",
  gasoil: "Gasoil",
  petrole: "Pétrole",
};

export const NOMS_PERIODES: Record<PeriodePoste, string> = {
  matin: "Matin",
  soir: "Soir",
  nuit: "Nuit",
};

export const NOMS_MOYENS: Record<MoyenPaiement, string> = {
  especes: "Espèces",
  mobile_money: "Mobile money",
  carte: "Carte",
  bon_credit: "Bon ou crédit",
};

export const LIBELLES_TERRAIN: Partial<Record<string, string>> = {
  vendeur: "Pompiste",
  chef_site: "Chef de site",
};
