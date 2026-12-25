import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Check,
  CircleHelp,
  CreditCard,
  FileCheck2,
  Hourglass,
  PhoneCall,
  Smartphone,
  Tags,
  type LucideIcon,
} from "lucide-react";
import {
  AppelFinal,
  BandeauPage,
  BarreLaterale,
  CorpsPage,
  EnTeteSite,
  PiedDePage,
  TitreSection,
  type EntreeSommaire,
} from "@/components/site/cadre";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Offres",
  description: "Les offres Ecarto, par station et par mois.",
};

const SOMMAIRE: EntreeSommaire[] = [
  { href: "#offres", libelle: "Offres", Icone: Tags },
  { href: "#essai", libelle: "Essai et activation", Icone: Hourglass },
  { href: "#paiement", libelle: "Paiement", Icone: CreditCard },
  { href: "#questions", libelle: "Questions", Icone: CircleHelp },
];

const ACTIVATION: { Icone: LucideIcon; titre: string; texte: string }[] = [
  { Icone: Building2, titre: "Demande en ligne", texte: "Vous inscrivez votre entreprise avec son RCCM." },
  { Icone: PhoneCall, titre: "Vérification", texte: "Notre équipe vérifie et vous appelle ou vous écrit sur WhatsApp." },
  { Icone: Hourglass, titre: "14 jours d’essai", texte: "Le compte est activé : vous ajoutez vos stations et votre équipe." },
  { Icone: FileCheck2, titre: "Abonnement", texte: "Vous continuez en réglant l’abonnement de vos stations." },
];

const MOYENS = ["M-Pesa", "Orange Money", "Airtel Money", "Virement bancaire"];

const QUESTIONS = [
  { q: "Le prix dépend-il du nombre d’utilisateurs ?", r: "Non : vous payez par station. Les comptes des pompistes et du bureau sont compris." },
  { q: "Faut-il acheter du matériel ?", r: "Non. Un téléphone suffit pour chaque pompiste et chaque chef de site." },
  { q: "Les prix sont-ils définitifs ?", r: "Ce sont des prix indicatifs, en dollars. Nous les confirmons avec vous avant l’abonnement." },
];

function Illustration() {
  const station = siteConfig.plans.find((p) => p.id === "station");
  return (
    <div className="mx-auto w-full max-w-sm" aria-hidden>
      <div className="rounded-2xl bg-white p-5 text-slate-900 shadow-2xl shadow-black/30">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Votre abonnement · exemple</p>
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200 ring-inset">
            Essai 14 jours
          </span>
        </div>
        <div className="mt-4 flex flex-col divide-y divide-slate-100 text-sm">
          {[
            ["Offre", station?.nom ?? "Station"],
            ["Stations", "3"],
            ["Prix par station", `${station?.prixUsd ?? 40} $ / mois`],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between py-2">
              <span className="text-slate-500">{k}</span>
              <span className="font-medium tabular-nums">{v}</span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-baseline justify-between rounded-xl bg-slate-50 p-3">
          <span className="text-sm text-slate-600">Total mensuel</span>
          <span className="text-2xl font-bold tracking-tight text-marque tabular-nums">{3 * (station?.prixUsd ?? 40)} $</span>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {MOYENS.map((m) => (
          <span key={m} className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/85 ring-1 ring-white/15">
            {m}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function Offres() {
  return (
    <div className="flex flex-1 flex-col">
      <EnTeteSite actif="offres" />
      <BandeauPage
        surtitre="Offres"
        titre="Un prix par station,"
        accent="sans matériel."
        texte="Vous payez par station et par mois. Les comptes des pompistes et du bureau sont compris, et vous commencez par 14 jours d’essai."
        illustration={<Illustration />}
      />
      <CorpsPage barre={<BarreLaterale sommaire={SOMMAIRE} />}>
        {/* ---- Offres -------------------------------------------------- */}
        <section id="offres" className="flex scroll-mt-24 flex-col gap-6">
          <TitreSection surtitre="Offres" titre="Choisissez selon la taille de votre réseau" texte="Prix indicatifs, en dollars, à confirmer avec nous." />
          <div className="grid gap-4 md:grid-cols-2">
            {siteConfig.plans.map((p) => (
              <article
                key={p.id}
                className={`relative flex flex-col rounded-3xl p-7 ${
                  p.disponible ? "bg-white shadow-xl shadow-marque/10 ring-2 ring-marque" : "bg-white/70 ring-1 ring-slate-200"
                }`}
              >
                {p.disponible ? (
                  <span className="absolute -top-3 left-7 rounded-full bg-ambre px-3 py-1 text-[11px] font-bold tracking-wide text-marque uppercase shadow-sm">
                    Disponible
                  </span>
                ) : (
                  <span className="absolute -top-3 left-7 rounded-full bg-slate-200 px-3 py-1 text-[11px] font-bold tracking-wide text-slate-600 uppercase">
                    Bientôt
                  </span>
                )}
                <h3 className="text-lg font-semibold text-slate-950">{p.nom}</h3>
                <p className="mt-1 text-sm text-slate-600">{p.description}</p>
                <p className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-5xl font-bold tracking-tight text-marque tabular-nums">{p.prixUsd} $</span>
                  <span className="text-sm text-slate-500">{p.unite}</span>
                </p>
                <ul className="mt-6 flex flex-1 flex-col gap-2.5 border-t border-slate-100 pt-5 text-sm">
                  {p.inclus.map((i) => (
                    <li key={i} className="flex gap-2.5 text-slate-700">
                      <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" aria-hidden>
                        <Check size={10} strokeWidth={3} />
                      </span>
                      {i}
                    </li>
                  ))}
                </ul>
                {p.disponible ? (
                  <Link
                    href="/?acces=inscription"
                    scroll={false}
                    className="mt-7 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-marque px-6 font-semibold text-white hover:bg-marque-clair"
                  >
                    Commencer l’essai <ArrowRight size={16} strokeWidth={2} aria-hidden />
                  </Link>
                ) : (
                  <Link
                    href="/contact"
                    className="mt-7 flex min-h-12 items-center justify-center rounded-xl px-6 font-semibold text-marque ring-1 ring-slate-300 hover:bg-white"
                  >
                    Être prévenu
                  </Link>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* ---- Activation ---------------------------------------------- */}
        <section id="essai" className="flex scroll-mt-24 flex-col gap-6">
          <TitreSection surtitre="Essai et activation" titre="De la demande à l’abonnement" />
          <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {ACTIVATION.map(({ Icone, titre, texte }, i) => (
              <li key={titre} className="relative rounded-2xl bg-white p-5 ring-1 ring-slate-200">
                <div className="flex items-center justify-between">
                  <span className="grid size-10 place-items-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200/70" aria-hidden>
                    <Icone size={18} strokeWidth={1.75} />
                  </span>
                  <span className="text-3xl font-bold text-slate-100 tabular-nums" aria-hidden>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-3 font-semibold text-slate-950">{titre}</h3>
                <p className="mt-1 text-sm text-slate-600">{texte}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ---- Paiement ------------------------------------------------ */}
        <section id="paiement" className="flex scroll-mt-24 flex-col gap-6">
          <TitreSection surtitre="Paiement" titre="Payez comme vous en avez l’habitude" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {MOYENS.map((m) => (
              <div key={m} className="flex flex-col items-center gap-2 rounded-2xl bg-white p-5 text-center ring-1 ring-slate-200">
                <span className="grid size-10 place-items-center rounded-xl bg-marque/5 text-marque" aria-hidden>
                  {m === "Virement bancaire" ? <Building2 size={18} strokeWidth={1.75} /> : <Smartphone size={18} strokeWidth={1.75} />}
                </span>
                <p className="text-sm font-semibold text-slate-950">{m}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ---- Questions ----------------------------------------------- */}
        <section id="questions" className="flex scroll-mt-24 flex-col gap-6">
          <TitreSection surtitre="Questions" titre="Bon à savoir" />
          <div className="divide-y divide-slate-200 rounded-2xl bg-white ring-1 ring-slate-200">
            {QUESTIONS.map(({ q, r }) => (
              <details key={q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-slate-950">
                  {q}
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 transition-transform group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </summary>
                <p className="mt-2 text-sm text-slate-600">{r}</p>
              </details>
            ))}
          </div>
          <AppelFinal />
        </section>
      </CorpsPage>
      <PiedDePage />
    </div>
  );
}
