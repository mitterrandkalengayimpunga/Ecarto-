"use client";

import { useActionState } from "react";
import { seConnecter, type EtatConnexion } from "@/app/actions/auth";

export function FormulaireConnexion({ suite }: { suite: string }) {
  const [etat, action, enCours] = useActionState<EtatConnexion, FormData>(seConnecter, {});

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="suite" value={suite} />
      <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-800">
        E-mail
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-ambre focus:bg-white focus:ring-2 focus:ring-ambre/30 focus:outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-800">
        Mot de passe
        <input
          name="mot_de_passe"
          type="password"
          autoComplete="current-password"
          required
          className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-ambre focus:bg-white focus:ring-2 focus:ring-ambre/30 focus:outline-none"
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
