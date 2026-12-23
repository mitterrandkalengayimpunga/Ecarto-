"use client";

import { useActionState } from "react";
import { changerMotDePasse, type EtatMotDePasse } from "@/app/mot-de-passe/actions";

const champ = "rounded-lg border border-slate-300 bg-white px-3 py-3 text-base";

export function FormulaireMotDePasse({ pompiste = false }: { pompiste?: boolean }) {
  const [etat, action, enCours] = useActionState<EtatMotDePasse, FormData>(
    changerMotDePasse,
    {},
  );
  const attributs = pompiste
    ? { inputMode: "numeric" as const, pattern: "[0-9]{6}", maxLength: 6, minLength: 6 }
    : { minLength: 12, maxLength: 72 };
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium">
        {pompiste ? "Nouveau code (6 chiffres)" : "Nouveau mot de passe"}
        <input name="nouveau" type="password" autoComplete="new-password" required className={champ} {...attributs} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Confirmation
        <input name="confirmation" type="password" autoComplete="new-password" required className={champ} {...attributs} />
      </label>
      {etat.erreur && (
        <p role="alert" className="text-sm text-ecart">
          {etat.erreur}
        </p>
      )}
      <button
        type="submit"
        disabled={enCours}
        className="rounded-lg bg-marque px-4 py-3 font-medium text-white disabled:opacity-60"
      >
        {enCours ? "Enregistrement…" : "Enregistrer"}
      </button>
    </form>
  );
}
