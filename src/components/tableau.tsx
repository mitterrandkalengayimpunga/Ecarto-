import Link from "next/link";
import { AlertTriangle, CheckCircle2, KeyRound, LogOut, type LucideIcon } from "lucide-react";
import { seDeconnecter } from "@/app/actions/auth";
import { Logo } from "@/components/logo";
import { BoutonInstallation } from "@/components/application/installation";
import { instant } from "@/lib/admin/abonnement";
import { siteConfig } from "@/config/site";

// Éléments communs des tableaux de bord (composants serveur).

export { litres, francs, ecartTexte } from "@/lib/formats";

const dateDuJour = new Intl.DateTimeFormat("fr-FR", { timeZone: siteConfig.fuseau, weekday: "long", day: "numeric", month: "long" });

export function EnTete({
  titre,
  sousTitre,
  liens = [],
  action,
}: {
  titre: string;
  sousTitre: string;
  liens?: { href: string; libelle: string; actif?: boolean }[];
  action?: React.ReactNode;
}) {
  const [nom, role] = sousTitre.split(" · ");
  const jour = dateDuJour.format(instant());
  return (
    <header className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" aria-label="Ecarto, accueil">
          <Logo />
        </Link>
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-marque text-xs font-semibold text-white" aria-hidden>
            {nom.trim().charAt(0).toUpperCase()}
          </span>
          <div className="hidden min-w-0 leading-tight sm:block">
            <p className="truncate text-sm font-medium text-slate-900">{nom}</p>
            {role && <p className="truncate text-xs text-slate-500">{role}</p>}
          </div>
          <BoutonInstallation />
          <Link
            href="/mot-de-passe"
            className="grid size-9 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-white hover:text-slate-900"
            aria-label="Changer mon mot de passe"
            title="Changer mon mot de passe"
          >
            <KeyRound size={17} strokeWidth={1.75} aria-hidden />
          </Link>
          <form action={seDeconnecter}>
            <button
              className="grid size-9 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-white hover:text-slate-900"
              aria-label="Se déconnecter"
              title="Se déconnecter"
            >
              <LogOut size={18} strokeWidth={1.75} aria-hidden />
            </button>
          </form>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500 first-letter:uppercase">{jour}</p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-slate-950 sm:text-[28px]">{titre}</h1>
          <p className="mt-1 text-sm text-slate-600 sm:hidden">{sousTitre}</p>
        </div>
        {action}
      </div>

      {liens.length > 0 && (
        <nav className="-mx-4 flex gap-1 overflow-x-auto border-b border-slate-200 px-4 text-sm sm:mx-0 sm:px-0">
          {liens.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={l.actif ? "page" : undefined}
              className={`-mb-px shrink-0 border-b-2 px-3 pb-2.5 font-medium transition-colors ${
                l.actif ? "border-marque text-slate-950" : "border-transparent text-slate-500 hover:text-slate-900"
              }`}
            >
              {l.libelle}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

export function Section({ titre, description, children }: { titre: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-base font-semibold text-slate-950">{titre}</h2>
        {description && <p className="text-sm text-slate-500">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function Carte({ titre, sousTitre, children }: { titre: string; sousTitre?: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
      <h3 className="font-semibold text-slate-950">{titre}</h3>
      {sousTitre && <p className="mt-0.5 text-[13px] text-slate-500">{sousTitre}</p>}
      <div className="mt-4">{children}</div>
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
  Icone,
}: {
  libelle: string;
  valeur: string;
  detail?: string;
  etat?: "bon" | "alerte" | "neutre";
  principal?: boolean;
  Icone?: LucideIcon;
}) {
  const Marque = etat === "alerte" ? AlertTriangle : etat === "bon" ? CheckCircle2 : null;
  return (
    <div
      className={`flex min-w-0 flex-col rounded-xl border bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-4 ${
        etat === "alerte" ? "border-red-200" : "border-slate-200/80"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-medium text-slate-600">{libelle}</p>
        {Icone && (
          <span className="hidden size-7 shrink-0 place-items-center rounded-md bg-slate-50 text-slate-500 ring-1 ring-slate-200/70 min-[400px]:grid">
            <Icone size={15} strokeWidth={1.75} aria-hidden />
          </span>
        )}
      </div>
      <p
        className={`mt-2 leading-tight font-semibold tracking-tight text-slate-950 tabular-nums ${principal ? "text-2xl sm:text-[28px]" : "text-lg sm:text-xl"}`}
      >
        {valeur}
      </p>
      {detail && (
        <p
          className={`mt-auto flex items-start gap-1 pt-2 text-xs ${
            etat === "alerte" ? "font-medium text-ecart" : etat === "bon" ? "font-medium text-juste" : "text-slate-500"
          }`}
        >
          {Marque && <Marque size={13} strokeWidth={2} className="mt-px shrink-0" aria-hidden />}
          {detail}
        </p>
      )}
    </div>
  );
}

export function GrilleTuiles({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">{children}</div>;
}

// Bilan en une ligne : vert si tout est juste, sinon la liste de ce qui cloche.
export function Bilan({ points }: { points: string[] | null }) {
  if (points === null) return null;
  const bon = points.length === 0;
  const Icone = bon ? CheckCircle2 : AlertTriangle;
  return (
    <div
      role="status"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${bon ? "border-emerald-200 bg-emerald-50/70" : "border-red-200 bg-red-50/70"}`}
    >
      <Icone size={20} strokeWidth={1.75} className={`mt-0.5 shrink-0 ${bon ? "text-juste" : "text-ecart"}`} aria-hidden />
      <div className="min-w-0 text-sm">
        <p className={`font-semibold ${bon ? "text-emerald-900" : "text-red-900"}`}>
          {bon ? "Tout est juste aujourd’hui" : "À vérifier aujourd’hui"}
        </p>
        <p className={bon ? "text-emerald-800" : "text-red-800"}>{bon ? "Caisses, cuves et postes concordent." : points.join(" · ")}</p>
      </div>
    </div>
  );
}
