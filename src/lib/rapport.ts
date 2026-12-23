import "server-only";

import type { createAdminClient } from "@/lib/supabase/admin";
import { siteConfig } from "@/config/site";
import type { PeriodePoste, Produit } from "@/lib/types";
import { accord, nombreDe } from "@/lib/formats";

// Le rapport du soir (cahier des charges, fonction 3) : ventes par produit,
// écarts par station et par vendeur, postes non clôturés.
// Les écarts viennent des vues calculées par la base : rien n'est recalculé ici,
// on additionne seulement.
//
// Conventions de signe (vues ecarts_*) :
//   écart cuve  = litres sortis de la cuve − litres vendus aux index
//                 → positif : des litres sont partis sans être vendus.
//   écart caisse = argent attendu − argent encaissé
//                 → positif : il manque de l'argent.

type Admin = ReturnType<typeof createAdminClient>;

export type LigneStation = {
  station: string;
  postes: number;
  nonClotures: number;
  litres: number;
  attendu: number;
  encaisse: number;
  ecartCuve: number;
  postesSansJauge: number; // postes dont la jauge d'ouverture ou de fermeture manque
  ecartCaisse: number;
  alerte: boolean;
};

export type LigneVendeur = {
  vendeur: string;
  station: string;
  periode: PeriodePoste;
  litres: number;
  ecartCaisse: number;
  auDelaDuSeuil: boolean;
};

export type Rapport = {
  entreprise: string;
  date: string; // AAAA-MM-JJ, jour du poste à Kinshasa
  ventesParProduit: { produit: Produit; litres: number }[];
  totalLitres: number;
  totalAttendu: number;
  totalEncaisse: number;
  postes: number;
  nonClotures: number;
  stations: LigneStation[];
  vendeurs: LigneVendeur[];
};

const LIBELLES_PRODUITS: Record<Produit, string> = {
  essence: "Essence",
  gasoil: "Gasoil",
  petrole: "Pétrole",
};
const LIBELLES_PERIODES: Record<PeriodePoste, string> = {
  matin: "matin",
  soir: "soir",
  nuit: "nuit",
};

// Date du jour à Kinshasa, au format AAAA-MM-JJ.
export function aujourdhuiAKinshasa(maintenant = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: siteConfig.fuseau,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(maintenant);
}

function verifier<T>(r: { data: T | null; error: { message: string } | null }, quoi: string): T {
  if (r.error) throw new Error(`Lecture impossible (${quoi}) : ${r.error.message}`);
  return r.data as T;
}

export async function construireRapport(
  admin: Admin,
  entreprise: { id: string; nom: string; seuil_caisse: number },
  date: string,
): Promise<Rapport> {
  const [stations, membres, postes, vendeurs] = await Promise.all([
    admin.from("stations").select("id, nom").eq("entreprise_id", entreprise.id),
    admin.from("membres").select("id, nom_complet").eq("entreprise_id", entreprise.id),
    admin.from("ecarts_postes").select("*").eq("entreprise_id", entreprise.id).eq("date_poste", date),
    admin.from("ecarts_vendeurs").select("*").eq("entreprise_id", entreprise.id).eq("date_poste", date),
  ]).then(([s, m, p, v]) => [
    verifier(s, "stations"),
    verifier(m, "membres"),
    verifier(p, "postes"),
    verifier(v, "vendeurs"),
  ] as const);

  const idsPostes = postes.map((p) => p.poste_id).filter((id): id is string => id !== null);
  const litres = idsPostes.length
    ? verifier(
        await admin
          .from("litres_releves")
          .select("produit, litres")
          .eq("entreprise_id", entreprise.id)
          .in("poste_id", idsPostes),
        "litres",
      )
    : [];

  const nomStation = new Map(stations.map((s) => [s.id, s.nom]));
  const nomMembre = new Map(membres.map((m) => [m.id, m.nom_complet]));

  // Ventes par produit.
  const parProduit = new Map<Produit, number>();
  for (const l of litres) {
    if (l.produit && l.litres !== null) {
      parProduit.set(l.produit, (parProduit.get(l.produit) ?? 0) + Number(l.litres));
    }
  }

  // Par station.
  const parStation = new Map<string, LigneStation>();
  for (const p of postes) {
    const cle = p.station_id ?? "?";
    const ligne =
      parStation.get(cle) ??
      ({
        station: nomStation.get(cle) ?? "Station inconnue",
        postes: 0,
        nonClotures: 0,
        litres: 0,
        attendu: 0,
        encaisse: 0,
        ecartCuve: 0,
        postesSansJauge: 0,
        ecartCaisse: 0,
        alerte: false,
      } satisfies LigneStation);
    ligne.postes += 1;
    if (p.statut !== "cloture") ligne.nonClotures += 1;
    ligne.litres += Number(p.litres_vendus_index ?? 0);
    ligne.attendu += Number(p.montant_attendu ?? 0);
    ligne.encaisse += Number(p.montant_encaisse ?? 0);
    ligne.ecartCaisse += Number(p.ecart_caisse ?? 0);
    if (p.ecart_cuve === null) ligne.postesSansJauge += 1;
    else ligne.ecartCuve += Number(p.ecart_cuve);
    if (p.alerte) ligne.alerte = true;
    parStation.set(cle, ligne);
  }

  // Vendeurs avec un écart de caisse, le plus gros en premier.
  const lignesVendeurs: LigneVendeur[] = vendeurs
    .filter((v) => Number(v.ecart_caisse ?? 0) !== 0)
    .map((v) => ({
      vendeur: nomMembre.get(v.vendeur_id ?? "") ?? "Vendeur inconnu",
      station: nomStation.get(v.station_id ?? "") ?? "Station inconnue",
      periode: v.periode ?? "matin",
      litres: Number(v.litres_vendus ?? 0),
      ecartCaisse: Number(v.ecart_caisse ?? 0),
      auDelaDuSeuil: Math.abs(Number(v.ecart_caisse ?? 0)) > entreprise.seuil_caisse,
    }))
    .sort((a, b) => Math.abs(b.ecartCaisse) - Math.abs(a.ecartCaisse));

  const lignesStations = [...parStation.values()].sort((a, b) => a.station.localeCompare(b.station, "fr"));

  return {
    entreprise: entreprise.nom,
    date,
    ventesParProduit: [...parProduit.entries()]
      .map(([produit, l]) => ({ produit, litres: l }))
      .sort((a, b) => b.litres - a.litres),
    totalLitres: lignesStations.reduce((s, l) => s + l.litres, 0),
    totalAttendu: lignesStations.reduce((s, l) => s + l.attendu, 0),
    totalEncaisse: lignesStations.reduce((s, l) => s + l.encaisse, 0),
    postes: postes.length,
    nonClotures: lignesStations.reduce((s, l) => s + l.nonClotures, 0),
    stations: lignesStations,
    vendeurs: lignesVendeurs,
  };
}

// ---------------------------------------------------------------------
// Mise en forme
// ---------------------------------------------------------------------

const fmtLitres = new Intl.NumberFormat(siteConfig.locale, { maximumFractionDigits: 2 });
const fmtFrancs = new Intl.NumberFormat(siteConfig.locale, { maximumFractionDigits: 0 });

export const litresTexte = (l: number) => `${fmtLitres.format(l)} L`;
export const francsTexte = (f: number) => `${fmtFrancs.format(f)} ${siteConfig.devise}`;

export function dateLongue(date: string): string {
  // Midi UTC : le jour ne bascule pas, quel que soit le fuseau.
  return new Intl.DateTimeFormat(siteConfig.locale, {
    dateStyle: "full",
    timeZone: siteConfig.fuseau,
  }).format(new Date(`${date}T12:00:00Z`));
}

function ecartLitres(l: number): string {
  if (l === 0) return "juste";
  return l > 0 ? `manque ${litresTexte(l)}` : `surplus ${litresTexte(-l)}`;
}
// Écart cuve d'une station : l'écart des postes complets, et combien de postes
// n'ont pas encore leurs deux jauges.
function ecartCuveTexte(s: LigneStation): string {
  if (s.postesSansJauge === s.postes) return "jauge manquante";
  const base = ecartLitres(s.ecartCuve);
  return s.postesSansJauge ? `${base} (jauge manquante sur ${nombreDe(s.postesSansJauge, "poste")})` : base;
}
function ecartFrancs(f: number): string {
  if (f === 0) return "juste";
  return f > 0 ? `manque ${francsTexte(f)}` : `surplus ${francsTexte(-f)}`;
}

function echapper(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function sujetRapport(r: Rapport): string {
  const alertes = r.stations.filter((s) => s.alerte).length;
  const etat = r.postes === 0 ? "aucun poste saisi" : alertes ? `${nombreDe(alertes, "station")} en alerte` : "aucune alerte";
  return `${r.entreprise} · rapport du ${dateLongue(r.date)} · ${etat}`;
}

export function rapportTexte(r: Rapport, lien: string): string {
  const lignes = [
    `${r.entreprise} · ${dateLongue(r.date)}`,
    "",
  ];
  if (r.postes === 0) {
    lignes.push("Aucun poste n’a été saisi aujourd’hui.");
  } else {
    lignes.push(`Ventes : ${litresTexte(r.totalLitres)}, ${francsTexte(r.totalAttendu)} attendus, ${francsTexte(r.totalEncaisse)} encaissés.`);
    for (const p of r.ventesParProduit) lignes.push(`  ${LIBELLES_PRODUITS[p.produit]} : ${litresTexte(p.litres)}`);
    lignes.push("", "Écarts par station :");
    for (const s of r.stations) {
      lignes.push(
        `  ${s.alerte ? "⚠ " : ""}${s.station} : cuve ${ecartCuveTexte(s)} · caisse ${ecartFrancs(s.ecartCaisse)}`,
      );
    }
    if (r.vendeurs.length) {
      lignes.push("", "Écarts de caisse par vendeur :");
      for (const v of r.vendeurs) {
        lignes.push(`  ${v.auDelaDuSeuil ? "⚠ " : ""}${v.vendeur} (${v.station}, ${LIBELLES_PERIODES[v.periode]}) : ${ecartFrancs(v.ecartCaisse)}`);
      }
    }
    lignes.push("", `Postes non clôturés : ${r.nonClotures}`);
  }
  lignes.push("", `Détail : ${lien}`);
  return lignes.join("\n");
}

export function rapportHtml(r: Rapport, lien: string): string {
  const rouge = "#dc2626";
  const vert = "#16a34a";
  const gris = "#64748b";
  const td = "padding:6px 8px;border-bottom:1px solid #e2e8f0;vertical-align:top;";
  const th = `${td}text-align:left;color:${gris};font-weight:600;font-size:12px;`;
  const couleur = (n: number) => (n === 0 ? vert : rouge);

  let corps: string;
  if (r.postes === 0) {
    corps = `<p style="color:${gris}">Aucun poste n’a été saisi aujourd’hui.</p>`;
  } else {
    const produits = r.ventesParProduit
      .map((p) => `${LIBELLES_PRODUITS[p.produit]} : <b>${litresTexte(p.litres)}</b>`)
      .join(" · ");

    const stations = r.stations
      .map(
        (s) => `<tr>
          <td style="${td}">${s.alerte ? `<span style="color:${rouge}">⚠</span> ` : ""}<b>${echapper(s.station)}</b><br><span style="color:${gris};font-size:12px">${nombreDe(s.postes, "poste")}${s.nonClotures ? `, ${s.nonClotures} non ${accord(s.nonClotures, "clôturé")}` : ""}</span></td>
          <td style="${td}">${litresTexte(s.litres)}</td>
          <td style="${td}color:${s.postesSansJauge === s.postes ? gris : couleur(s.ecartCuve)}">${ecartCuveTexte(s)}</td>
          <td style="${td}color:${couleur(s.ecartCaisse)}">${ecartFrancs(s.ecartCaisse)}</td>
        </tr>`,
      )
      .join("");

    const vendeurs = r.vendeurs.length
      ? `<h3 style="font-size:15px;margin:20px 0 6px">Écarts de caisse par vendeur</h3>
         <table style="border-collapse:collapse;width:100%;font-size:14px">
           <tr><th style="${th}">Vendeur</th><th style="${th}">Station</th><th style="${th}">Écart</th></tr>
           ${r.vendeurs
             .map(
               (v) => `<tr>
                 <td style="${td}">${v.auDelaDuSeuil ? `<span style="color:${rouge}">⚠</span> ` : ""}${echapper(v.vendeur)}</td>
                 <td style="${td}">${echapper(v.station)}, ${LIBELLES_PERIODES[v.periode]}</td>
                 <td style="${td}color:${rouge}">${ecartFrancs(v.ecartCaisse)}</td>
               </tr>`,
             )
             .join("")}
         </table>`
      : `<p style="color:${vert};margin-top:16px">Aucun écart de caisse chez les vendeurs.</p>`;

    corps = `
      <p style="margin:0 0 4px">Ventes : <b>${litresTexte(r.totalLitres)}</b></p>
      <p style="margin:0 0 4px;color:${gris};font-size:13px">${produits}</p>
      <p style="margin:0 0 16px">Attendu <b>${francsTexte(r.totalAttendu)}</b> · encaissé <b>${francsTexte(r.totalEncaisse)}</b></p>
      <h3 style="font-size:15px;margin:0 0 6px">Écarts par station</h3>
      <table style="border-collapse:collapse;width:100%;font-size:14px">
        <tr><th style="${th}">Station</th><th style="${th}">Vendu</th><th style="${th}">Cuve</th><th style="${th}">Caisse</th></tr>
        ${stations}
      </table>
      ${vendeurs}
      <p style="margin-top:16px;color:${r.nonClotures ? rouge : vert}">Postes non clôturés : <b>${r.nonClotures}</b></p>`;
  }

  return `<!doctype html><html lang="fr"><body style="margin:0;background:#f8fafc;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#0f172a">
  <div style="max-width:560px;margin:0 auto;padding:16px">
    <div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:16px">
      <p style="margin:0;color:${gris};font-size:13px">${siteConfig.nom} · rapport du soir</p>
      <h2 style="margin:4px 0 2px;font-size:18px">${echapper(r.entreprise)}</h2>
      <p style="margin:0 0 16px;color:${gris};font-size:13px">${dateLongue(r.date)}</p>
      ${corps}
      <p style="margin-top:20px"><a href="${echapper(lien)}" style="background:#0f172a;color:#fff;padding:10px 14px;border-radius:8px;text-decoration:none;display:inline-block">Voir le détail</a></p>
    </div>
    <p style="color:${gris};font-size:11px;text-align:center;margin-top:12px">Message confidentiel envoyé à la direction. Ne pas transférer.</p>
  </div></body></html>`;
}
