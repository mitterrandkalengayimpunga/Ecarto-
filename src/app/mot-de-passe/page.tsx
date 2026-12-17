import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { lireSession } from "@/lib/membre";
import { FormulaireMotDePasse } from "./formulaire";

export const metadata: Metadata = { title: "Choisir un mot de passe" };

export default async function PageMotDePasse() {
  const session = await lireSession();
  if (!session) redirect("/connexion");
  const pompiste = session.membre?.role === "vendeur";

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-12">
      <div>
        <h1 className="text-2xl font-bold">
          {pompiste ? "Choisissez votre code" : "Choisissez votre mot de passe"}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {pompiste
            ? "Le code reçu est provisoire. Choisissez 6 chiffres que vous seul connaissez."
            : "Le mot de passe reçu est provisoire. Choisissez-en un que vous seul connaissez (au moins 10 caractères)."}
        </p>
      </div>
      <FormulaireMotDePasse pompiste={pompiste} />
    </main>
  );
}
