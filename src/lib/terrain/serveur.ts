"use client";

// Chargement de la copie locale depuis Supabase, au nom du compte connecté :
// la RLS ne rend à un pompiste que ses pistolets, ses postes et ses saisies,
// et à un chef de site que sa station.
import { createClient } from "@/lib/supabase/client";
import { dateKinshasa } from "./dates";
import type { DonneesTerrain } from "./modele";

export class ErreurChargement extends Error {}

function verifier<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new ErreurChargement(r.error.message);
  return (r.data ?? []) as T;
}

export async function chargerDepuisServeur(userId: string): Promise<DonneesTerrain | "aucun_membre"> {
  const supabase = createClient();
  const lu = await supabase
    .from("membres")
    .select("id, entreprise_id, station_id, role, nom_complet, matricule")
    .eq("user_id", userId)
    .eq("actif", true)
    .limit(1)
    .maybeSingle();
  if (lu.error) throw new ErreurChargement(lu.error.message);
  const membre = lu.data;
  if (!membre) return "aucun_membre";
  const stationId = membre.station_id ?? "";
  const chef = membre.role === "chef_site";

  // Postes encore ouverts, et ceux d'hier et d'aujourd'hui (récapitulatif).
  const hier = dateKinshasa(new Date(Date.now() - 24 * 3600 * 1000));
  const [station, cuves, pistolets, prix, postes, vendeurs] = await Promise.all([
    chef ? supabase.from("stations").select("nom").eq("id", stationId).maybeSingle() : Promise.resolve({ data: null, error: null }),
    supabase.from("cuves").select("id, nom, produit, capacite_litres, bareme").eq("station_id", stationId).order("cree_le"),
    supabase.from("pistolets").select("id, numero, cuve_id, dernier_index, index_max, actif").eq("station_id", stationId).order("numero"),
    supabase.from("prix_produits").select("produit, prix_litre, depuis").order("depuis", { ascending: false }).limit(30),
    supabase
      .from("postes")
      .select("id, date_poste, periode, statut")
      .eq("station_id", stationId)
      .or(`statut.eq.ouvert,date_poste.gte.${hier}`)
      .order("date_poste", { ascending: false })
      .limit(12),
    chef
      ? supabase.from("membres").select("id, nom_complet, matricule").eq("station_id", stationId).eq("role", "vendeur").eq("actif", true).order("nom_complet")
      : Promise.resolve({ data: [], error: null }),
  ]);
  const listePostes = verifier(postes);
  const idsPostes = listePostes.map((p) => p.id);
  const aucun = "00000000-0000-0000-0000-000000000000";

  const [affectations, services, jauges, livraisons] = await Promise.all([
    supabase.from("affectations").select("poste_id, pistolet_id, vendeur_id").in("poste_id", idsPostes.length ? idsPostes : [aucun]),
    supabase.from("services_vendeur").select("id, poste_id, vendeur_id, statut").in("poste_id", idsPostes.length ? idsPostes : [aucun]),
    chef
      ? supabase.from("jauges").select("id, client_uuid, poste_id, cuve_id, moment, mesure_cm, litres").in("poste_id", idsPostes.length ? idsPostes : [aucun])
      : Promise.resolve({ data: [], error: null }),
    chef
      ? supabase.from("livraisons").select("id, client_uuid, poste_id, cuve_id, litres, numero_bon").in("poste_id", idsPostes.length ? idsPostes : [aucun])
      : Promise.resolve({ data: [], error: null }),
  ]);
  const listeServices = verifier(services);
  const idsServices = listeServices.map((s) => s.id);
  const [releves, encaissements] = await Promise.all([
    supabase
      .from("releves_index")
      .select("id, client_uuid, service_id, pistolet_id, index_debut, index_fin, photo_debut, photo_fin, remise_zero")
      .in("service_id", idsServices.length ? idsServices : [aucun]),
    supabase.from("encaissements").select("id, client_uuid, service_id, moyen, montant").in("service_id", idsServices.length ? idsServices : [aucun]),
  ]);

  return {
    userId,
    chargeLe: new Date().toISOString(),
    membre,
    stationNom: (verifier(station) as { nom: string } | null)?.nom ?? null,
    cuves: verifier(cuves),
    pistolets: verifier(pistolets),
    prix: verifier(prix),
    postes: listePostes,
    affectations: verifier(affectations),
    services: listeServices,
    releves: verifier(releves),
    encaissements: verifier(encaissements),
    jauges: verifier(jauges),
    livraisons: verifier(livraisons),
    vendeurs: verifier(vendeurs),
  };
}
