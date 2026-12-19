import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { NavBas, NavLaterale } from "@/components/admin/nav";
import { exigerAdmin } from "@/lib/admin/porte";
import { compterDemandesEnAttente } from "@/lib/admin/donnees";
import { cleSecreteConfiguree } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

// Porte n° 2 : un non-admin reçoit une 404, comme si /admin n'existait pas.
export default async function LayoutAdmin({ children }: LayoutProps<"/admin">) {
  await exigerAdmin();
  const cle = cleSecreteConfiguree();
  const demandes = cle ? await compterDemandesEnAttente().catch(() => 0) : 0;

  return (
    <div className="min-h-dvh bg-slate-50 lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="hidden border-r border-slate-200 bg-white px-3 py-5 lg:flex lg:flex-col lg:gap-6">
        <div className="flex items-center gap-2 px-2">
          <Link href="/admin" aria-label="Vue d'ensemble">
            <Logo />
          </Link>
          <span className="rounded-md bg-marque px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-white uppercase">Admin</span>
        </div>
        <NavLaterale demandes={demandes} />
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center gap-2">
            <Logo />
            <span className="rounded-md bg-marque px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-white uppercase">Admin</span>
          </div>
          <Link href="/administration" className="text-sm font-medium text-marque">
            Demandes{demandes > 0 ? ` (${demandes})` : ""}
          </Link>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:pt-8 lg:pb-10">
          {cle ? (
            children
          ) : (
            <div role="alert" className="flex max-w-xl flex-col gap-2 rounded-xl border border-amber-300 bg-white p-5">
              <h1 className="text-base font-semibold text-slate-900">Clé secrète absente sur le serveur</h1>
              <p className="text-sm text-slate-700">
                L&apos;admin lit toutes les entreprises avec la clé secrète Supabase. Ajoutez SUPABASE_SECRET_KEY dans
                les variables d&apos;environnement de Vercel (type Sensitive), puis redéployez.
              </p>
            </div>
          )}
        </main>
      </div>
      <NavBas />
    </div>
  );
}
