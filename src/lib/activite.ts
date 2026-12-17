import "server-only";

import { createClient } from "@/lib/supabase/server";
import { siteConfig } from "@/config/site";
import type { Json } from "@/lib/types";

// Fil d'activité de la direction : ce que font les chefs de site et les
// pompistes, tiré du journal d'audit (que seule la direction peut lire).
// La page se met à jour seule grâce au composant EnDirect.

export type Activite = {
  id: number;
  heure: string;
  qui: string;
  quoi: string;
  station: string | null;
};

const LIBELLES: Record<string, string> = {
  "postes:insert": "a ouvert un poste",
  "postes:cloture_poste": "a clôturé un poste",
  "services_vendeur:insert": "a commencé son service",
  "services_vendeur:remise_caisse": "a rendu sa caisse",
  "releves_index:insert": "a saisi un index de pompe",
  "releves_index:update": "a modifié un index de pompe",
  "jauges:insert": "a mesuré une cuve",
  "livraisons:insert": "a enregistré une livraison",
  "encaissements:insert": "a saisi un encaissement",
  "corrections:insert": "a demandé une correction",
  "corrections:validation_correction": "a validé une correction",
  "corrections:refus_correction": "a refusé une correction",
  "affectations:insert": "a affecté un pompiste à un pistolet",
  "membres:insert": "a ajouté un membre",
  "membres:update": "a modifié un membre",
  "stations:insert": "a ajouté une station",
  "stations_suivies:insert": "a affecté une station à un agent comptable",
  "stations_suivies:delete": "a retiré une station à un agent comptable",
};

function libelle(table: string, action: string): string {
  if (action === "correction_appliquee") return "a appliqué une correction";
  return LIBELLES[`${table}:${action}`] ?? `${action} · ${table}`;
}

// La station de la ligne touchée, lue dans le détail du journal.
function stationDe(details: Json): string | null {
  if (!details || typeof details !== "object" || Array.isArray(details)) return null;
  for (const cle of ["ligne", "apres"]) {
    const l = details[cle];
    if (l && typeof l === "object" && !Array.isArray(l) && typeof l.station_id === "string") {
      return l.station_id;
    }
  }
  return null;
}

export async function activiteRecente(limite = 15): Promise<Activite[]> {
  const supabase = await createClient();
  const { data: lignes, error } = await supabase
    .from("journal_audit")
    .select("id, user_id, action, table_cible, details, cree_le")
    .order("cree_le", { ascending: false })
    .limit(limite);
  if (error) throw new Error(`Lecture du journal impossible : ${error.message}`);
  if (!lignes?.length) return [];

  const [{ data: membres }, { data: stations }] = await Promise.all([
    supabase.from("membres").select("user_id, nom_complet"),
    supabase.from("stations").select("id, nom"),
  ]);
  const nomMembre = new Map((membres ?? []).map((m) => [m.user_id, m.nom_complet]));
  const nomStation = new Map((stations ?? []).map((s) => [s.id, s.nom]));
  const heure = new Intl.DateTimeFormat("fr-FR", {
    timeZone: siteConfig.fuseau,
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

  return lignes.map((l) => {
    const station = stationDe(l.details);
    return {
      id: l.id,
      heure: heure.format(new Date(l.cree_le)),
      qui: (l.user_id && nomMembre.get(l.user_id)) || "Système",
      quoi: libelle(l.table_cible, l.action),
      station: station ? (nomStation.get(station) ?? null) : null,
    };
  });
}
