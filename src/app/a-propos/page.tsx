import type { Metadata } from "next";
import Link from "next/link";
import { Compass, Eye, Gauge, HeartHandshake, Lock, ScrollText, Smartphone, Target, Users } from "lucide-react";
import { BandeauPage, BarreLaterale, CorpsPage, EnTeteSite, PiedDePage, type EntreeSommaire } from "@/components/site/cadre";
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

const APPROCHE = [
  { Icone: Smartphone, titre: "Un téléphone suffit", texte: "Rien à installer à la station : chaque pompiste saisit ses index et sa caisse sur son téléphone, même sur un Android d’entrée de gamme." },
  { Icone: Gauge, titre: "L’écart calculé, pas estimé", texte: "Index des pompes, jauge des cuves, caisse du vendeur : Ecarto compare les trois à chaque poste et montre l’écart en litres et en francs." },
  { Icone: ScrollText, titre: "Le rapport du soir", texte: "Chaque soir, la direction reçoit le bilan de la journée : ventes, encaissements et écarts, station par station." },
];

const PRINCIPES = [
  { Icone: Lock, titre: "Confidentialité", texte: "Les chiffres d’une entreprise ne sont visibles que par ses membres, selon leur rôle. L’équipe Ecarto ne voit aucune donnée de vente." },
  { Icone: ScrollText, titre: "Traçabilité", texte: "Un poste clôturé ne se modifie plus, et chaque action est inscrite dans un journal qui ne s’efface pas." },
  { Icone: Smartphone, titre: "Pensé pour le terrain", texte: "Réseau faible, téléphones modestes, journées chargées : chaque écran va droit à l’essentiel." },
  { Icone: Eye, titre: "Clarté", texte: "Un écart se lit en un coup d’œil : vert quand tout tombe juste, rouge quand il faut une explication." },
];

export default function APropos() {
  return (
    <div className="flex flex-1 flex-col">
      <EnTeteSite actif="a-propos" />
      <BandeauPage
        surtitre="À propos"
        titre="Rendre visible chaque litre et chaque franc"
        texte={`${siteConfig.nom} aide les exploitants de stations-service de ${siteConfig.pays} à savoir, chaque soir, si les pompes, les cuves et la caisse disent la même chose.`}
      />

      <CorpsPage barre={<BarreLaterale sommaire={SOMMAIRE} />}>
        <section id="mission" className="flex scroll-mt-24 flex-col gap-4">
          <h2 className="text-2xl font-bold tracking-tight text-marque">Notre mission</h2>
          <p className="max-w-3xl text-lg text-slate-700">
            Donner à chaque direction une vision juste et quotidienne de ses stations, pour qu’un écart se
            découvre le soir même, et non à l’inventaire de fin de mois.
          </p>
        </section>

        <section id="probleme" className="flex scroll-mt-24 flex-col gap-4">
          <h2 className="text-2xl font-bold tracking-tight text-marque">Le problème</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <p className="text-slate-700">
              Dans une station, trois sources doivent concorder : ce que les pompes ont débité, ce que les cuves
              ont perdu et ce que la caisse a reçu. Quand elles sont tenues sur papier, la comparaison prend du
              temps, et l’écart apparaît souvent trop tard pour savoir où, quand et chez qui il est né.
            </p>
            <p className="text-slate-700">
              Plus une entreprise a de stations, plus ce contrôle devient difficile à suivre depuis le bureau.
              {` ${siteConfig.nom}`} fait ce rapprochement automatiquement, à chaque poste, et le met sous les yeux de ceux
              qui doivent agir.
            </p>
          </div>
        </section>

        <section id="approche" className="flex scroll-mt-24 flex-col gap-6">
          <h2 className="text-2xl font-bold tracking-tight text-marque">Notre approche</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {APPROCHE.map(({ Icone, titre, texte }) => (
              <article key={titre} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
                <span className="inline-flex size-11 items-center justify-center rounded-xl bg-marque/5 text-marque" aria-hidden>
                  <Icone size={20} strokeWidth={1.75} />
                </span>
                <h3 className="mt-3 font-semibold">{titre}</h3>
                <p className="mt-1 text-sm text-slate-600">{texte}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="principes" className="flex scroll-mt-24 flex-col gap-6">
          <h2 className="text-2xl font-bold tracking-tight text-marque">Nos principes</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {PRINCIPES.map(({ Icone, titre, texte }) => (
              <article key={titre} className="flex gap-4 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700" aria-hidden>
                  <Icone size={18} strokeWidth={1.75} />
                </span>
                <div>
                  <h3 className="font-semibold">{titre}</h3>
                  <p className="mt-1 text-sm text-slate-600">{texte}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="pour-qui" className="flex scroll-mt-24 flex-col gap-4">
          <h2 className="text-2xl font-bold tracking-tight text-marque">Pour qui</h2>
          <p className="max-w-3xl text-slate-700">
            Pour les entreprises qui exploitent une ou plusieurs stations-service : la direction générale et
            financière, le comptable et ses agents, les chefs de site et les pompistes. Chacun a son écran et ne
            voit que ce qui le concerne.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              href="/?acces=inscription"
              scroll={false}
              className="flex min-h-12 items-center justify-center rounded-xl bg-marque px-6 font-semibold text-white hover:bg-marque-clair"
            >
              Inscrire mon entreprise
            </Link>
            <Link
              href="/contact"
              className="flex min-h-12 items-center justify-center rounded-xl px-6 font-semibold text-marque ring-1 ring-slate-300 hover:bg-white"
            >
              Nous contacter
            </Link>
          </div>
        </section>
      </CorpsPage>

      <PiedDePage />
    </div>
  );
}
