"use client";

import { useActionState } from "react";
import { changerMotDePasse, type EtatMotDePasse } from "@/app/mot-de-passe/actions";

const champ = "rounded-lg border border-slate-300 bg-white px-3 py-3 text-base";

export function FormulaireMotDePasse() {
  const [etat, action, enCours] = useActionState<EtatMotDePasse, FormData>(
    changerMotDePasse,
    {},
  );
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium">
        Nouveau mot de passe
        <input name="nouveau" type="password" autoComplete="new-password" minLength={10} required className={champ} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Encore une fois
        <input name="confirmation" type="password" autoComplete="new-password" minLength={10} required className={champ} />
      </label>
      {etat.erreur && (
        <p role="alert" className="text-sm text-ecart">
          {etat.erreur}
        </p>
      )}
      <button
        type="submit"
        disabled={enCours}
        className="rounded-lg bg-slate-900 px-4 py-3 font-medium text-white disabled:opacity-60"
      >
        {enCours ? "Enregistrement…" : "Enregistrer"}
      </button>
    </form>
  );
}
