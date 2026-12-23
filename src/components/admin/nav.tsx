"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, CreditCard, Inbox, LayoutDashboard, ScrollText, Wallet, type LucideIcon } from "lucide-react";

type Lien = { href: string; libelle: string; court: string; Icone: LucideIcon };

const GROUPES: { titre: string; liens: Lien[] }[] = [
  {
    titre: "Pilotage",
    liens: [{ href: "/admin", libelle: "Vue d’ensemble", court: "Accueil", Icone: LayoutDashboard }],
  },
  {
    titre: "Clients",
    liens: [
      { href: "/admin/entreprises", libelle: "Entreprises", court: "Clients", Icone: Building2 },
      { href: "/admin/abonnements", libelle: "Abonnements", court: "Abonnements", Icone: CreditCard },
      { href: "/admin/paiements", libelle: "Paiements", court: "Paiements", Icone: Wallet },
    ],
  },
  {
    titre: "Contrôle",
    liens: [{ href: "/admin/journal", libelle: "Journal", court: "Journal", Icone: ScrollText }],
  },
];

const LIENS = GROUPES.flatMap((g) => g.liens);
const actif = (chemin: string, href: string) => (href === "/admin" ? chemin === href : chemin.startsWith(href));
const classeLien =
  "group relative flex min-h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100/80 hover:text-slate-950 aria-[current=page]:bg-slate-100 aria-[current=page]:text-slate-950";

// Barre latérale (ordinateur).
export function NavLaterale({ demandes }: { demandes: number }) {
  const chemin = usePathname();
  return (
    <nav className="flex flex-col gap-5" aria-label="Admin">
      {GROUPES.map((g) => (
        <div key={g.titre} className="flex flex-col gap-0.5">
          <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">{g.titre}</p>
          {g.liens.map(({ href, libelle, Icone }) => (
            <Link key={href} href={href} aria-current={actif(chemin, href) ? "page" : undefined} className={classeLien}>
              <span className="absolute inset-y-1.5 -left-3 w-0.5 rounded-full bg-ambre opacity-0 group-aria-[current=page]:opacity-100" aria-hidden />
              <Icone size={18} strokeWidth={1.75} aria-hidden className="text-slate-400 group-hover:text-slate-600 group-aria-[current=page]:text-marque" />
              {libelle}
            </Link>
          ))}
          {g.titre === "Contrôle" && (
            <Link href="/administration" className={classeLien}>
              <Inbox size={18} strokeWidth={1.75} aria-hidden className="text-slate-400 group-hover:text-slate-600" />
              Demandes d’inscription
              {demandes > 0 && (
                <span className="ml-auto grid min-w-5 place-items-center rounded-full bg-ambre px-1.5 text-[11px] leading-5 font-semibold text-marque tabular-nums">
                  {demandes}
                </span>
              )}
            </Link>
          )}
        </div>
      ))}
    </nav>
  );
}

// Barre du bas (téléphone) : 5 onglets, libellés entiers.
export function NavBas() {
  const chemin = usePathname();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      aria-label="Admin"
    >
      {LIENS.map(({ href, court, Icone }) => (
        <Link
          key={href}
          href={href}
          aria-current={actif(chemin, href) ? "page" : undefined}
          className="group flex min-h-14 flex-col items-center justify-center gap-1 px-0.5 text-[10.5px] font-medium tracking-tight text-slate-500 aria-[current=page]:text-marque"
        >
          <span className="grid h-7 w-12 place-items-center rounded-full group-aria-[current=page]:bg-slate-100">
            <Icone size={18} strokeWidth={1.75} aria-hidden />
          </span>
          {court}
        </Link>
      ))}
    </nav>
  );
}
