"use client";

import { useActionState, useEffect, useRef } from "react";
import { seConnecterPompiste, type EtatConnexion } from "@/app/actions/auth";

const champ =
  "rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-ambre focus:bg-white focus:ring-2 focus:ring-ambre/30 focus:outline-none";
const CLE = "ecarto.code-entreprise";

// Formulaire du pompiste : le code entreprise vient du lien (?entreprise=)
// ou du téléphone (gardé après la première connexion).
export function FormulairePompiste({ entreprise, suite = "" }: { entreprise: string; suite?: string }) {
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
      {suite === "/saisie" && <input type="hidden" name="suite" value="/saisie" />}
      <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-800">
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
      <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-800">
        Matricule
        <input
          name="matricule"
          required
          autoCapitalize="characters"
          autoComplete="username"
          className={`${champ} uppercase`}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-800">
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
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-ecart ring-1 ring-red-200">
          {etat.erreur}
        </p>
      )}
      <button
        type="submit"
        disabled={enCours}
        className="min-h-12 rounded-xl bg-ambre px-4 py-3 font-semibold text-slate-900 shadow-sm hover:brightness-105 disabled:opacity-60"
      >
        {enCours ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
