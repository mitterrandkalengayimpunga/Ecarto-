import Link from "next/link";
import { FormulaireConnexion } from "@/app/(auth)/connexion/formulaire";
import { FormulairePompiste } from "@/app/(auth)/connexion/pompiste";
import { FormulaireDemande } from "@/components/acces/formulaire-demande";
import { IllustrationStation } from "@/components/illustration-station";
import { Logo } from "@/components/logo";

export type Acces = "connexion" | "inscription";

const POINTS = ["Index, cuve et caisse comparés à chaque poste", "Rapport du soir à 21 h", "Un téléphone suffit"];

// Panneau d'accès ouvert par-dessus l'accueil (?acces=connexion|inscription).
// Fonctionne sans JavaScript : ce sont de simples liens, utile sur un
// téléphone lent. Fermer = revenir à l'accueil. Les boutons pour passer de
// la connexion à l'inscription sont en bas, après le formulaire.
export function PanneauAcces({
  acces,
  mode,
  entreprise,
}: {
  acces: Acces;
  mode: "pompiste" | "email";
  entreprise: string;
}) {
  const lienConnexion = (m: string) =>
    `/?acces=connexion&mode=${m}${entreprise ? `&entreprise=${entreprise}` : ""}`;
  const inscription = acces === "inscription";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titre-acces"
    >
      <Link href="/" aria-label="Fermer" className="absolute inset-0 bg-marque/75 backdrop-blur-[2px]" scroll={false} />
      <div
        className={`relative flex max-h-[94dvh] w-full overflow-hidden rounded-t-3xl bg-fond shadow-2xl sm:rounded-3xl ${
          inscription ? "sm:max-w-2xl md:max-w-6xl" : "sm:max-w-md md:max-w-4xl"
        }`}
      >
        {/* Visuel de la station (ordinateur et tablette) */}
        <aside className="hidden w-[40%] shrink-0 flex-col bg-marque text-white md:flex">
          <div className="flex flex-col gap-4 p-8 pb-4">
            <span className="w-fit rounded-xl bg-white px-2 py-1">
              <Logo />
            </span>
            <p className="text-3xl leading-tight font-bold tracking-tight">
              Chaque litre, chaque franc, <span className="text-ambre">chaque soir.</span>
            </p>
            <ul className="flex flex-col gap-2 text-sm text-white/85">
              {POINTS.map((p) => (
                <li key={p} className="flex items-center gap-2">
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-ambre text-xs font-bold text-marque">
                    ✓
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
          {/* La station occupe tout le bas de la colonne */}
          <div className="relative min-h-56 flex-1 overflow-hidden">
            <IllustrationStation className="absolute inset-0 size-full" />
            <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-marque to-transparent" aria-hidden />
          </div>
        </aside>

        <div className="relative flex min-w-0 flex-1 flex-col">
          <Link
            href="/"
            scroll={false}
            className="absolute top-3 right-3 z-10 flex size-11 items-center justify-center rounded-full bg-white/90 text-2xl leading-none text-slate-600 shadow-sm hover:bg-white"
            aria-label="Fermer"
          >
            ×
          </Link>

          <div className="overflow-y-auto overscroll-contain">
            {/* Visuel de la station (téléphone) */}
            <div className="relative h-44 overflow-hidden bg-marque md:hidden">
              <IllustrationStation cadrage="bandeau" className="absolute inset-0 size-full" />
              <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-fond to-transparent" aria-hidden />
              <span className="absolute top-3 left-4 rounded-xl bg-white px-2 py-1 shadow-sm">
                <Logo />
              </span>
            </div>

            <div className="px-5 pt-4 pb-8 md:px-8 md:pt-8">
              {inscription ? (
                <div className="flex flex-col gap-5">
                  <div className="pr-12">
                    <h2 id="titre-acces" className="text-2xl font-bold tracking-tight text-marque md:text-3xl">
                      Inscrire mon entreprise
                    </h2>
                    <p className="text-sm text-slate-600">
                      Remplissez la demande et choisissez le mot de passe du directeur général. L&apos;équipe
                      Ecarto vérifie le RCCM puis active le compte.
                    </p>
                  </div>
                  <FormulaireDemande lienConnexion={lienConnexion("email")} />
                </div>
              ) : (
                <div className="flex flex-col gap-5">
                  <div className="pr-12">
                    <h2 id="titre-acces" className="text-2xl font-bold tracking-tight text-marque md:text-3xl">
                      Connexion
                    </h2>
                    <p className="text-sm text-slate-600">Choisissez votre type de compte.</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2" role="tablist">
                    {(
                      [
                        ["pompiste", "Pompiste", "Matricule et code"],
                        ["email", "Bureau", "Chef, comptable, direction"],
                      ] as const
                    ).map(([m, titre, detail]) => (
                      <Link
                        key={m}
                        href={lienConnexion(m)}
                        scroll={false}
                        role="tab"
                        aria-selected={mode === m}
                        className={`rounded-xl p-3 text-left ring-2 ${
                          mode === m ? "bg-white ring-ambre" : "bg-white/60 ring-transparent"
                        }`}
                      >
                        <span className="block font-semibold">{titre}</span>
                        <span className="block text-xs text-slate-500">{detail}</span>
                      </Link>
                    ))}
                  </div>
                  {mode === "pompiste" ? <FormulairePompiste entreprise={entreprise} /> : <FormulaireConnexion suite="" />}

                  {/* En bas : passer à l'inscription */}
                  <div className="flex flex-col gap-2 border-t border-slate-200 pt-4">
                    <p className="text-center text-sm text-slate-600">
                      Votre entreprise n&apos;utilise pas encore Ecarto ?
                    </p>
                    <Link
                      href="/?acces=inscription"
                      scroll={false}
                      className="flex min-h-12 items-center justify-center rounded-xl border-2 border-marque px-5 font-semibold text-marque hover:bg-marque hover:text-white"
                    >
                      Inscrire mon entreprise
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
