import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import Link from "next/link";
import { FormulaireConnexion } from "./formulaire";
import { FormulairePompiste } from "./pompiste";

export const metadata: Metadata = { title: "Connexion" };

// Deux façons de se connecter : le pompiste (matricule + code à 6 chiffres)
// et le bureau (e-mail + mot de passe : chefs de site, comptables, direction).
export default async function PageConnexion({ searchParams }: PageProps<"/connexion">) {
  const { suite, entreprise, mode } = await searchParams;
  const codeEntreprise =
    typeof entreprise === "string" && /^[0-9A-Fa-f]{6}$/.test(entreprise) ? entreprise.toUpperCase() : "";
  // Par défaut l'onglet Pompiste (les plus nombreux), sauf retour d'une page
  // du bureau (?suite=) ou choix explicite.
  const pompiste =
    mode === "pompiste" || (mode !== "email" && (codeEntreprise !== "" || typeof suite !== "string"));
  const lien = (m: string) =>
    `/connexion?mode=${m}${codeEntreprise ? `&entreprise=${codeEntreprise}` : ""}`;
  const onglet = (actif: boolean) =>
    `flex min-h-11 flex-1 items-center justify-center rounded-md px-3 text-sm font-medium ${actif ? "bg-white shadow-sm" : "text-slate-600"}`;

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-12">
      <Link href="/" aria-label="Ecarto, accueil" className="self-start">
        <Logo taille="grande" />
      </Link>
      <h1 className="text-2xl font-bold tracking-tight text-marque">Connexion</h1>
      <nav className="flex gap-1 rounded-lg bg-slate-100 p-1" aria-label="Type de compte">
        <Link href={lien("pompiste")} className={onglet(pompiste)} aria-current={pompiste ? "page" : undefined}>
          Pompiste
        </Link>
        <Link href={lien("email")} className={onglet(!pompiste)} aria-current={!pompiste ? "page" : undefined}>
          Bureau (e-mail)
        </Link>
      </nav>
      {pompiste ? (
        <FormulairePompiste entreprise={codeEntreprise} suite={typeof suite === "string" ? suite : ""} />
      ) : (
        <FormulaireConnexion suite={typeof suite === "string" ? suite : ""} />
      )}
      <p className="border-t border-slate-200 pt-4 text-center text-sm text-slate-600">
        Votre entreprise n’utilise pas encore Ecarto ?{" "}
        <Link href="/?acces=inscription" className="font-semibold text-marque underline">
          Inscrire mon entreprise
        </Link>
      </p>
    </main>
  );
}
