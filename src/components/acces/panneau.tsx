import Link from "next/link";
import { FormulaireConnexion } from "@/app/(auth)/connexion/formulaire";
import { FormulairePompiste } from "@/app/(auth)/connexion/pompiste";
import { FormulaireDemande } from "@/components/acces/formulaire-demande";
import { Logo } from "@/components/logo";

export type Acces = "connexion" | "inscription";

// Panneau d'accès ouvert par-dessus l'accueil (?acces=connexion|inscription).
// Clair, une seule colonne, en-tête lumineux (place prévue pour une photo
// de station : public/images/station.jpg, à fournir). Fermer = revenir
// à l'accueil. Les boutons pour passer de la connexion à l'inscription sont
// en bas, après le formulaire.
export function PanneauAcces({
  acces,
  mode,
  entreprise,
  jeton,
}: {
  acces: Acces;
  mode: "pompiste" | "email";
  entreprise: string;
  jeton: string;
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
      <Link href="/" aria-label="Fermer" className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" scroll={false} />
      <div
        className={`relative flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-3xl ${
          inscription ? "sm:max-w-xl" : "sm:max-w-md"
        }`}
      >
        <Link
          href="/"
          scroll={false}
          className="absolute top-3 right-3 z-10 flex size-11 items-center justify-center rounded-full bg-white/95 text-2xl leading-none text-slate-600 shadow-md hover:bg-white"
          aria-label="Fermer"
        >
          ×
        </Link>

        <div className="overflow-y-auto overscroll-contain">
          {/* En-tête clair */}
          <div className="relative h-24 bg-gradient-to-br from-amber-100 via-amber-50 to-white sm:h-28">
            <div
              className="absolute inset-0 opacity-60"
              style={{ backgroundImage: "radial-gradient(circle at 85% 20%, rgba(245,158,11,.35), transparent 45%)" }}
              aria-hidden
            />
            <span className="absolute top-4 left-5 rounded-xl bg-white px-2 py-1 shadow-sm ring-1 ring-amber-100 sm:left-8">
              <Logo />
            </span>
          </div>

          <div className="px-5 pt-5 pb-8 sm:px-8">
            {inscription ? (
              <div className="flex flex-col gap-5">
                <div>
                  <h2 id="titre-acces" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    Inscrire mon entreprise
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Trois étapes. L’équipe Ecarto vérifie le RCCM, puis active le compte de votre entreprise.
                  </p>
                </div>
                <FormulaireDemande lienConnexion={lienConnexion("email")} jeton={jeton} />
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                <div>
                  <h2 id="titre-acces" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    Connexion
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">Choisissez votre type de compte.</p>
                </div>
                <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1" role="tablist">
                  {(
                    [
                      ["pompiste", "Pompiste", "Matricule et code"],
                      ["email", "Bureau", "Entreprise, chef, comptable"],
                    ] as const
                  ).map(([m, titre, detail]) => (
                    <Link
                      key={m}
                      href={lienConnexion(m)}
                      scroll={false}
                      role="tab"
                      aria-selected={mode === m}
                      className={`rounded-xl px-3 py-2.5 text-left ${
                        mode === m ? "bg-white shadow-sm ring-1 ring-ambre" : "text-slate-600 hover:bg-white/60"
                      }`}
                    >
                      <span className="block text-sm font-semibold text-slate-900">{titre}</span>
                      <span className="block text-xs text-slate-500">{detail}</span>
                    </Link>
                  ))}
                </div>
                {mode === "pompiste" ? <FormulairePompiste entreprise={entreprise} /> : <FormulaireConnexion suite="" />}

                {/* En bas : passer à l'inscription */}
                <div className="flex flex-col gap-2 border-t border-slate-100 pt-4">
                  <p className="text-center text-sm text-slate-600">Votre entreprise n’utilise pas encore Ecarto ?</p>
                  <Link
                    href="/?acces=inscription"
                    scroll={false}
                    className="flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 font-semibold text-slate-800 hover:border-ambre hover:bg-amber-50"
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
  );
}
