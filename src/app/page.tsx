import Link from "next/link";
import { siteConfig } from "@/config/site";
import { Logo } from "@/components/logo";
import { PanneauAcces, type Acces } from "@/components/acces/panneau";
import { jetonFormulaire } from "@/lib/anti-robot";

// Page d'accueil publique : ce que fait Ecarto, pour qui, et l'accès.
// Téléphone d'abord : une colonne, gros boutons, rien à télécharger.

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
function ApercuRapport() {
  const lignes = [
    { libelle: "Litres vendus (index)", valeur: "8 420 L", etat: null },
    { libelle: "Écart de cuve", valeur: "− 35 L", etat: "alerte" },
    { libelle: "Écart de caisse", valeur: "− 42 000 F", etat: "alerte" },
    { libelle: "Pompistes justes", valeur: "5 sur 6", etat: "bon" },
  ] as const;
  return (
    <div className="rounded-2xl bg-white p-4 text-slate-900 shadow-xl ring-1 ring-black/5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Rapport du soir · Station Gombe</p>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">exemple</span>
      </div>
      <ul className="mt-3 divide-y divide-slate-100 text-sm">
        {lignes.map((l) => (
          <li key={l.libelle} className="flex items-center justify-between py-2">
            <span className="text-slate-600">{l.libelle}</span>
            <span className="flex items-center gap-1.5 font-semibold tabular-nums">
              {l.etat === "alerte" && <span className="text-ecart" aria-label="alerte">▲</span>}
              {l.etat === "bon" && <span className="text-juste" aria-label="juste">✓</span>}
              {l.valeur}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Silhouette décorative d'une station (auvent et pompes), en fond de bannière.
function DecorStation() {
  return (
    <svg viewBox="0 0 600 260" className="absolute right-0 bottom-0 w-[620px] max-w-none opacity-[0.12] md:opacity-20" aria-hidden>
      <g fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinejoin="round">
        <path d="M40 70h520l-30-38H70Z" />
        <path d="M120 70v190M480 70v190" />
        <rect x="190" y="130" width="70" height="130" rx="8" />
        <rect x="205" y="148" width="40" height="28" rx="4" />
        <path d="M260 170h22v50a10 10 0 0 0 20 0v-70l-14-14" />
        <rect x="340" y="130" width="70" height="130" rx="8" />
        <rect x="355" y="148" width="40" height="28" rx="4" />
        <path d="M410 170h22v50a10 10 0 0 0 20 0v-70l-14-14" />
      </g>
    </svg>
  );
}

const CHIFFRES = [
  { valeur: "3", texte: "contrôles à chaque poste : index, cuve, caisse" },
  { valeur: "21 h", texte: "le rapport du soir arrive chez le directeur" },
  { valeur: "0", texte: "matériel à installer : un téléphone suffit" },
  { valeur: "5", texte: "rôles, chacun son écran et ses droits" },
];

export default async function Accueil({ searchParams }: PageProps<"/">) {
  const plans = siteConfig.plans;
  const q = await searchParams;
  const acces: Acces | null = q.acces === "connexion" || q.acces === "inscription" ? q.acces : null;
  const mode = q.mode === "email" ? "email" : "pompiste";
  const entreprise =
    typeof q.entreprise === "string" && /^[0-9A-Fa-f]{6}$/.test(q.entreprise) ? q.entreprise.toUpperCase() : "";

  const jeton = acces === "inscription" ? jetonFormulaire() : "";

  return (
    <div className="flex flex-1 flex-col">
      {acces && <PanneauAcces acces={acces} mode={mode} entreprise={entreprise} jeton={jeton} />}

      {/* ---- Bannière ------------------------------------------------ */}
      <section className="relative isolate overflow-hidden bg-marque text-white">
        <div
          className="absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(60% 80% at 85% 10%, rgba(245,158,11,.28), transparent 60%), radial-gradient(50% 60% at 0% 100%, rgba(37,125,224,.35), transparent 70%)",
          }}
          aria-hidden
        />
        <DecorStation />
        <div className="relative mx-auto flex max-w-5xl flex-col gap-10 px-5 pt-5 pb-10 md:pb-14">
          <header className="flex items-center justify-between gap-3">
            <span className="rounded-xl bg-white px-2 py-1">
              <Logo />
            </span>
            <nav className="flex items-center gap-2">
              <Link
                href="/?acces=inscription"
                scroll={false}
                className="hidden min-h-11 items-center rounded-lg px-4 text-sm font-medium text-white/90 hover:bg-white/10 sm:inline-flex"
              >
                Inscrire mon entreprise
              </Link>
              <Link
                href="/?acces=connexion"
                scroll={false}
                className="inline-flex min-h-11 items-center rounded-lg bg-white px-4 text-sm font-semibold text-marque"
              >
                Se connecter
              </Link>
            </nav>
          </header>

          <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
            <div className="flex flex-col gap-5">
              <p className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-ambre uppercase ring-1 ring-white/15">
                <span className="size-1.5 rounded-full bg-ambre" aria-hidden />
                Stations-service · République démocratique du Congo
              </p>
              <h1 className="text-4xl leading-[1.1] font-bold tracking-tight md:text-6xl">
                Chaque litre, chaque franc, <span className="text-ambre">chaque soir.</span>
              </h1>
              <p className="max-w-xl text-lg text-white/80">{siteConfig.description}</p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/?acces=connexion"
                  scroll={false}
                  className="flex min-h-12 items-center justify-center rounded-xl bg-ambre px-6 font-semibold text-marque shadow-lg shadow-black/20"
                >
                  Se connecter
                </Link>
                <Link
                  href="/?acces=inscription"
                  scroll={false}
                  className="flex min-h-12 items-center justify-center rounded-xl bg-white/10 px-6 font-semibold ring-1 ring-white/30 hover:bg-white/15"
                >
                  Inscrire mon entreprise
                </Link>
              </div>
            </div>
            <ApercuRapport />
          </div>

          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/10 ring-1 ring-white/10 md:grid-cols-4">
            {CHIFFRES.map((c) => (
              <div key={c.texte} className="bg-marque/60 p-4 backdrop-blur-sm">
                <dt className="text-3xl font-bold tracking-tight text-ambre">{c.valeur}</dt>
                <dd className="mt-1 text-sm text-white/75">{c.texte}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-16 px-5 py-14">
        {/* ---- L'écart à trois ---------------------------------------- */}
        <section className="flex flex-col gap-6">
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

        {/* ---- Comment ça marche -------------------------------------- */}
        <section className="flex flex-col gap-6">
          <h2 className="text-2xl font-bold tracking-tight text-marque">Comment ça marche</h2>
          <ol className="grid gap-4 md:grid-cols-4">
            {ETAPES.map((e, i) => (
              <li key={e} className="flex gap-3 rounded-2xl bg-white p-5 ring-1 ring-slate-200 md:flex-col">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ambre font-bold text-marque">
                  {i + 1}
                </span>
                <p className="text-sm text-slate-700">{e}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ---- Chacun son écran --------------------------------------- */}
        <section className="flex flex-col gap-6">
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

        {/* ---- Offres ------------------------------------------------- */}
        <section className="flex flex-col gap-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-marque">Offres</h2>
            <p className="mt-1 text-sm text-slate-500">Prix indicatifs, en dollars, à confirmer avec nous.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {plans.map((p) => (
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
      </main>

      <section className="bg-marque">
        <div className="mx-auto flex max-w-5xl flex-col items-start gap-4 px-5 py-10 text-white md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Prêt à voir vos écarts chaque soir ?</h2>
            <p className="text-white/75">Déposez votre demande : nous vérifions votre RCCM et activons votre compte.</p>
          </div>
          <Link
            href="/?acces=inscription"
            scroll={false}
            className="flex min-h-12 items-center rounded-xl bg-ambre px-6 font-semibold text-marque"
          >
            Inscrire mon entreprise
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-5 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <Logo />
          <p>Fait pour les stations-service de {siteConfig.pays}.</p>
        </div>
      </footer>
    </div>
  );
}
