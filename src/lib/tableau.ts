import "server-only";

import { createClient } from "@/lib/supabase/server";
import { aujourdhuiAKinshasa } from "@/lib/rapport";
import { siteConfig } from "@/config/site";
import type { PeriodePoste, Produit, StatutService } from "@/lib/types";

// Données des tableaux de bord (jour + 7 derniers jours).
// Toutes les lectures se font AU NOM de l'utilisateur connecté : la RLS
// décide de ce qu'il voit (le vendeur ses services, le chef sa station,
// la direction toute l'entreprise). Ce module ne filtre rien lui-même.
//
// Signes (vues ecarts_*) : écart > 0 = il manque (litres ou francs).

export type Jour = { date: string; libelle: string; court: string };

export type Totaux = {
  litres: number;
  attendu: number;
  encaisse: number;
  ecartCaisse: number;
};

export type JourChiffres = Jour & Totaux & { ecartCuve: number | null };

const vide = (): Totaux => ({ litres: 0, attendu: 0, encaisse: 0, ecartCaisse: 0 });

// Les 7 derniers jours à Kinshasa, du plus ancien à aujourd'hui.
export function septDerniersJours(): Jour[] {
  const auj = aujourdhuiAKinshasa();
  const base = new Date(`${auj}T12:00:00Z`);
  const fmtLong = new Intl.DateTimeFormat(siteConfig.locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  const fmtCourt = new Intl.DateTimeFormat(siteConfig.locale, { weekday: "short", timeZone: "UTC" });
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(base);
    d.setUTCDate(base.getUTCDate() - (6 - i));
    return {
      date: d.toISOString().slice(0, 10),
      libelle: fmtLong.format(d),
      court: i === 6 ? "auj." : fmtCourt.format(d).replace(".", ""),
    };
  });
}

function verifier<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return (r.data ?? []) as T;
}

// ---------------------------------------------------------------------
// Vendeur : « Mon service »
// ---------------------------------------------------------------------

export type ServiceDuJour = {
  date: string;
  periode: PeriodePoste;
  statut: StatutService;
  litres: number;
  attendu: number;
  encaisse: number;
  ecartCaisse: number;
  prixManquant: boolean;
};

export type DonneesVendeur = {
  jours: Jour[];
  aujourdhui: Totaux & { services: ServiceDuJour[] };
  semaine: Totaux & { services: number; servicesAvecEcart: number };
  parJour: JourChiffres[];
  services: ServiceDuJour[]; // toute la semaine, le plus récent d'abord
};

export async function donneesVendeur(): Promise<DonneesVendeur> {
  const jours = septDerniersJours();
  const supabase = await createClient();
  const lignes = verifier(
    await supabase
      .from("ecarts_vendeurs")
      .select("date_poste, periode, statut, litres_vendus, montant_attendu, montant_encaisse, ecart_caisse, prix_manquant")
      .gte("date_poste", jours[0].date)
      .lte("date_poste", jours[6].date),
  );

  const services: ServiceDuJour[] = lignes
    .map((l) => ({
      date: l.date_poste ?? "",
      periode: l.periode ?? "matin",
      statut: l.statut ?? "en_cours",
      litres: Number(l.litres_vendus ?? 0),
      attendu: Number(l.montant_attendu ?? 0),
      encaisse: Number(l.montant_encaisse ?? 0),
      ecartCaisse: Number(l.ecart_caisse ?? 0),
      prixManquant: Boolean(l.prix_manquant),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));

  const somme = (liste: ServiceDuJour[]): Totaux =>
    liste.reduce(
      (t, s) => ({
        litres: t.litres + s.litres,
        attendu: t.attendu + s.attendu,
        encaisse: t.encaisse + s.encaisse,
        ecartCaisse: t.ecartCaisse + s.ecartCaisse,
      }),
      vide(),
    );

  const duJour = services.filter((s) => s.date === jours[6].date);
  return {
    jours,
    aujourdhui: { ...somme(duJour), services: duJour },
    semaine: {
      ...somme(services),
      services: services.length,
      servicesAvecEcart: services.filter((s) => s.ecartCaisse !== 0).length,
    },
    parJour: jours.map((j) => ({
      ...j,
      ...somme(services.filter((s) => s.date === j.date)),
      ecartCuve: null,
    })),
    services,
  };
}

// ---------------------------------------------------------------------
// Chef de site et direction : postes, cuves, vendeurs, produits
// ---------------------------------------------------------------------

export type LigneVendeurSemaine = {
  id: string;
  nom: string;
  station: string;
  litres: number;
  ecartCaisse: number;
  services: number;
  servicesAvecEcart: number;
};

export type LigneStationSemaine = {
  id: string;
  nom: string;
  litres: number;
  ecartCaisse: number;
  ecartCuve: number;
  alertes: number;
};

export type DonneesStation = {
  jours: Jour[];
  aujourdhui: Totaux & {
    ecartCuve: number | null; // null : aucun poste
    jaugeManquante: boolean; // un poste du jour n'a pas encore ses deux jauges
    postes: number;
    nonClotures: number;
    alertes: number;
    produits: { produit: Produit; litres: number }[];
  };
  semaine: Totaux & { ecartCuve: number; postes: number; alertes: number };
  parJour: JourChiffres[];
  vendeurs: LigneVendeurSemaine[]; // semaine, le plus gros manque d'abord
  stations: LigneStationSemaine[]; // semaine (utile à la direction)
};

export async function donneesStation(): Promise<DonneesStation> {
  const jours = septDerniersJours();
  const debut = jours[0].date;
  const fin = jours[6].date;
  const supabase = await createClient();

  const [postes, vendeurs, stations, membres] = await Promise.all([
    supabase
      .from("ecarts_postes")
      .select("poste_id, station_id, date_poste, statut, litres_vendus_index, montant_attendu, montant_encaisse, ecart_caisse, ecart_cuve, alerte")
      .gte("date_poste", debut)
      .lte("date_poste", fin),
    supabase
      .from("ecarts_vendeurs")
      .select("vendeur_id, station_id, litres_vendus, ecart_caisse")
      .gte("date_poste", debut)
      .lte("date_poste", fin),
    supabase.from("stations").select("id, nom"),
    supabase.from("membres").select("id, nom_complet"),
  ]).then(([p, v, s, m]) => [verifier(p), verifier(v), verifier(s), verifier(m)] as const);

  const postesDuJour = postes.filter((p) => p.date_poste === fin);
  const idsDuJour = postesDuJour.map((p) => p.poste_id).filter((id): id is string => Boolean(id));
  const litresDuJour = idsDuJour.length
    ? verifier(await supabase.from("litres_releves").select("produit, litres").in("poste_id", idsDuJour))
    : [];

  const nomStation = new Map(stations.map((s) => [s.id, s.nom]));
  const nomMembre = new Map(membres.map((m) => [m.id, m.nom_complet]));

  type P = (typeof postes)[number];
  const totaux = (liste: P[]) => {
    const t = vide();
    let ecartCuve = 0;
    let cuveComplete = liste.length > 0;
    for (const p of liste) {
      t.litres += Number(p.litres_vendus_index ?? 0);
      t.attendu += Number(p.montant_attendu ?? 0);
      t.encaisse += Number(p.montant_encaisse ?? 0);
      t.ecartCaisse += Number(p.ecart_caisse ?? 0);
      if (p.ecart_cuve === null) cuveComplete = false;
      else ecartCuve += Number(p.ecart_cuve);
    }
    return { ...t, ecartCuve, cuveComplete, alertes: liste.filter((p) => p.alerte).length };
  };

  // Ventes du jour par produit.
  const parProduit = new Map<Produit, number>();
  for (const l of litresDuJour) {
    if (l.produit && l.litres !== null) parProduit.set(l.produit, (parProduit.get(l.produit) ?? 0) + Number(l.litres));
  }

  // Vendeurs sur la semaine.
  const parVendeur = new Map<string, LigneVendeurSemaine>();
  for (const v of vendeurs) {
    const id = v.vendeur_id ?? "?";
    const ligne = parVendeur.get(id) ?? {
      id,
      nom: nomMembre.get(id) ?? "Pompiste",
      station: nomStation.get(v.station_id ?? "") ?? "",
      litres: 0,
      ecartCaisse: 0,
      services: 0,
      servicesAvecEcart: 0,
    };
    ligne.litres += Number(v.litres_vendus ?? 0);
    ligne.ecartCaisse += Number(v.ecart_caisse ?? 0);
    ligne.services += 1;
    if (Number(v.ecart_caisse ?? 0) !== 0) ligne.servicesAvecEcart += 1;
    parVendeur.set(id, ligne);
  }

  // Stations sur la semaine.
  const parStation = new Map<string, P[]>();
  for (const p of postes) {
    const id = p.station_id ?? "?";
    parStation.set(id, [...(parStation.get(id) ?? []), p]);
  }

  const jourJ = totaux(postesDuJour);
  const sem = totaux(postes);

  return {
    jours,
    aujourdhui: {
      litres: jourJ.litres,
      attendu: jourJ.attendu,
      encaisse: jourJ.encaisse,
      ecartCaisse: jourJ.ecartCaisse,
      ecartCuve: postesDuJour.length ? jourJ.ecartCuve : null,
      jaugeManquante: postesDuJour.length > 0 && !jourJ.cuveComplete,
      postes: postesDuJour.length,
      nonClotures: postesDuJour.filter((p) => p.statut !== "cloture").length,
      alertes: jourJ.alertes,
      produits: [...parProduit.entries()].map(([produit, litres]) => ({ produit, litres })),
    },
    semaine: {
      litres: sem.litres,
      attendu: sem.attendu,
      encaisse: sem.encaisse,
      ecartCaisse: sem.ecartCaisse,
      ecartCuve: sem.ecartCuve,
      postes: postes.length,
      alertes: sem.alertes,
    },
    parJour: jours.map((j) => {
      const t = totaux(postes.filter((p) => p.date_poste === j.date));
      return { ...j, litres: t.litres, attendu: t.attendu, encaisse: t.encaisse, ecartCaisse: t.ecartCaisse, ecartCuve: t.cuveComplete ? t.ecartCuve : null };
    }),
    vendeurs: [...parVendeur.values()].sort((a, b) => b.ecartCaisse - a.ecartCaisse),
    stations: [...parStation.entries()]
      .map(([id, liste]) => {
        const t = totaux(liste);
        return { id, nom: nomStation.get(id) ?? "Station", litres: t.litres, ecartCaisse: t.ecartCaisse, ecartCuve: t.ecartCuve, alertes: t.alertes };
      })
      .sort((a, b) => a.nom.localeCompare(b.nom, "fr")),
  };
}
