// Calculs refaits sur le téléphone pour l'affichage hors ligne. La base
// reste la référence : elle recalcule tout (jauge en litres, écarts).
import type { Json } from "@/lib/types";
import type { DonneesTerrain, PrixTerrain } from "./modele";

/** Mesure en cm → litres, par interpolation entre deux points du barème (comme la base). */
export function litresDuBareme(bareme: Json, cm: number): number | null {
  if (!Array.isArray(bareme) || bareme.length < 2) return null;
  const points = (bareme as { cm: number; litres: number }[])
    .map((p) => ({ cm: Number(p.cm), litres: Number(p.litres) }))
    .sort((a, b) => a.cm - b.cm);
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.cm === cm) return Math.round(p.litres * 100) / 100;
    if (p.cm > cm) {
      if (i === 0) return null;
      const a = points[i - 1];
      return Math.round((a.litres + ((p.litres - a.litres) * (cm - a.cm)) / (p.cm - a.cm)) * 100) / 100;
    }
  }
  return null;
}

export function prixDuJour(prix: PrixTerrain[], produit: string, date: string): number | null {
  const valables = prix.filter((p) => p.produit === produit && p.depuis <= date).sort((a, b) => (a.depuis < b.depuis ? 1 : -1));
  return valables[0]?.prix_litre ?? null;
}

/** Litres vendus sur un relevé (gère le passage à zéro du compteur). */
export function litresReleve(debut: number, fin: number | null, indexMax: number | null, remiseZero = false): number | null {
  if (fin === null) return null;
  if (remiseZero) return indexMax ? Math.round((indexMax - debut + fin) * 100) / 100 : null;
  return fin >= debut ? Math.round((fin - debut) * 100) / 100 : null;
}

/** Résumé d'un service : litres, montant attendu, déclaré, écart. */
export function resumeService(d: DonneesTerrain, serviceId: string, datePoste: string) {
  let litres = 0;
  let attendu = 0;
  let prixManquant = false;
  for (const r of d.releves.filter((x) => x.service_id === serviceId)) {
    const pistolet = d.pistolets.find((p) => p.id === r.pistolet_id);
    const cuve = d.cuves.find((c) => c.id === pistolet?.cuve_id);
    const l = litresReleve(r.index_debut, r.index_fin, pistolet?.index_max ?? null, r.remise_zero);
    if (l === null) continue;
    litres += l;
    const prix = cuve ? prixDuJour(d.prix, cuve.produit, datePoste) : null;
    if (prix === null) prixManquant = true;
    else attendu += l * prix;
  }
  const encaisse = d.encaissements.filter((e) => e.service_id === serviceId).reduce((s, e) => s + e.montant, 0);
  attendu = Math.round(attendu);
  return { litres: Math.round(litres * 100) / 100, attendu, encaisse, ecart: attendu - encaisse, prixManquant };
}
