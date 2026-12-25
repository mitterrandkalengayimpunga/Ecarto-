import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  Briefcase,
  Calculator,
  Check,
  Compass,
  Droplets,
  Eye,
  Fuel,
  Gauge,
  HeartHandshake,
  Lock,
  ScrollText,
  Smartphone,
  Target,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { BarreLaterale, CorpsPage, EnTeteSite, PiedDePage, type EntreeSommaire } from "@/components/site/cadre";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "À propos",
  description: "Pourquoi Ecarto existe, ce qu’il fait et les principes qui le guident.",
};

const SOMMAIRE: EntreeSommaire[] = [
  { href: "#mission", libelle: "Notre mission", Icone: Target },
  { href: "#probleme", libelle: "Le problème", Icone: Eye },
  { href: "#approche", libelle: "Notre approche", Icone: Compass },
  { href: "#principes", libelle: "Nos principes", Icone: HeartHandshake },
  { href: "#pour-qui", libelle: "Pour qui", Icone: Users },
];

const AVANT = [
  "Relevés tenus sur papier, recopiés plus tard",
  "Écart découvert à l’inventaire de fin de mois",
  "Impossible de savoir à quel poste il est né",
  "La direction attend les chiffres des stations",
];
const APRES = [
  "Index, jauge et caisse saisis sur le téléphone",
  "Écart calculé à chaque poste, automatiquement",
  "On sait où, quand et chez qui il apparaît",
  "Le rapport arrive chez la direction chaque soir",
];

const APPROCHE = [
  {
    Icone: Smartphone,
    titre: "Un téléphone suffit",
    texte: "Rien à installer à la station : chaque pompiste saisit ses index et sa caisse sur son téléphone, même sur un Android d’entrée de gamme.",
  },
  {
    Icone: Gauge,
    titre: "L’écart calculé, pas estimé",
    texte: "Ecarto compare les index des pompes, la jauge des cuves et la caisse du vendeur, et montre l’écart en litres et en francs.",
  },
  {
    Icone: ScrollText,
    titre: "Le rapport du soir",
    texte: "Chaque soir, la direction reçoit le bilan de la journée : ventes, encaissements et écarts, station par station.",
  },
];

const PRINCIPES = [
  {
    Icone: Lock,
    titre: "Confidentialité",
    texte: "Les chiffres d’une entreprise ne sont visibles que par ses membres, selon leur rôle. L’équipe Ecarto ne voit aucune donnée de vente.",
  },
  {
    Icone: ScrollText,
    titre: "Traçabilité",
    texte: "Un poste clôturé ne se modifie plus, et chaque action est inscrite dans un journal qui ne s’efface pas.",
  },
  {
    Icone: Smartphone,
    titre: "Pensé pour le terrain",
    texte: "Réseau faible, téléphones modestes, journées chargées : chaque écran va droit à l’essentiel.",
  },
  {
    Icone: Eye,
    titre: "Clarté",
    texte: "Un écart se lit en un coup d’œil : vert quand tout tombe juste, rouge quand il faut une explication.",
  },
];

const PUBLIC = [
  { Icone: Briefcase, role: "Direction générale et financière", ecran: "Toutes les stations, en direct" },
  { Icone: Calculator, role: "Comptable général", ecran: "Toutes les stations" },
  { Icone: UserCog, role: "Agents comptables", ecran: "Les stations qui leur sont confiées" },
  { Icone: Users, role: "Chefs de site", ecran: "Leur station" },
  { Icone: Fuel, role: "Pompistes", ecran: "Leur service du jour" },
];

// Illustration de la bannière : les trois sources qui convergent vers l'écart.
function TroisSources() {
  const sources = [
    { Icone: Fuel, titre: "Pompes", valeur: "8 420 L" },
    { Icone: Droplets, titre: "Cuves", valeur: "8 385 L" },
    { Icone: Banknote, titre: "Caisse", valeur: "21 008 000 F" },
  ];
  return (
    <div className="relative mx-auto w-full max-w-sm" aria-hidden>
      <div className="grid grid-cols-3 gap-2.5">
        {sources.map(({ Icone, titre, valeur }) => (
          <div key={titre} className="rounded-xl bg-white/10 p-3 text-center ring-1 ring-white/15 backdrop-blur-sm">
            <span className="mx-auto grid size-9 place-items-center rounded-lg bg-white/10 text-ambre">
              <Icone size={18} strokeWidth={1.75} />
            </span>
            <p className="mt-2 text-xs font-medium text-white/70">{titre}</p>
            <p className="mt-0.5 text-[13px] font-semibold text-white tabular-nums">{valeur}</p>
          </div>
        ))}
      </div>
      <svg viewBox="0 0 300 48" className="h-12 w-full text-white/25" fill="none">
        <path d="M50 0v14c0 10 8 18 18 18h64c10 0 18 8 18 16M250 0v14c0 10-8 18-18 18h-64c-10 0-18 8-18 16M150 0v48" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 4" />
      </svg>
      <div className="rounded-2xl bg-white p-4 text-slate-900 shadow-xl shadow-black/25">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Écart du poste <span className="font-normal text-slate-400">· exemple</span></p>
          <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700 ring-1 ring-red-200 ring-inset">À expliquer</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-slate-500">Cuve</p>
            <p className="text-lg font-semibold text-red-700 tabular-nums">−35 L</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Caisse</p>
            <p className="text-lg font-semibold text-red-700 tabular-nums">−42 000 F</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function TitreSection({ surtitre, titre, texte }: { surtitre: string; titre: string; texte?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-semibold tracking-wider text-amber-700 uppercase">{surtitre}</p>
      <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-marque md:text-3xl">{titre}</h2>
      {texte && <p className="mt-2 text-slate-600">{texte}</p>}
    </div>
  );
}

export default function APropos() {
  return (
    <div className="flex flex-1 flex-col">
      <EnTeteSite actif="a-propos" />

      {/* ---- Bannière ------------------------------------------------- */}
      <section className="relative isolate overflow-hidden bg-marque text-white">
        <div
          className="absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(55% 80% at 90% 0%, rgba(245,158,11,.25), transparent 60%), radial-gradient(45% 70% at 0% 100%, rgba(37,125,224,.30), transparent 70%)",
          }}
          aria-hidden
        />
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.15fr_1fr] md:py-16">
          <div className="flex flex-col gap-4">
            <p className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-ambre uppercase ring-1 ring-white/15">
              <span className="size-1.5 rounded-full bg-ambre" aria-hidden />À propos
            </p>
            <h1 className="text-3xl leading-[1.1] font-bold tracking-tight md:text-5xl">
              Rendre visible chaque litre <span className="text-ambre">et chaque franc.</span>
            </h1>
            <p className="max-w-xl text-lg text-white/80">
              {siteConfig.nom} aide les exploitants de stations-service de {siteConfig.pays} à savoir, chaque soir, si
              les pompes, les cuves et la caisse disent la même chose.
            </p>
          </div>
          <TroisSources />
        </div>
      </section>

      <CorpsPage barre={<BarreLaterale sommaire={SOMMAIRE} />}>
        {/* ---- Mission ------------------------------------------------- */}
        <section id="mission" className="scroll-mt-24">
          <figure className="relative overflow-hidden rounded-3xl bg-white p-7 ring-1 ring-slate-200 md:p-10">
            <span className="absolute inset-y-0 left-0 w-1.5 bg-ambre" aria-hidden />
            <p className="text-xs font-semibold tracking-wider text-amber-700 uppercase">Notre mission</p>
            <blockquote className="mt-3 text-xl leading-snug font-semibold tracking-tight text-marque md:text-3xl">
              Qu’un écart se découvre le soir même, et non à l’inventaire de fin de mois.
            </blockquote>
            <figcaption className="mt-4 max-w-2xl text-slate-600">
              Nous donnons à chaque direction une vision juste et quotidienne de ses stations, pour agir pendant qu’il
              est encore temps.
            </figcaption>
          </figure>
        </section>

        {/* ---- Problème : avant / avec Ecarto --------------------------- */}
        <section id="probleme" className="flex scroll-mt-24 flex-col gap-6">
          <TitreSection
            surtitre="Le problème"
            titre="Trois sources qui doivent concorder"
            texte="Ce que les pompes ont débité, ce que les cuves ont perdu et ce que la caisse a reçu : plus une entreprise a de stations, plus ce contrôle est difficile à suivre depuis le bureau."
          />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-slate-100/80 p-6 ring-1 ring-slate-200">
              <p className="text-sm font-semibold text-slate-500">Sans outil</p>
              <ul className="mt-4 flex flex-col gap-3">
                {AVANT.map((t) => (
                  <li key={t} className="flex gap-3 text-sm text-slate-600">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-slate-200 text-slate-500" aria-hidden>
                      <X size={12} strokeWidth={2.5} />
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl bg-white p-6 ring-2 ring-marque">
              <p className="text-sm font-semibold text-marque">Avec {siteConfig.nom}</p>
              <ul className="mt-4 flex flex-col gap-3">
                {APRES.map((t) => (
                  <li key={t} className="flex gap-3 text-sm text-slate-800">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" aria-hidden>
                      <Check size={12} strokeWidth={2.5} />
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ---- Approche : trois étapes --------------------------------- */}
        <section id="approche" className="flex scroll-mt-24 flex-col gap-6">
          <TitreSection surtitre="Notre approche" titre="Simple pour le terrain, précis pour le bureau" />
          <ol className="relative grid gap-4 md:grid-cols-3">
            <span className="absolute top-7 right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-ambre/0 via-ambre/60 to-ambre/0 md:block" aria-hidden />
            {APPROCHE.map(({ Icone, titre, texte }, i) => (
              <li key={titre} className="relative flex flex-col rounded-2xl bg-white p-6 ring-1 ring-slate-200">
                <div className="flex items-center gap-3">
                  <span className="relative grid size-14 place-items-center rounded-2xl bg-marque text-ambre shadow-lg shadow-marque/20" aria-hidden>
                    <Icone size={22} strokeWidth={1.75} />
                    <span className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-ambre text-xs font-bold text-marque ring-2 ring-white">
                      {i + 1}
                    </span>
                  </span>
                </div>
                <h3 className="mt-4 font-semibold text-slate-950">{titre}</h3>
                <p className="mt-1 text-sm text-slate-600">{texte}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ---- Principes ----------------------------------------------- */}
        <section id="principes" className="flex scroll-mt-24 flex-col gap-6">
          <TitreSection surtitre="Nos principes" titre="Ce qui guide chaque décision" />
          <div className="grid overflow-hidden rounded-2xl bg-slate-200 ring-1 ring-slate-200 sm:grid-cols-2 [&>*]:bg-white" style={{ gap: "1px" }}>
            {PRINCIPES.map(({ Icone, titre, texte }) => (
              <article key={titre} className="flex flex-col gap-3 p-6">
                <span className="grid size-10 place-items-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200/70" aria-hidden>
                  <Icone size={18} strokeWidth={1.75} />
                </span>
                <div>
                  <h3 className="font-semibold text-slate-950">{titre}</h3>
                  <p className="mt-1 text-sm text-slate-600">{texte}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ---- Pour qui ------------------------------------------------ */}
        <section id="pour-qui" className="flex scroll-mt-24 flex-col gap-6">
          <TitreSection
            surtitre="Pour qui"
            titre="Une entreprise, cinq écrans"
            texte="Pour les entreprises qui exploitent une ou plusieurs stations-service. Chacun ne voit que ce qui le concerne."
          />
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {PUBLIC.map(({ Icone, role, ecran }) => (
              <li key={role} className="flex items-center gap-3 rounded-xl bg-white p-4 ring-1 ring-slate-200">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-marque/5 text-marque" aria-hidden>
                  <Icone size={18} strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-950">{role}</p>
                  <p className="text-[13px] text-slate-500">{ecran}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="relative isolate overflow-hidden rounded-3xl bg-marque p-7 text-white md:p-10">
            <div
              className="absolute inset-0 -z-10"
              style={{ background: "radial-gradient(60% 120% at 100% 0%, rgba(245,158,11,.30), transparent 60%)" }}
              aria-hidden
            />
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="text-xl font-bold tracking-tight md:text-2xl">Voyez vos écarts dès ce soir</h3>
                <p className="mt-1 text-white/75">14 jours d’essai après la vérification de votre RCCM.</p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Link
                  href="/?acces=inscription"
                  scroll={false}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-ambre px-6 font-semibold whitespace-nowrap text-marque"
                >
                  Inscrire mon entreprise <ArrowRight size={16} strokeWidth={2} aria-hidden />
                </Link>
                <Link
                  href="/contact"
                  className="flex min-h-12 items-center justify-center rounded-xl px-6 font-semibold whitespace-nowrap ring-1 ring-white/30 hover:bg-white/10"
                >
                  Nous contacter
                </Link>
              </div>
            </div>
          </div>
        </section>
      </CorpsPage>

      <PiedDePage />
    </div>
  );
}
