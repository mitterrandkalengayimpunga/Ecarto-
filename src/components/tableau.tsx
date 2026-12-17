import Link from "next/link";
import { seDeconnecter } from "@/app/actions/auth";
import { Logo } from "@/components/logo";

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
    <header className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" aria-label="Ecarto, accueil">
          <Logo />
        </Link>
        <form action={seDeconnecter}>
          <button className="rounded-lg px-2 py-1 text-sm text-slate-600 hover:bg-white">Se déconnecter</button>
        </form>
      </div>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-marque">{titre}</h1>
        <p className="text-sm text-slate-500">{sousTitre}</p>
      </div>
      {liens.length > 0 && (
        <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 text-sm">
          {liens.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={l.actif ? "page" : undefined}
              className={`shrink-0 rounded-full px-4 py-2 font-medium ${l.actif ? "bg-marque text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`}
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
      <p className={`mt-1 font-semibold leading-tight tabular-nums ${principal ? "text-2xl sm:text-3xl" : "text-lg sm:text-xl"}`}>{valeur}</p>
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
