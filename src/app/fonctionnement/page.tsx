import type { Metadata } from "next";
import Link from "next/link";
import { Fuel, LayoutGrid, ListOrdered } from "lucide-react";
import { BandeauPage, BarreLaterale, CorpsPage, EnTeteSite, PiedDePage, type EntreeSommaire } from "@/components/site/cadre";

export const metadata: Metadata = {
  title: "Fonctionnement",
  description: "L’écart à trois, le déroulé d’un poste et l’écran de chaque rôle.",
};

const SOMMAIRE: EntreeSommaire[] = [
  { href: "#ecart", libelle: "L’écart à trois", Icone: Fuel },
  { href: "#fonctionnement", libelle: "Comment ça marche", Icone: ListOrdered },
  { href: "#roles", libelle: "Chacun son écran", Icone: LayoutGrid },
];

const TROIS = [
  {
    titre: "Index des pompes",
    texte: "Chaque pompiste relève ses index au début et à la fin de son service, avec une photo du compteur.",
    icone: "M5 20V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14M3 20h14M8 8h4M15 9l3 3v5a1.5 1.5 0 0 0 3 0V9l-3-3",
  },
  {
    titre: "Jauge des cuves",
    texte: "Le chef de station mesure chaque cuve. Ecarto convertit les centimètres en litres avec le barème.",
    icone: "M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3v10c0 1.7-3.6 3-8 3s-8-1.3-8-3V7Zm0 0c0 1.7 3.6 3 8 3s8-1.3 8-3M12 13v7",
  },
  {
    titre: "Caisse du vendeur",
    texte: "Espèces, mobile money, carte, bons : ce qui est encaissé est comparé aux litres vendus.",
    icone: "M3 7h18v10H3V7Zm0 3h18M7 14h3",
  },
];

const ETAPES = [
  "Le chef ouvre le poste et affecte chaque pompiste à ses pistolets.",
  "Les pompistes saisissent index et caisse ; le chef mesure les cuves.",
  "Ecarto calcule l’écart de caisse et l’écart de cuve, poste par poste.",
  "Le soir, la direction reçoit le rapport par e-mail. Tout se suit en direct.",
];

const ROLES = [
  { role: "Pompiste", ecran: "Mon service", texte: "Ses litres, sa caisse, son écart du jour et de la semaine." },
  { role: "Chef de station", ecran: "Ma station", texte: "Ses postes, ses pompistes, ses cuves." },
  {
    role: "Comptable et agents",
    ecran: "Tableau général",
    texte: "Le comptable général voit tout ; chaque agent, seulement ses stations.",
  },
  { role: "Direction", ecran: "Tableau général", texte: "Toutes les stations, en direct, et le rapport du soir." },
];

function Icone({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

// Exemple illustratif (chiffres fictifs) du rapport du soir.

export default function Fonctionnement() {
  return (
    <div className="flex flex-1 flex-col">
      <EnTeteSite actif="fonctionnement" />
      <BandeauPage
        surtitre="Fonctionnement"
        titre="Trois chiffres qui doivent tomber juste"
        texte="Index des pompes, jauge des cuves, caisse du vendeur : voici comment Ecarto les rapproche à chaque poste."
      />
      <CorpsPage barre={<BarreLaterale sommaire={SOMMAIRE} />}>
        <section id="ecart" className="flex scroll-mt-24 flex-col gap-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-marque">L’écart à trois</h2>
            <p className="mt-1 text-slate-600">
              Trois chiffres qui doivent tomber juste à chaque poste. Quand ils ne tombent pas juste,
              Ecarto dit où, quand et chez qui.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {TROIS.map((t) => (
              <article key={t.titre} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
                <span className="inline-flex size-11 items-center justify-center rounded-xl bg-marque/5 text-marque">
                  <Icone d={t.icone} />
                </span>
                <h3 className="mt-3 font-semibold">{t.titre}</h3>
                <p className="mt-1 text-sm text-slate-600">{t.texte}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="fonctionnement" className="flex scroll-mt-24 flex-col gap-6">
          <h2 className="text-2xl font-bold tracking-tight text-marque">Comment ça marche</h2>
          <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {ETAPES.map((e, i) => (
              <li key={e} className="flex gap-3 rounded-2xl bg-white p-5 ring-1 ring-slate-200 xl:flex-col">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ambre font-bold text-marque">
                  {i + 1}
                </span>
                <p className="text-sm text-slate-700">{e}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="roles" className="flex scroll-mt-24 flex-col gap-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-marque">Chacun son écran</h2>
            <p className="mt-1 text-slate-600">
              Chacun ne voit que ce qui le concerne. La règle est dans la base de données, pas
              seulement dans l’écran.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {ROLES.map((r) => (
              <article key={r.role} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{r.ecran}</p>
                <h3 className="mt-1 text-lg font-semibold">{r.role}</h3>
                <p className="mt-1 text-sm text-slate-600">{r.texte}</p>
              </article>
            ))}
          </div>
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
