// Types de l'application, tirés de `database.types.ts`.
// `database.types.ts` est GÉNÉRÉ depuis la base Supabase (outil
// « generate_typescript_types ») : ne pas le modifier à la main, le régénérer
// après chaque migration appliquée.
//
// Rappel : entreprise_id et station_id des saisies sont imposés par la base
// (triggers). Les types les demandent à l'insertion, la base les remplace.

import type { Enums, Tables } from "./database.types";

export type { Database, Json } from "./database.types";

export type RoleMembre = Enums<"role_membre">;
export type Produit = Enums<"produit">;
export type PeriodePoste = Enums<"periode_poste">;
export type StatutPoste = Enums<"statut_poste">;
export type StatutService = Enums<"statut_service">;
export type MomentJauge = Enums<"moment_jauge">;
export type MoyenPaiement = Enums<"moyen_paiement">;
export type StatutCorrection = Enums<"statut_correction">;
export type TableCorrigeable = "releves_index" | "jauges" | "livraisons" | "encaissements";

export const ROLES_DIRECTION: readonly RoleMembre[] = [
  "comptable",
  "directeur_financier",
  "directeur_general",
];

// Qui voit le tableau général : la direction (toute l'entreprise) et les
// agents comptables (seulement les stations qui leur sont affectées).
export const ROLES_SUIVI: readonly RoleMembre[] = [...ROLES_DIRECTION, "agent_comptable"];

export type Entreprise = Tables<"entreprises">;
export type Station = Tables<"stations">;
export type Membre = Tables<"membres">;
export type Cuve = Tables<"cuves">;
export type Pistolet = Tables<"pistolets">;
export type PrixProduit = Tables<"prix_produits">;
export type Poste = Tables<"postes">;
export type Affectation = Tables<"affectations">;
export type ServiceVendeur = Tables<"services_vendeur">;
export type ReleveIndex = Tables<"releves_index">;
export type Jauge = Tables<"jauges">;
export type Livraison = Tables<"livraisons">;
export type Encaissement = Tables<"encaissements">;
export type Correction = Tables<"corrections">;
export type JournalAudit = Tables<"journal_audit">;

// Vues des écarts (calculées par la base).
export type EcartVendeur = Tables<"ecarts_vendeurs">;
export type EcartCuve = Tables<"ecarts_cuves">;
export type EcartPoste = Tables<"ecarts_postes">;
export type LitresReleve = Tables<"litres_releves">;

// Équipe Ecarto (inscription des entreprises clientes).
export type Operateur = Tables<"operateurs">;
export type RapportEnvoye = Tables<"rapports_envoyes">;
export type StationSuivie = Tables<"stations_suivies">;
export type DemandeInscription = Tables<"demandes_inscription">;
