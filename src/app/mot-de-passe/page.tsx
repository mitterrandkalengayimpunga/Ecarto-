import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { redirect } from "next/navigation";
import { lireSession } from "@/lib/membre";
import { FormulaireMotDePasse } from "./formulaire";

export const metadata: Metadata = { title: "Choisir un mot de passe" };

export default async function PageMotDePasse() {
  const session = await lireSession();
  if (!session) redirect("/connexion");
  const pompiste = session.membre?.role === "vendeur";
  const { provisoire } = session;

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-12">
      <Link href="/" aria-label="Ecarto, accueil" className="self-start">
        <Logo taille="grande" />
      </Link>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-marque">
          {provisoire
            ? pompiste ? "Choisissez votre code" : "Choisissez votre mot de passe"
            : pompiste ? "Changer mon code" : "Changer mon mot de passe"}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {!provisoire
            ? `Saisissez ${pompiste ? "votre code actuel" : "votre mot de passe actuel"}, puis le nouveau. Vos autres appareils seront déconnectés.`
            : pompiste
            ? "Le code reçu est provisoire. Choisissez 6 chiffres que vous seul connaissez."
            : "Le mot de passe reçu est provisoire. Choisissez-en un que vous seul connaissez (au moins 12 caractères, avec une majuscule, une minuscule, un chiffre et un symbole)."}
        </p>
      </div>
      <FormulaireMotDePasse pompiste={pompiste} provisoire={provisoire} />
    </main>
  );
}
