import Link from "next/link";
import { siteConfig } from "@/config/site";
import { EnTeteSite, PiedDePage } from "@/components/site/cadre";
import { PanneauAcces, type Acces } from "@/components/acces/panneau";
import { jetonFormulaire } from "@/lib/anti-robot";

// Page d'accueil publique : ce que fait Ecarto, pour qui, et l'accès.
// Téléphone d'abord : une colonne, gros boutons, rien à télécharger.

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
    const q = await searchParams;
  const acces: Acces | null = q.acces === "connexion" || q.acces === "inscription" ? q.acces : null;
  const mode = q.mode === "email" ? "email" : "pompiste";
  const entreprise =
    typeof q.entreprise === "string" && /^[0-9A-Fa-f]{6}$/.test(q.entreprise) ? q.entreprise.toUpperCase() : "";

  const jeton = acces === "inscription" ? jetonFormulaire() : "";

  return (
    <div className="flex flex-1 flex-col">
      {acces && <PanneauAcces acces={acces} mode={mode} entreprise={entreprise} jeton={jeton} />}

      {/* ---- En-tête ------------------------------------------------- */}
      <EnTeteSite actif="accueil" actions={false} />

      {/* ---- Partie principale : la bannière ------------------------- */}
      <section className="relative isolate flex flex-1 flex-col justify-center overflow-hidden bg-marque text-white">
        <div
          className="absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(60% 80% at 85% 10%, rgba(245,158,11,.28), transparent 60%), radial-gradient(50% 60% at 0% 100%, rgba(37,125,224,.35), transparent 70%)",
          }}
          aria-hidden
        />
        <DecorStation />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-10 px-4 pt-10 pb-10 sm:px-6 md:pt-14 md:pb-14">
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

      {/* ---- Pied de page -------------------------------------------- */}
      <PiedDePage />
    </div>
  );
}
