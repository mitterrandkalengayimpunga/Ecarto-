import Link from "next/link";
import { FormulaireConnexion } from "@/app/(auth)/connexion/formulaire";
import { FormulairePompiste } from "@/app/(auth)/connexion/pompiste";
import { FormulaireDemande } from "@/components/acces/formulaire-demande";
import { Logo } from "@/components/logo";

export type Acces = "connexion" | "inscription";

// Panneau d'accès ouvert par-dessus l'accueil (?acces=connexion|inscription).
// Fonctionne sans JavaScript : ce sont de simples liens, utile sur un
// téléphone lent. Fermer = revenir à l'accueil.
export function PanneauAcces({
  acces,
  mode,
  entreprise,
}: {
  acces: Acces;
  mode: "pompiste" | "email";
  entreprise: string;
}) {
  const onglet = (actif: boolean) =>
    `flex min-h-11 flex-1 items-center justify-center rounded-lg px-3 text-sm font-semibold ${
      actif ? "bg-white text-marque shadow-sm" : "text-slate-600"
    }`;
  const lienConnexion = (m: string) =>
    `/?acces=connexion&mode=${m}${entreprise ? `&entreprise=${entreprise}` : ""}`;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="titre-acces">
      <Link href="/" aria-label="Fermer" className="absolute inset-0 bg-marque/70 backdrop-blur-[2px]" scroll={false} />
      <div
        className={`relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-fond shadow-2xl sm:rounded-3xl ${
          acces === "inscription" ? "sm:max-w-2xl" : "sm:max-w-md"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3">
          <Logo />
          <Link
            href="/"
            scroll={false}
            className="flex size-11 items-center justify-center rounded-full text-2xl leading-none text-slate-500 hover:bg-slate-100"
            aria-label="Fermer"
          >
            ×
          </Link>
        </div>

        <div className="overflow-y-auto overscroll-contain px-5 pt-5 pb-8">
          <nav className="mb-5 flex gap-1 rounded-xl bg-slate-200/70 p-1" aria-label="Accès">
            <Link href={lienConnexion(mode)} scroll={false} className={onglet(acces === "connexion")} aria-current={acces === "connexion" ? "page" : undefined}>
              Se connecter
            </Link>
            <Link href="/?acces=inscription" scroll={false} className={onglet(acces === "inscription")} aria-current={acces === "inscription" ? "page" : undefined}>
              <span className="sm:hidden">Inscription</span>
              <span className="hidden sm:inline">Inscrire mon entreprise</span>
            </Link>
          </nav>

          {acces === "connexion" ? (
            <div className="flex flex-col gap-5">
              <div>
                <h2 id="titre-acces" className="text-2xl font-bold tracking-tight text-marque">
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
              <p className="border-t border-slate-200 pt-4 text-center text-sm text-slate-600">
                Votre entreprise n&apos;utilise pas encore Ecarto ?{" "}
                <Link href="/?acces=inscription" scroll={false} className="font-semibold text-marque underline">
                  Inscrire mon entreprise
                </Link>
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <div>
                <h2 id="titre-acces" className="text-2xl font-bold tracking-tight text-marque">
                  Inscrire mon entreprise
                </h2>
                <p className="text-sm text-slate-600">
                  Remplissez la demande. L&apos;équipe Ecarto vérifie le RCCM, puis active votre compte et
                  celui de votre directeur général.
                </p>
              </div>
              <FormulaireDemande />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
