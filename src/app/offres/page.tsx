import type { Metadata } from "next";
import Link from "next/link";
import { CircleHelp, Tags } from "lucide-react";
import { BandeauPage, BarreLaterale, CorpsPage, EnTeteSite, PiedDePage, type EntreeSommaire } from "@/components/site/cadre";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Offres",
  description: "Les offres Ecarto, par station et par mois.",
};

const SOMMAIRE: EntreeSommaire[] = [
  { href: "#offres", libelle: "Offres", Icone: Tags },
  { href: "#essai", libelle: "Essai et activation", Icone: CircleHelp },
];

export default function Offres() {
  return (
    <div className="flex flex-1 flex-col">
      <EnTeteSite actif="offres" />
      <BandeauPage
        surtitre="Offres"
        titre="Un prix par station, sans matériel"
        texte="Vous payez par station et par mois. Les comptes des pompistes et du bureau sont compris."
      />
      <CorpsPage barre={<BarreLaterale sommaire={SOMMAIRE} />}>
        <section id="offres" className="flex scroll-mt-24 flex-col gap-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-marque">Offres</h2>
            <p className="mt-1 text-sm text-slate-500">Prix indicatifs, en dollars, à confirmer avec nous.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {siteConfig.plans.map((p) => (
              <article
                key={p.id}
                className={`flex flex-col gap-3 rounded-2xl p-6 ${p.disponible ? "bg-white ring-2 ring-marque" : "bg-white/60 ring-1 ring-slate-200"}`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">{p.nom}</h3>
                  {!p.disponible && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">bientôt</span>
                  )}
                </div>
                <p>
                  <span className="text-4xl font-bold tracking-tight text-marque">{p.prixUsd} $</span>{" "}
                  <span className="text-sm text-slate-500">{p.unite}</span>
                </p>
                <p className="text-sm text-slate-600">{p.description}</p>
                <ul className="flex flex-col gap-1.5 text-sm">
                  {p.inclus.map((i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-juste" aria-hidden>✓</span>
                      {i}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section id="essai" className="flex scroll-mt-24 flex-col gap-3">
          <h2 className="text-2xl font-bold tracking-tight text-marque">Essai et activation</h2>
          <p className="max-w-3xl text-slate-700">
            Après votre demande en ligne, notre équipe vérifie votre RCCM et vous contacte. Votre compte s’ouvre
            avec 14 jours d’essai ; l’abonnement se règle ensuite par M-Pesa, Orange Money, Airtel Money ou
            virement bancaire.
          </p>
        </section>

        <section className="flex flex-col items-start gap-4 rounded-2xl bg-white p-6 ring-1 ring-slate-200 md:flex-row md:items-center md:justify-between md:p-8">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-marque">Prêt à voir vos écarts chaque soir ?</h2>
            <p className="mt-1 text-slate-600">Déposez votre demande : nous vérifions votre RCCM et activons votre compte.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              href="/contact"
              className="flex min-h-12 items-center justify-center rounded-xl px-5 font-semibold whitespace-nowrap text-marque ring-1 ring-slate-300 hover:bg-slate-50"
            >
              Nous contacter
            </Link>
            <Link
              href="/?acces=inscription"
              scroll={false}
              className="flex min-h-12 items-center justify-center rounded-xl bg-ambre px-6 font-semibold whitespace-nowrap text-marque"
            >
              Inscrire mon entreprise
            </Link>
          </div>
        </section>
      </CorpsPage>
      <PiedDePage />
    </div>
  );
}
