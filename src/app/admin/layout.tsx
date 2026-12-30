import type { Metadata } from "next";
import Link from "next/link";
import { Inbox, LogOut, Search } from "lucide-react";
import { seDeconnecter } from "@/app/actions/auth";
import { BoutonInstallation } from "@/components/application/installation";
import { Logo } from "@/components/logo";
import { NavBas, NavLaterale } from "@/components/admin/nav";
import { emailAdmin, exigerAdmin } from "@/lib/admin/porte";
import { compterDemandesEnAttente } from "@/lib/admin/donnees";
import { cleSecreteConfiguree } from "@/lib/supabase/admin";
import { instant } from "@/lib/admin/abonnement";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

function Pastille() {
  return (
    <span className="rounded-md bg-marque px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-white uppercase">Admin</span>
  );
}

// Recherche rapide : envoie vers la liste des entreprises (marche sans JavaScript).
function Recherche({ className = "" }: { className?: string }) {
  return (
    <form action="/admin/entreprises" method="get" role="search" className={`relative ${className}`}>
      <label htmlFor="recherche-admin" className="sr-only">
        Rechercher une entreprise
      </label>
      <Search size={16} strokeWidth={1.75} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
      <input
        id="recherche-admin"
        type="search"
        name="q"
        placeholder="Rechercher une entreprise…"
        className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-marque focus:bg-white focus:ring-2 focus:ring-marque/15 focus:outline-none"
      />
    </form>
  );
}

// Porte n° 2 : un non-admin reçoit une 404, comme si /admin n'existait pas.
export default async function LayoutAdmin({ children }: LayoutProps<"/admin">) {
  await exigerAdmin();
  const cle = cleSecreteConfiguree();
  const [demandes, email] = await Promise.all([cle ? compterDemandesEnAttente().catch(() => 0) : 0, emailAdmin()]);
  const date = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Kinshasa" }).format(instant());

  return (
    <div className="min-h-dvh bg-slate-50 lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-slate-200/80 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2 border-b border-slate-100 px-5">
          <Link href="/admin" aria-label="Vue d’ensemble">
            <Logo />
          </Link>
          <Pastille />
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-5">
          <NavLaterale demandes={demandes} />
        </div>
        <div className="flex items-center gap-3 border-t border-slate-100 p-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-marque text-sm font-semibold text-white" aria-hidden>
            {(email?.[0] ?? "A").toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-slate-900">Propriétaire</p>
            <p className="truncate text-xs text-slate-500">{email ?? "Admin Ecarto"}</p>
          </div>
          <form action={seDeconnecter}>
            <button
              type="submit"
              title="Se déconnecter"
              className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <LogOut size={18} strokeWidth={1.75} aria-hidden />
              <span className="sr-only">Se déconnecter</span>
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Ordinateur : barre du haut avec la date et la recherche. */}
        <header className="sticky top-0 z-30 hidden h-16 items-center gap-6 border-b border-slate-200/80 bg-white/85 px-8 backdrop-blur lg:flex">
          <p className="shrink-0 text-sm text-slate-500 first-letter:uppercase">{date}</p>
          <BoutonInstallation className="ml-auto" />
          <Recherche className="w-full max-w-sm" />
        </header>

        {/* Téléphone : logo, demandes, déconnexion. */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur lg:hidden">
          <div className="flex items-center gap-2">
            <Logo />
            <Pastille />
          </div>
          <div className="flex items-center gap-1">
            <BoutonInstallation />
            <Link
              href="/administration"
              className="relative grid size-10 place-items-center rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label={`Demandes d’inscription${demandes ? ` : ${demandes} en attente` : ""}`}
            >
              <Inbox size={20} strokeWidth={1.75} aria-hidden />
              {demandes > 0 && (
                <span className="absolute top-1 right-1 grid min-w-4 place-items-center rounded-full bg-ambre px-1 text-[10px] leading-4 font-semibold text-marque tabular-nums">
                  {demandes}
                </span>
              )}
            </Link>
            <form action={seDeconnecter}>
              <button type="submit" className="grid size-10 place-items-center rounded-lg text-slate-600 hover:bg-slate-100" aria-label="Se déconnecter">
                <LogOut size={20} strokeWidth={1.75} aria-hidden />
              </button>
            </form>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-10 lg:pb-12">
          <Recherche className="mb-5 lg:hidden" />
          {cle ? (
            children
          ) : (
            <div role="alert" className="flex max-w-xl flex-col gap-2 rounded-xl border border-amber-300 bg-white p-5">
              <h1 className="text-base font-semibold text-slate-900">Clé secrète absente sur le serveur</h1>
              <p className="text-sm text-slate-700">
                L’admin lit toutes les entreprises avec la clé secrète Supabase. Ajoutez SUPABASE_SECRET_KEY dans
                les variables d’environnement de Vercel (type Sensitive), puis redéployez.
              </p>
            </div>
          )}
        </main>
      </div>
      <NavBas />
    </div>
  );
}
