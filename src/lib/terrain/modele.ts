import type { Tables } from "@/lib/database.types";

// Copie locale (sur le téléphone) de ce dont le terrain a besoin pour saisir
// sans réseau. Elle ne contient que ce que la RLS laisse lire à ce compte.
export type MembreTerrain = Pick<Tables<"membres">, "id" | "entreprise_id" | "station_id" | "role" | "nom_complet" | "matricule">;
export type CuveTerrain = Pick<Tables<"cuves">, "id" | "nom" | "produit" | "capacite_litres" | "bareme">;
export type PistoletTerrain = Pick<Tables<"pistolets">, "id" | "numero" | "cuve_id" | "dernier_index" | "index_max" | "actif">;
export type PrixTerrain = Pick<Tables<"prix_produits">, "produit" | "prix_litre" | "depuis">;
export type PosteTerrain = Pick<Tables<"postes">, "id" | "date_poste" | "periode" | "statut">;
export type AffectationTerrain = Pick<Tables<"affectations">, "poste_id" | "pistolet_id" | "vendeur_id">;
export type ServiceTerrain = Pick<Tables<"services_vendeur">, "id" | "poste_id" | "vendeur_id" | "statut">;
export type ReleveTerrain = Pick<
  Tables<"releves_index">,
  "id" | "client_uuid" | "service_id" | "pistolet_id" | "index_debut" | "index_fin" | "photo_debut" | "photo_fin" | "remise_zero"
>;
export type EncaissementTerrain = Pick<Tables<"encaissements">, "id" | "client_uuid" | "service_id" | "moyen" | "montant">;
export type JaugeTerrain = Pick<Tables<"jauges">, "id" | "client_uuid" | "poste_id" | "cuve_id" | "moment" | "mesure_cm" | "litres">;
export type LivraisonTerrain = Pick<Tables<"livraisons">, "id" | "client_uuid" | "poste_id" | "cuve_id" | "litres" | "numero_bon">;
export type VendeurTerrain = Pick<Tables<"membres">, "id" | "nom_complet" | "matricule">;

export type DonneesTerrain = {
  userId: string;
  chargeLe: string;
  membre: MembreTerrain;
  stationNom: string | null;
  cuves: CuveTerrain[];
  pistolets: PistoletTerrain[];
  prix: PrixTerrain[];
  postes: PosteTerrain[];
  affectations: AffectationTerrain[];
  services: ServiceTerrain[];
  releves: ReleveTerrain[];
  encaissements: EncaissementTerrain[];
  jauges: JaugeTerrain[];
  livraisons: LivraisonTerrain[];
  vendeurs: VendeurTerrain[];
};

// Une saisie en attente d'envoi. Chaque opération est rejouable sans
// doublon : identifiants créés sur le téléphone (client_uuid) et envoi par
// « upsert » ; une opération déjà arrivée ne change rien la deuxième fois.
type Base = { entreprise_id: string; station_id: string };
export type Operation =
  | { type: "poste"; ligne: Base & { id: string; client_uuid: string; date_poste: string; periode: Tables<"postes">["periode"]; saisi_le: string } }
  | { type: "affectation"; ligne: Base & { poste_id: string; pistolet_id: string; vendeur_id: string } }
  | { type: "retrait_affectation"; ligne: { poste_id: string; pistolet_id: string } }
  | { type: "service"; ligne: Base & { id: string; client_uuid: string; poste_id: string; vendeur_id: string; saisi_le: string } }
  | {
      type: "releve";
      ligne: Base & {
        id: string;
        client_uuid: string;
        service_id: string;
        pistolet_id: string;
        saisi_le: string;
        // L'état complet du relevé à chaque envoi : le dernier envoyé fait foi.
        index_debut: number;
        photo_debut: string | null;
        index_fin: number | null;
        photo_fin: string | null;
      };
      photos: string[];
    }
  | { type: "encaissement"; ligne: Base & { id: string; client_uuid: string; service_id: string; moyen: Tables<"encaissements">["moyen"]; montant: number; saisi_le: string } }
  | { type: "remise"; ligne: { service_id: string } }
  | { type: "remise_zero"; ligne: { releve_id: string } }
  | { type: "jauge"; ligne: Base & { id: string; client_uuid: string; poste_id: string; cuve_id: string; moment: Tables<"jauges">["moment"]; mesure_cm: number; saisi_le: string } }
  | { type: "livraison"; ligne: Base & { id: string; client_uuid: string; poste_id: string; cuve_id: string; litres: number; numero_bon: string; saisi_le: string } }
  | { type: "cloture"; ligne: { poste_id: string } };

export type OperationEnFile = Operation & {
  cle?: number;
  userId: string;
  libelle: string;
  creeLe: string;
  refusee?: string;
};
