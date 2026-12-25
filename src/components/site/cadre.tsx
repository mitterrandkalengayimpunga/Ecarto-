import Link from "next/link";
import { ArrowRight, Menu, MessageCircle, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/logo";
import { siteConfig } from "@/config/site";

// Cadre des pages publiques (accueil, à propos, contact) :
// en-tête collant avec les onglets, barre latérale, pied de page.
// Aucun JavaScript : le menu du téléphone est un <details>.

export type Onglet =
  | "accueil"
  | "fonctionnement"
  | "offres"
  | "a-propos"
  | "contact";

const ONGLETS: { id: Onglet; libelle: string; href: string }[] = [
  { id: "accueil", libelle: "Accueil", href: "/" },
  { id: "fonctionnement", libelle: "Fonctionnement", href: "/fonctionnement" },
  { id: "offres", libelle: "Offres", href: "/offres" },
  { id: "a-propos", libelle: "À propos", href: "/a-propos" },
  { id: "contact", libelle: "Contact", href: "/contact" },
];

const ANNEE = new Date().getFullYear();

// actions = false : sans les boutons « Inscrire » et « Se connecter »
// (l'accueil les porte déjà dans sa bannière).
export function EnTeteSite({
  actif,
  actions = true,
}: {
  actif: Onglet;
  actions?: boolean;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="Ecarto, accueil" className="shrink-0">
          <Logo />
        </Link>

        <nav
          aria-label="Navigation principale"
          className="hidden h-full items-stretch gap-1 lg:flex"
        >
          {ONGLETS.map((o) => (
            <Link
              key={o.id}
              href={o.href}
              aria-current={o.id === actif ? "page" : undefined}
              className={`relative flex items-center px-3 text-sm font-medium transition-colors ${
                o.id === actif
                  ? "text-marque after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-ambre"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              {o.libelle}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {actions && (
            <>
              <Link
                href="/?acces=inscription"
                scroll={false}
                className="hidden h-10 items-center rounded-lg px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950 md:inline-flex"
              >
                Inscrire mon entreprise
              </Link>
              <Link
                href="/?acces=connexion"
                scroll={false}
                className="inline-flex h-10 items-center rounded-lg bg-marque px-4 text-sm font-semibold text-white hover:bg-marque-clair"
              >
                Se connecter
              </Link>
            </>
          )}
          <details className="group relative lg:hidden">
            <summary
              className="grid size-10 cursor-pointer list-none place-items-center rounded-lg text-slate-700 hover:bg-slate-100 [&::-webkit-details-marker]:hidden"
              aria-label="Ouvrir le menu"
            >
              <Menu size={20} strokeWidth={1.75} aria-hidden />
            </summary>
            <nav
              aria-label="Menu"
              className="absolute right-0 mt-2 flex w-60 flex-col rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg shadow-slate-900/10"
            >
              {ONGLETS.map((o) => (
                <Link
                  key={o.id}
                  href={o.href}
                  aria-current={o.id === actif ? "page" : undefined}
                  className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                    o.id === actif
                      ? "bg-marque/5 text-marque"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {o.libelle}
                </Link>
              ))}
              {actions && (
                <Link
                  href="/?acces=inscription"
                  scroll={false}
                  className="mt-1 rounded-lg border-t border-slate-100 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Inscrire mon entreprise
                </Link>
              )}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

export type EntreeSommaire = {
  href: string;
  libelle: string;
  Icone: LucideIcon;
};

// Barre latérale : sommaire de la page (ancres) et raccourcis. Collante à
// l'écran ; sur téléphone, le sommaire devient une ligne d'étiquettes.
export function BarreLaterale({
  sommaire,
  children,
}: {
  sommaire: EntreeSommaire[];
  children?: React.ReactNode;
}) {
  return (
    <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
      <nav aria-label="Sur cette page" className="flex flex-col gap-3">
        <p className="hidden text-[11px] font-semibold tracking-wider text-slate-500 uppercase lg:block">
          Sur cette page
        </p>
        <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0 lg:pb-0">
          {sommaire.map(({ href, libelle, Icone }) => (
            <li key={href} className="shrink-0">
              <a
                href={href}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-medium whitespace-nowrap text-slate-700 hover:border-slate-300 hover:text-slate-950 lg:rounded-lg lg:border-transparent lg:bg-transparent lg:px-2.5 lg:py-2 lg:text-sm lg:hover:bg-white"
              >
                <Icone
                  size={16}
                  strokeWidth={1.75}
                  className="text-slate-400"
                  aria-hidden
                />
                {libelle}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-6 hidden flex-col gap-3 lg:flex">
        {children ?? (
          <>
            <Link
              href="/contact"
              className="group rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300"
            >
              <span
                className="grid size-8 place-items-center rounded-lg bg-amber-50 text-amber-700"
                aria-hidden
              >
                <MessageCircle size={16} strokeWidth={1.75} />
              </span>
              <p className="mt-3 text-sm font-semibold text-slate-950">
                Une question ?
              </p>
              <p className="mt-0.5 text-[13px] text-slate-500">
                Écrivez-nous, nous vous rappelons.
              </p>
              <p className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-marque">
                Nous contacter{" "}
                <ArrowRight
                  size={14}
                  strokeWidth={2}
                  className="transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </p>
            </Link>
            <Link
              href="/?acces=inscription"
              scroll={false}
              className="rounded-xl bg-marque p-4 text-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] hover:bg-marque-clair"
            >
              <p className="text-sm font-semibold">Inscrire mon entreprise</p>
              <p className="mt-0.5 text-[13px] text-white/75">
                14 jours d’essai après validation de votre RCCM.
              </p>
            </Link>
          </>
        )}
      </div>
    </aside>
  );
}

// Grille page : barre latérale à gauche à l'écran, au-dessus sur téléphone.
export function CorpsPage({
  barre,
  children,
}: {
  barre: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-12 lg:py-14">
      {barre}
      <main id="contenu" className="flex min-w-0 flex-col gap-16">
        {children}
      </main>
    </div>
  );
}

// Pied de page : présentation, puis trois colonnes Produit, Ecarto, Accès.
const COLONNES_PIED: { titre: string; liens: { libelle: string; href: string }[] }[] = [
  {
    titre: "Produit",
    liens: [
      { libelle: "L’écart à trois", href: "/fonctionnement#ecart" },
      { libelle: "Comment ça marche", href: "/fonctionnement#fonctionnement" },
      { libelle: "Chacun son écran", href: "/fonctionnement#roles" },
      { libelle: "Offres", href: "/offres" },
    ],
  },
  {
    titre: "Ecarto",
    liens: [
      { libelle: "À propos", href: "/a-propos" },
      { libelle: "Contact", href: "/contact" },
      { libelle: "Inscrire mon entreprise", href: "/?acces=inscription" },
    ],
  },
  {
    titre: "Accès",
    liens: [
      { libelle: "Connexion du bureau", href: "/?acces=connexion&mode=email" },
      { libelle: "Connexion des pompistes", href: "/?acces=connexion" },
    ],
  },
];

export function PiedDePage() {
  return (
    <footer className="mt-auto bg-marque text-white">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="col-span-2 flex flex-col gap-3 md:col-span-1">
          <span className="w-fit rounded-xl bg-white px-2 py-1">
            <Logo />
          </span>
          <p className="max-w-xs text-sm text-white/70">Le détecteur d’écarts des stations-service : index, cuves et caisse, chaque soir.</p>
        </div>
        {COLONNES_PIED.map((c) => (
          <div key={c.titre}>
            <p className="text-[11px] font-semibold tracking-wider text-ambre uppercase">{c.titre}</p>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {c.liens.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-white/80 hover:text-white">
                    {l.libelle}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {ANNEE} {siteConfig.nom}. Tous droits réservés.</p>
          <p>Fait pour les stations-service de {siteConfig.pays}.</p>
        </div>
      </div>
    </footer>
  );
}

// Bandeau de titre des pages intérieures (à propos, contact).
export function BandeauPage({
  surtitre,
  titre,
  texte,
}: {
  surtitre: string;
  titre: string;
  texte: string;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-marque text-white">
      <div
        className="absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(50% 90% at 90% 0%, rgba(245,158,11,.25), transparent 60%)",
        }}
        aria-hidden
      />
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-12 sm:px-6 md:py-16">
        <p className="text-xs font-semibold tracking-wider text-ambre uppercase">
          {surtitre}
        </p>
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">
          {titre}
        </h1>
        <p className="max-w-2xl text-lg text-white/80">{texte}</p>
      </div>
    </section>
  );
}
