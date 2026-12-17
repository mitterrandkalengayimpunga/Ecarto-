"use client";

import { useState } from "react";
import { formater, type Format } from "@/lib/formats";

// Graphiques du tableau de bord : SVG fait main, sans bibliothèque
// (rien de lourd à télécharger sur un Android d'entrée de gamme).
// Règles suivies : barres fines (<= 24 px), bout arrondi 4 px côté donnée,
// carré côté base ; grille en traits fins ; une seule échelle ; valeur
// affichée seulement sur la barre du jour ; infobulle au toucher, au survol
// et au clavier ; chaque graphique a sa vue en tableau.

export const COULEURS = {
  serie: "#257de0", // bleu : la série principale
  manque: "#ec4647", // rouge : il manque (litres ou francs)
  surplus: "#257de0", // bleu : surplus (pôle opposé, lecture « pas une perte »)
  grille: "#e7e7e7",
  axe: "#c2c2c2",
  texte: "#191919",
  texte2: "#666666",
} as const;

type Point = { cle: string; libelle: string; court: string; valeur: number | null };

// Graduations « rondes » : 0, 1, 2, 2.5, 5 × 10^n.
function graduations(min: number, max: number, nb = 4): number[] {
  const etendue = max - min || Math.abs(max) || 1;
  const brut = etendue / nb;
  const p = 10 ** Math.floor(Math.log10(brut));
  const pas = [1, 2, 2.5, 5, 10].map((m) => m * p).find((x) => x >= brut) ?? 10 * p;
  const debut = Math.floor(min / pas) * pas;
  const fin = Math.ceil(max / pas) * pas;
  const t: number[] = [];
  for (let v = debut; v <= fin + pas / 2; v += pas) t.push(Math.round(v * 1e6) / 1e6);
  return t;
}

const compact = new Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 });

// Chemin d'une barre verticale : arrondi au bout de la donnée, carré à la base.
function barre(x: number, largeur: number, yBase: number, yBout: number): string {
  const h = Math.abs(yBase - yBout);
  if (h < 0.5) return "";
  const r = Math.min(4, h, largeur / 2);
  if (yBout < yBase) {
    // vers le haut
    return `M${x},${yBase} V${yBout + r} Q${x},${yBout} ${x + r},${yBout} H${x + largeur - r} Q${x + largeur},${yBout} ${x + largeur},${yBout + r} V${yBase} Z`;
  }
  // vers le bas
  return `M${x},${yBase} V${yBout - r} Q${x},${yBout} ${x + r},${yBout} H${x + largeur - r} Q${x + largeur},${yBout} ${x + largeur},${yBout - r} V${yBase} Z`;
}

function Infobulle({ visible, gauche, valeur, libelle }: { visible: boolean; gauche: number; valeur: string; libelle: string }) {
  if (!visible) return null;
  return (
    <div
      role="status"
      className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-md border border-black/10 bg-white px-2 py-1 text-xs shadow-sm"
      style={{ left: `${Math.min(88, Math.max(12, gauche))}%` }}
    >
      <p className="font-semibold text-[#191919]">{valeur}</p>
      <p className="text-[#666666]">{libelle}</p>
    </div>
  );
}

function VueTableau({ points, format, titre }: { points: Point[]; format: Format; titre: string }) {
  return (
    <details className="mt-1 text-xs text-[#666666]">
      <summary className="cursor-pointer select-none">Voir le tableau</summary>
      <table className="mt-1 w-full tabular-nums">
        <caption className="sr-only">{titre}</caption>
        <tbody>
          {points.map((p) => (
            <tr key={p.cle} className="border-t border-[#e7e7e7]">
              <td className="py-1 capitalize">{p.libelle}</td>
              <td className="py-1 text-right text-[#191919]">{p.valeur === null ? "—" : formater(format, p.valeur)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

// ---------------------------------------------------------------------
// Colonnes : une série par jour (ex. litres vendus). Valeur affichée sur
// la dernière colonne (aujourd'hui) seulement.
// Avec `polarite`, les valeurs positives (manque) partent vers le haut en
// rouge, les négatives (surplus) vers le bas en bleu, autour du zéro.
// ---------------------------------------------------------------------
export function Colonnes({
  titre,
  points,
  format,
  polarite = false,
}: {
  titre: string;
  points: Point[];
  format: Format;
  polarite?: boolean;
}) {
  const [actif, setActif] = useState<number | null>(null);
  const L = 340;
  const H = 170;
  const g = 38; // marge gauche (graduations)
  const h = 14; // marge haute
  const b = 22; // marge basse (jours)
  const valeurs = points.map((p) => p.valeur ?? 0);
  const min = polarite ? Math.min(0, ...valeurs) : 0;
  const max = Math.max(0, ...valeurs);
  const ticks = graduations(min, max === min ? min + 1 : max);
  const tMin = ticks[0];
  const tMax = ticks[ticks.length - 1];
  const y = (v: number) => h + ((tMax - v) / (tMax - tMin)) * (H - h - b);
  const bande = (L - g) / points.length;
  const largeur = Math.min(24, bande * 0.55);
  const y0 = y(0);
  const dernier = points.length - 1;

  return (
    <figure className="relative">
      <figcaption className="sr-only">{titre}</figcaption>
      <Infobulle
        visible={actif !== null}
        gauche={actif === null ? 0 : ((g + bande * actif + bande / 2) / L) * 100}
        valeur={actif === null || points[actif].valeur === null ? "aucune donnée" : formater(format, points[actif].valeur!)}
        libelle={actif === null ? "" : points[actif].libelle}
      />
      <svg viewBox={`0 0 ${L} ${H}`} className="h-auto w-full" role="img" aria-label={titre}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={g} x2={L} y1={y(t)} y2={y(t)} stroke={t === 0 ? COULEURS.axe : COULEURS.grille} strokeWidth={1} />
            <text x={g - 6} y={y(t) + 3.5} textAnchor="end" fontSize={10} fill={COULEURS.texte2} className="tabular-nums">
              {compact.format(t)}
            </text>
          </g>
        ))}
        {points.map((p, i) => {
          const x = g + bande * i + (bande - largeur) / 2;
          const v = p.valeur ?? 0;
          const couleur = polarite ? (v > 0 ? COULEURS.manque : COULEURS.surplus) : COULEURS.serie;
          const yBout = y(v);
          return (
            <g key={p.cle}>
              <path d={barre(x, largeur, y0, yBout)} fill={couleur} opacity={actif === null || actif === i ? 1 : 0.55} />
              {i === dernier && p.valeur !== null && p.valeur !== 0 && (
                <text
                  x={x + largeur / 2}
                  y={v >= 0 ? yBout - 4 : yBout + 11}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill={COULEURS.texte}
                >
                  {compact.format(v)}
                </text>
              )}
              <text x={g + bande * i + bande / 2} y={H - 6} textAnchor="middle" fontSize={10} fill={i === dernier ? COULEURS.texte : COULEURS.texte2} fontWeight={i === dernier ? 600 : 400}>
                {p.court}
              </text>
              {/* Zone de toucher : toute la bande, plus large que la barre. */}
              <rect
                x={g + bande * i}
                y={0}
                width={bande}
                height={H}
                fill="transparent"
                tabIndex={0}
                aria-label={`${p.libelle} : ${p.valeur === null ? "aucune donnée" : formater(format, p.valeur)}`}
                onPointerEnter={() => setActif(i)}
                onPointerDown={() => setActif(i)}
                onPointerLeave={() => setActif(null)}
                onFocus={() => setActif(i)}
                onBlur={() => setActif(null)}
                className="outline-none"
              />
            </g>
          );
        })}
      </svg>
      <VueTableau points={points} format={format} titre={titre} />
    </figure>
  );
}

// ---------------------------------------------------------------------
// Barres horizontales autour de zéro (classement des écarts) :
// manque à droite en rouge, surplus à gauche en bleu. Une seule valeur
// imprimée au bout de chaque barre.
// ---------------------------------------------------------------------
export function BarresEcart({
  lignes,
  format,
  vide,
}: {
  lignes: { cle: string; nom: string; detail?: string; valeur: number }[];
  format: Format;
  vide: string;
}) {
  if (lignes.length === 0) return <p className="text-sm text-[#666666]">{vide}</p>;
  const maxAbs = Math.max(1, ...lignes.map((l) => Math.abs(l.valeur)));
  return (
    <ul className="flex flex-col gap-3">
      {lignes.map((l) => {
        const part = Math.max((Math.abs(l.valeur) / maxAbs) * 100, l.valeur === 0 ? 0 : 3);
        return (
          <li key={l.cle} className="flex flex-col gap-1 text-sm" title={`${l.nom} : ${formater(format, l.valeur)}`}>
            <div className="flex items-baseline justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[#191919]">{l.nom}</p>
                {l.detail && <p className="truncate text-xs text-[#666666]">{l.detail}</p>}
              </div>
              <p className={`shrink-0 text-sm font-semibold tabular-nums ${l.valeur === 0 ? "text-juste" : "text-[#191919]"}`}>
                {formater(format, l.valeur)}
              </p>
            </div>
            {/* Zéro au milieu : surplus vers la gauche, manque vers la droite. */}
            <div className="grid h-2.5 grid-cols-2" aria-hidden>
              <div className="flex justify-end border-r border-[#c2c2c2]">
                {l.valeur < 0 && <div className="h-full rounded-l" style={{ width: `${part}%`, background: COULEURS.surplus }} />}
              </div>
              <div className="flex">
                {l.valeur > 0 && <div className="h-full rounded-r" style={{ width: `${part}%`, background: COULEURS.manque }} />}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// ---------------------------------------------------------------------
// Barre segmentée : la part de chaque produit dans les litres du jour.
// Couleur fixée par produit (elle suit le produit, jamais son rang).
// ---------------------------------------------------------------------
const COULEUR_PRODUIT: Record<string, string> = {
  essence: "#257de0",
  gasoil: "#f47230",
  petrole: "#00b894",
};
const NOM_PRODUIT: Record<string, string> = { essence: "Essence", gasoil: "Gasoil", petrole: "Pétrole" };

export function PartsProduits({
  parts,
  format,
}: {
  parts: { produit: string; litres: number }[];
  format: Format;
}) {
  const ordre = ["essence", "gasoil", "petrole"];
  const liste = ordre
    .map((p) => ({ produit: p, litres: parts.find((x) => x.produit === p)?.litres ?? 0 }))
    .filter((p) => p.litres > 0);
  const total = liste.reduce((s, p) => s + p.litres, 0);
  if (total === 0) return <p className="text-sm text-[#666666]">Aucune vente relevée aujourd&apos;hui.</p>;
  return (
    <div>
      <div className="flex h-7 gap-0.5" role="img" aria-label={liste.map((p) => `${NOM_PRODUIT[p.produit]} ${formater(format, p.litres)}`).join(", ")}>
        {liste.map((p) => {
          const pct = (p.litres / total) * 100;
          return (
            <div
              key={p.produit}
              className="flex items-center rounded px-1.5 text-xs font-semibold"
              style={{ width: `${pct}%`, background: COULEUR_PRODUIT[p.produit], color: "#fff" }}
              title={`${NOM_PRODUIT[p.produit]} : ${formater(format, p.litres)} (${Math.round(pct)} %)`}
            >
              {pct >= 14 ? `${Math.round(pct)} %` : ""}
            </div>
          );
        })}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#666666]">
        {liste.map((p) => (
          <li key={p.produit} className="flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-sm" style={{ background: COULEUR_PRODUIT[p.produit] }} />
            {NOM_PRODUIT[p.produit]} <span className="text-[#191919] tabular-nums">{formater(format, p.litres)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
