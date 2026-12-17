"use client";

import { useActionState, useEffect, useRef } from "react";
import { seConnecterPompiste, type EtatConnexion } from "@/app/actions/auth";

const champ = "rounded-lg border border-slate-300 bg-white px-3 py-3 text-base";
const CLE = "ecarto.code-entreprise";

// Formulaire du pompiste : le code entreprise vient du lien (?entreprise=)
// ou du téléphone (gardé après la première connexion).
export function FormulairePompiste({ entreprise }: { entreprise: string }) {
  const [etat, action, enCours] = useActionState<EtatConnexion, FormData>(seConnecterPompiste, {});
  const champCode = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (entreprise) localStorage.setItem(CLE, entreprise);
    else if (champCode.current && !champCode.current.value) {
      champCode.current.value = localStorage.getItem(CLE) ?? "";
    }
  }, [entreprise]);

  return (
    <form
      action={action}
      onSubmit={() => localStorage.setItem(CLE, (champCode.current?.value ?? "").trim().toUpperCase())}
      className="flex flex-col gap-4"
    >
      <label className="flex flex-col gap-1 text-sm font-medium">
        Code entreprise
        <input
          name="entreprise"
          ref={champCode}
          defaultValue={entreprise}
          required
          maxLength={6}
          autoCapitalize="characters"
          autoComplete="organization"
          placeholder="Ex. 3FA9C1"
          className={`${champ} font-mono tracking-widest uppercase`}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Matricule
        <input
          name="matricule"
          required
          autoCapitalize="characters"
          autoComplete="username"
          className={`${champ} uppercase`}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Code personnel (6 chiffres)
        <input
          name="code"
          type="password"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          autoComplete="current-password"
          className={`${champ} font-mono text-xl tracking-[0.5em]`}
        />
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
        {enCours ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
