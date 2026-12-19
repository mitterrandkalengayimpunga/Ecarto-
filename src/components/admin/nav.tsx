"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, CreditCard, Inbox, LayoutDashboard, ScrollText, Wallet } from "lucide-react";

const LIENS = [
  { href: "/admin", libelle: "Vue d'ensemble", court: "Accueil", Icone: LayoutDashboard },
  { href: "/admin/entreprises", libelle: "Entreprises", court: "Clients", Icone: Building2 },
  { href: "/admin/abonnements", libelle: "Abonnements", court: "Abonn.", Icone: CreditCard },
  { href: "/admin/paiements", libelle: "Paiements", court: "Paiements", Icone: Wallet },
  { href: "/admin/journal", libelle: "Journal", court: "Journal", Icone: ScrollText },
] as const;

const actif = (chemin: string, href: string) => (href === "/admin" ? chemin === href : chemin.startsWith(href));

// Barre latérale (ordinateur).
export function NavLaterale({ demandes }: { demandes: number }) {
  const chemin = usePathname();
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Admin">
      {LIENS.map(({ href, libelle, Icone }) => (
        <Link
          key={href}
          href={href}
          aria-current={actif(chemin, href) ? "page" : undefined}
          className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 aria-[current=page]:bg-slate-100 aria-[current=page]:text-slate-900"
        >
          <Icone size={18} strokeWidth={1.75} aria-hidden />
          {libelle}
        </Link>
      ))}
      <Link
        href="/administration"
        className="mt-3 flex min-h-10 items-center gap-2.5 rounded-lg border-t border-slate-200 px-3 pt-3 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <Inbox size={18} strokeWidth={1.75} aria-hidden />
        Demandes d&apos;inscription
        {demandes > 0 && (
          <span className="ml-auto rounded-full bg-marque px-2 py-0.5 text-xs font-semibold text-white tabular-nums">
            {demandes}
          </span>
        )}
      </Link>
    </nav>
  );
}

// Barre du bas (téléphone).
export function NavBas() {
  const chemin = usePathname();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      aria-label="Admin"
    >
      {LIENS.map(({ href, court, Icone }) => (
        <Link
          key={href}
          href={href}
          aria-current={actif(chemin, href) ? "page" : undefined}
          className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500 aria-[current=page]:text-marque"
        >
          <Icone size={18} strokeWidth={1.75} aria-hidden />
          {court}
        </Link>
      ))}
    </nav>
  );
}
