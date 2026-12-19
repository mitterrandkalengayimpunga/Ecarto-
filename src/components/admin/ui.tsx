import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { COULEURS_ETAT, LIBELLES_ETAT, type EtatAbonnement } from "@/lib/admin/abonnement";

export function BadgeEtat({ etat }: { etat: EtatAbonnement }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${COULEURS_ETAT[etat]}`}>
      {LIBELLES_ETAT[etat]}
    </span>
  );
}

export function EnTetePage({ titre, description, children }: { titre: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{titre}</h1>
        {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
      </div>
      {children}
    </div>
  );
}

export function Section({ titre, action, children }: { titre: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-900">{titre}</h2>
        {action}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function CarteChiffre({
  libelle,
  valeur,
  Icone,
  variation,
}: {
  libelle: string;
  valeur: string;
  Icone: LucideIcon;
  variation?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between text-sm text-slate-600">
        {libelle}
        <Icone size={18} strokeWidth={1.75} className="text-slate-400" aria-hidden />
      </div>
      <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">{valeur}</p>
      {variation && <p className="mt-1 text-xs text-slate-600">{variation}</p>}
    </div>
  );
}

export function EtatVide({ texte, lien }: { texte: string; lien?: { href: string; libelle: string } }) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-600">
      <p>{texte}</p>
      {lien && (
        <Link href={lien.href} className="font-medium text-marque underline underline-offset-2">
          {lien.libelle}
        </Link>
      )}
    </div>
  );
}

// Inscriptions par jour : barres en SVG fait main.
export function Barres({ valeurs, legende }: { valeurs: { jour: string; n: number }[]; legende: string }) {
  const max = Math.max(1, ...valeurs.map((v) => v.n));
  const largeur = 100 / valeurs.length;
  const total = valeurs.reduce((s, v) => s + v.n, 0);
  return (
    <figure>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-32 w-full" role="img" aria-label={`${legende} : ${total}`}>
        <line x1="0" y1="39.8" x2="100" y2="39.8" stroke="#e2e8f0" strokeWidth="0.4" />
        {valeurs.map((v, i) => {
          const h = (v.n / max) * 36;
          return (
            <rect key={v.jour} x={i * largeur + largeur * 0.15} y={39.6 - h} width={largeur * 0.7} height={h} rx="0.4" fill="#0b2545">
              <title>{`${v.jour} : ${v.n}`}</title>
            </rect>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex justify-between text-xs text-slate-500">
        <span>il y a 30 jours</span>
        <span>aujourd&apos;hui</span>
      </figcaption>
    </figure>
  );
}
