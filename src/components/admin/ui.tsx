import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Minus, type LucideIcon } from "lucide-react";
import { COULEURS_ETAT, LIBELLES_ETAT, POINTS_ETAT, type EtatAbonnement } from "@/lib/admin/abonnement";

// Composants visuels de l'espace admin : bordures fines, une couleur
// d'action (bleu nuit Ecarto), chiffres alignés, aucune grosse ombre.

export function BadgeEtat({ etat }: { etat: EtatAbonnement }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${COULEURS_ETAT[etat]}`}
    >
      <span className={`size-1.5 rounded-full ${POINTS_ETAT[etat]}`} aria-hidden />
      {LIBELLES_ETAT[etat]}
    </span>
  );
}

export function EnTetePage({
  surtitre,
  titre,
  description,
  children,
}: {
  surtitre?: string;
  titre: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        {surtitre && <p className="text-[13px] font-medium text-slate-500">{surtitre}</p>}
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-[28px] sm:leading-9">{titre}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-slate-600">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function Section({
  titre,
  description,
  action,
  children,
  sansMarge = false,
}: {
  titre: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  sansMarge?: boolean;
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-slate-900">{titre}</h2>
          {description && <p className="mt-0.5 text-[13px] text-slate-500">{description}</p>}
        </div>
        {action}
      </div>
      <div className={sansMarge ? "" : "px-4 py-4 sm:px-5"}>{children}</div>
    </section>
  );
}

// Lien discret « Tout voir → » en haut à droite d'une section.
export function LienSection({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-slate-600 hover:text-slate-950">
      {children}
      <ArrowRight size={14} strokeWidth={1.75} aria-hidden />
    </Link>
  );
}

// Chiffre clé avec sa tendance : ▲ vert si ça monte, ▼ rouge si ça baisse.
export function CarteChiffre({
  libelle,
  valeur,
  Icone,
  tendance,
  detail,
}: {
  libelle: string;
  valeur: string;
  Icone: LucideIcon;
  tendance?: { sens: "hausse" | "baisse" | "stable"; texte: string };
  detail?: string;
}) {
  const T = tendance?.sens === "hausse" ? ArrowUpRight : tendance?.sens === "baisse" ? ArrowDownRight : Minus;
  const couleur =
    tendance?.sens === "hausse"
      ? "bg-emerald-50 text-emerald-700"
      : tendance?.sens === "baisse"
        ? "bg-red-50 text-red-700"
        : "bg-slate-100 text-slate-600";
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-slate-600">{libelle}</p>
        <span className="hidden size-8 shrink-0 place-items-center rounded-lg bg-slate-50 text-slate-500 ring-1 ring-slate-200/70 min-[420px]:grid">
          <Icone size={16} strokeWidth={1.75} aria-hidden />
        </span>
      </div>
      <p className="truncate text-2xl leading-none font-semibold tracking-tight text-slate-950 tabular-nums sm:text-[28px]">{valeur}</p>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
        {tendance && (
          <span className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-medium tabular-nums ${couleur}`}>
            <T size={13} strokeWidth={2} aria-hidden />
            {tendance.texte}
          </span>
        )}
        {detail && <span>{detail}</span>}
      </div>
    </div>
  );
}

export function EtatVide({
  texte,
  lien,
  Icone,
}: {
  texte: string;
  lien?: { href: string; libelle: string };
  Icone?: LucideIcon;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center text-sm text-slate-600">
      {Icone && (
        <span className="grid size-10 place-items-center rounded-full bg-white text-slate-400 ring-1 ring-slate-200">
          <Icone size={18} strokeWidth={1.75} aria-hidden />
        </span>
      )}
      <p className="max-w-md">{texte}</p>
      {lien && (
        <Link href={lien.href} className="inline-flex items-center gap-1 font-medium text-marque hover:underline">
          {lien.libelle}
          <ArrowRight size={14} strokeWidth={1.75} aria-hidden />
        </Link>
      )}
    </div>
  );
}

// Initiales d'une entreprise dans un carré teinté (teinte stable par nom).
const TEINTES = [
  "bg-sky-50 text-sky-800 ring-sky-200/70",
  "bg-amber-50 text-amber-900 ring-amber-200/70",
  "bg-emerald-50 text-emerald-800 ring-emerald-200/70",
  "bg-teal-50 text-teal-800 ring-teal-200/70",
  "bg-rose-50 text-rose-800 ring-rose-200/70",
  "bg-slate-100 text-slate-700 ring-slate-200",
];
export function Initiales({ nom, taille = "normale" }: { nom: string; taille?: "normale" | "grande" }) {
  const mots = nom
    .replace(/\b(SARL|SA|SAS|SPRL|SUARL|ETS|Ets)\b/g, "")
    .split(/\s+/)
    .filter((m) => /\p{L}/u.test(m));
  const lettres = ((mots[0]?.[0] ?? "") + (mots[1]?.[0] ?? "")).toUpperCase() || "?";
  let h = 0;
  for (const c of nom) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const grande = taille === "grande";
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-lg font-semibold ring-1 ring-inset ${TEINTES[h % TEINTES.length]} ${grande ? "size-12 text-base" : "size-9 text-xs"}`}
      aria-hidden
    >
      {lettres}
    </span>
  );
}

// Barres en SVG fait main : repères horizontaux, aujourd'hui en ambre.
export function Barres({ valeurs, legende }: { valeurs: { jour: string; n: number }[]; legende: string }) {
  const max = Math.max(1, ...valeurs.map((v) => v.n));
  const haut = Math.max(2, Math.ceil(max / 2) * 2); // repère pair au-dessus du max
  const largeur = 100 / valeurs.length;
  const total = valeurs.reduce((s, v) => s + v.n, 0);
  const fmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });
  const etiquette = (i: number) => fmt.format(new Date(`${valeurs[i].jour}T12:00:00`));
  return (
    <figure className="flex flex-col gap-3">
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-semibold tracking-tight text-slate-950 tabular-nums">{total}</span>
        <span className="text-[13px] text-slate-500">{total > 1 ? "inscriptions" : "inscription"} sur 30 jours</span>
      </div>
      <div className="relative">
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between text-[11px] text-slate-400 tabular-nums" aria-hidden>
          {[haut, haut / 2, 0].map((r) => (
            <div key={r} className="flex items-center gap-2">
              <span className="w-4 text-right">{r}</span>
              <span className="h-px flex-1 border-t border-dashed border-slate-200" />
            </div>
          ))}
        </div>
        <svg
          viewBox="0 0 100 40"
          preserveAspectRatio="none"
          className="relative ml-6 h-36 w-[calc(100%-1.5rem)]"
          role="img"
          aria-label={`${legende} : ${total}`}
        >
          {valeurs.map((v, i) => {
            const h = (v.n / haut) * 40;
            const dernier = i === valeurs.length - 1;
            return (
              <g key={v.jour} className="group">
                <rect x={i * largeur} y="0" width={largeur} height="40" fill="transparent" />
                <rect
                  x={i * largeur + largeur * 0.18}
                  y={40 - Math.max(h, v.n ? 0.8 : 0)}
                  width={largeur * 0.64}
                  height={Math.max(h, v.n ? 0.8 : 0)}
                  rx="0.6"
                  className={`${dernier ? "fill-ambre" : "fill-marque"} transition-opacity group-hover:opacity-70`}
                />
                <title>{`${etiquette(i)} : ${v.n} ${v.n > 1 ? "inscriptions" : "inscription"}`}</title>
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption className="ml-6 flex justify-between text-[11px] text-slate-500 tabular-nums">
        <span>{etiquette(0)}</span>
        <span>{etiquette(Math.floor(valeurs.length / 2))}</span>
        <span>Aujourd’hui</span>
      </figcaption>
    </figure>
  );
}
