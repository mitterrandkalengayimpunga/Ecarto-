import Link from "next/link";
import { seDeconnecter } from "@/app/actions/auth";
import { siteConfig } from "@/config/site";

// Éléments communs des tableaux de bord (composants serveur).

export { litres, francs, ecartTexte } from "@/lib/formats";

export function EnTete({
  titre,
  sousTitre,
  liens = [],
}: {
  titre: string;
  sousTitre: string;
  liens?: { href: string; libelle: string; actif?: boolean }[];
}) {
  return (
    <header className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">{siteConfig.nom}</p>
          <h1 className="text-xl font-bold">{titre}</h1>
          <p className="text-sm text-slate-500">{sousTitre}</p>
        </div>
        <form action={seDeconnecter}>
          <button className="text-sm text-slate-600 underline">Se déconnecter</button>
        </form>
      </div>
      {liens.length > 0 && (
        <nav className="flex gap-2 text-sm">
          {liens.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-full px-3 py-1 ${l.actif ? "bg-slate-900 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`}
            >
              {l.libelle}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

export function Section({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{titre}</h2>
      {children}
    </section>
  );
}

export function Carte({ titre, sousTitre, children }: { titre: string; sousTitre?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-black/10 bg-white p-4">
      <h3 className="font-semibold">{titre}</h3>
      {sousTitre && <p className="mb-2 text-xs text-slate-500">{sousTitre}</p>}
      <div className={sousTitre ? "" : "mt-2"}>{children}</div>
    </div>
  );
}

// Tuile de chiffre clé. `etat` : couleur d'état, toujours avec une icône et un mot.
export function Tuile({
  libelle,
  valeur,
  detail,
  etat,
  principal = false,
}: {
  libelle: string;
  valeur: string;
  detail?: string;
  etat?: "bon" | "alerte" | "neutre";
  principal?: boolean;
}) {
  const marque =
    etat === "alerte" ? (
      <span className="text-ecart" aria-hidden>
        ▲{" "}
      </span>
    ) : etat === "bon" ? (
      <span className="text-juste" aria-hidden>
        ✓{" "}
      </span>
    ) : null;
  return (
    <div className="rounded-xl border border-black/10 bg-white p-3">
      <p className="text-xs text-slate-500">{libelle}</p>
      <p className={`mt-1 font-semibold leading-tight ${principal ? "text-3xl" : "text-xl"}`}>{valeur}</p>
      {detail && (
        <p className={`mt-1 text-xs ${etat === "alerte" ? "text-ecart" : etat === "bon" ? "text-juste" : "text-slate-500"}`}>
          {marque}
          {detail}
        </p>
      )}
    </div>
  );
}

export function GrilleTuiles({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{children}</div>;
}
