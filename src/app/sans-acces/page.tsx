import type { Metadata } from "next";
import { seDeconnecter } from "@/app/actions/auth";

export const metadata: Metadata = { title: "Compte sans accès" };

// Compte connecté mais rattaché à aucune entreprise, ou désactivé.
export default function SansAcces() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 px-6 py-12 text-center">
      <h1 className="text-xl font-bold">Compte sans accès</h1>
      <p className="text-sm text-slate-500">
        Ce compte n&apos;est rattaché à aucune station, ou il a été désactivé. Contactez la
        direction de votre entreprise.
      </p>
      <form action={seDeconnecter}>
        <button className="text-sm text-slate-600 underline">Se déconnecter</button>
      </form>
    </main>
  );
}
