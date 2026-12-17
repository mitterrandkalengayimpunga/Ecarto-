// Types de la base Supabase, d'après supabase/migrations/0002_ecarto.sql.
// Écrits à la main tant que la migration n'est pas appliquée : à régénérer
// ensuite avec l'outil Supabase « generate_typescript_types ».

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type RoleMembre =
  | "vendeur"
  | "chef_site"
  | "comptable"
  | "directeur_financier"
  | "directeur_general";
export type Produit = "essence" | "gasoil" | "petrole";
export type PeriodePoste = "matin" | "soir" | "nuit";
export type StatutPoste = "ouvert" | "cloture";
export type StatutService = "en_cours" | "caisse_rendue";
export type MomentJauge = "ouverture" | "fermeture";
export type MoyenPaiement = "especes" | "mobile_money" | "carte" | "bon_credit";
export type StatutCorrection = "en_attente" | "validee" | "refusee";
export type TableCorrigeable = "releves_index" | "jauges" | "livraisons" | "encaissements";

export const ROLES_DIRECTION: readonly RoleMembre[] = [
  "comptable",
  "directeur_financier",
  "directeur_general",
];

// Outil : construit Row / Insert / Update d'une table.
// `Requis` : colonnes obligatoires à l'insertion (pas de valeur par défaut ni de trigger).
type Table<Row, Requis extends keyof Row> = {
  Row: Row;
  Insert: Pick<Row, Requis> & Partial<Omit<Row, Requis>>;
  Update: Partial<Row>;
  Relationships: [];
};

type Horodatage = { saisi_le: string | null; recu_le: string };

export type Entreprise = {
  id: string;
  nom: string;
  devise: string;
  fuseau: string;
  seuil_cuve_pct: number;
  seuil_caisse: number;
  cree_le: string;
};

export type Station = {
  id: string;
  entreprise_id: string;
  nom: string;
  ville: string | null;
  adresse: string | null;
  cree_le: string;
};

export type Membre = {
  id: string;
  entreprise_id: string;
  user_id: string;
  role: RoleMembre;
  matricule: string;
  nom_complet: string;
  station_id: string | null;
  actif: boolean;
  cree_le: string;
};

export type Cuve = {
  id: string;
  entreprise_id: string;
  station_id: string;
  nom: string | null;
  produit: Produit;
  capacite_litres: number;
  bareme: { cm: number; litres: number }[];
  cree_le: string;
};

export type Pistolet = {
  id: string;
  entreprise_id: string;
  station_id: string;
  cuve_id: string;
  numero: string;
  dernier_index: number;
  index_max: number | null;
  actif: boolean;
  cree_le: string;
};

export type PrixProduit = {
  id: string;
  entreprise_id: string;
  produit: Produit;
  prix_litre: number;
  depuis: string;
  cree_le: string;
};

export type Poste = {
  id: string;
  entreprise_id: string;
  station_id: string;
  chef_site_id: string | null;
  date_poste: string;
  periode: PeriodePoste;
  statut: StatutPoste;
  observation: string | null;
  client_uuid: string;
  cloture_le: string | null;
  cloture_par: string | null;
  cree_le: string;
} & Horodatage;

export type Affectation = {
  id: string;
  entreprise_id: string;
  station_id: string;
  poste_id: string;
  pistolet_id: string;
  vendeur_id: string;
  cree_le: string;
};

export type ServiceVendeur = {
  id: string;
  entreprise_id: string;
  station_id: string;
  poste_id: string;
  vendeur_id: string;
  statut: StatutService;
  client_uuid: string;
  rendu_le: string | null;
  cree_le: string;
} & Horodatage;

export type ReleveIndex = {
  id: string;
  entreprise_id: string;
  station_id: string;
  service_id: string;
  pistolet_id: string;
  index_debut: number;
  index_fin: number | null;
  photo_debut: string | null;
  photo_fin: string | null;
  remise_zero: boolean;
  client_uuid: string;
  cree_le: string;
} & Horodatage;

export type Jauge = {
  id: string;
  entreprise_id: string;
  station_id: string;
  poste_id: string;
  cuve_id: string;
  moment: MomentJauge;
  mesure_cm: number;
  litres: number;
  client_uuid: string;
  cree_le: string;
} & Horodatage;

export type Livraison = {
  id: string;
  entreprise_id: string;
  station_id: string;
  poste_id: string;
  cuve_id: string;
  litres: number;
  numero_bon: string;
  photo_bon: string | null;
  client_uuid: string;
  cree_le: string;
} & Horodatage;

export type Encaissement = {
  id: string;
  entreprise_id: string;
  station_id: string;
  service_id: string;
  moyen: MoyenPaiement;
  montant: number;
  client_uuid: string;
  cree_le: string;
} & Horodatage;

export type Correction = {
  id: string;
  entreprise_id: string;
  station_id: string;
  poste_id: string;
  table_cible: TableCorrigeable;
  ligne_id: string;
  ancienne_valeur: Json;
  nouvelle_valeur: Json;
  raison: string;
  demandee_par: string | null;
  validee_par: string | null;
  valide_le: string | null;
  statut: StatutCorrection;
  cree_le: string;
};

export type JournalAudit = {
  id: number;
  entreprise_id: string | null;
  user_id: string | null;
  action: string;
  table_cible: string;
  ligne_id: string | null;
  details: Json;
  cree_le: string;
};

export type EcartVendeur = {
  service_id: string;
  entreprise_id: string;
  station_id: string;
  poste_id: string;
  vendeur_id: string;
  date_poste: string;
  periode: PeriodePoste;
  statut: StatutService;
  litres_vendus: number;
  montant_attendu: number;
  montant_encaisse: number;
  ecart_caisse: number;
  prix_manquant: boolean;
};

export type EcartCuve = {
  poste_id: string;
  entreprise_id: string;
  station_id: string;
  cuve_id: string;
  produit: Produit;
  stock_ouverture: number | null;
  litres_livres: number;
  stock_fermeture: number | null;
  litres_sortis: number | null;
  litres_vendus: number;
  ecart_litres: number | null;
};

export type EcartPoste = {
  poste_id: string;
  entreprise_id: string;
  station_id: string;
  date_poste: string;
  periode: PeriodePoste;
  statut: StatutPoste;
  litres_vendus_index: number;
  litres_sortis_cuves: number | null;
  ecart_cuve: number | null;
  montant_attendu: number;
  montant_encaisse: number;
  ecart_caisse: number;
  alerte: boolean;
};

export type LitresReleve = {
  releve_id: string;
  entreprise_id: string;
  station_id: string;
  service_id: string;
  poste_id: string;
  vendeur_id: string;
  pistolet_id: string;
  cuve_id: string;
  produit: Produit;
  litres: number | null;
};

type Vue<Row> = { Row: Row; Relationships: [] };

// entreprise_id et station_id des saisies sont imposés par la base : optionnels à l'insertion.
export type Database = {
  public: {
    Tables: {
      entreprises: Table<Entreprise, "nom">;
      stations: Table<Station, "entreprise_id" | "nom">;
      membres: Table<Membre, "entreprise_id" | "user_id" | "role" | "matricule" | "nom_complet">;
      cuves: Table<Cuve, "station_id" | "produit" | "capacite_litres">;
      pistolets: Table<Pistolet, "station_id" | "cuve_id" | "numero">;
      prix_produits: Table<PrixProduit, "entreprise_id" | "produit" | "prix_litre" | "depuis">;
      postes: Table<Poste, "station_id" | "date_poste" | "periode" | "client_uuid">;
      affectations: Table<Affectation, "poste_id" | "pistolet_id" | "vendeur_id">;
      services_vendeur: Table<ServiceVendeur, "poste_id" | "vendeur_id" | "client_uuid">;
      releves_index: Table<ReleveIndex, "service_id" | "pistolet_id" | "index_debut" | "client_uuid">;
      jauges: Table<Jauge, "poste_id" | "cuve_id" | "moment" | "mesure_cm" | "client_uuid">;
      livraisons: Table<Livraison, "poste_id" | "cuve_id" | "litres" | "numero_bon" | "client_uuid">;
      encaissements: Table<Encaissement, "service_id" | "moyen" | "montant" | "client_uuid">;
      corrections: Table<
        Correction,
        "poste_id" | "table_cible" | "ligne_id" | "nouvelle_valeur" | "raison"
      >;
      journal_audit: {
        Row: JournalAudit;
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: {
      litres_releves: Vue<LitresReleve>;
      ecarts_vendeurs: Vue<EcartVendeur>;
      ecarts_cuves: Vue<EcartCuve>;
      ecarts_postes: Vue<EcartPoste>;
    };
    Functions: Record<string, never>;
    Enums: {
      role_membre: RoleMembre;
      produit: Produit;
      periode_poste: PeriodePoste;
      statut_poste: StatutPoste;
      statut_service: StatutService;
      moment_jauge: MomentJauge;
      moyen_paiement: MoyenPaiement;
      statut_correction: StatutCorrection;
    };
    CompositeTypes: Record<string, never>;
  };
};
