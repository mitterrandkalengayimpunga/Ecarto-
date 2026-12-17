"use client";

import { useActionState } from "react";
import { inscrireEntreprise, type EtatInscription } from "@/app/administration/actions";

const champ = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-base";

function Champ({
  libelle,
  aide,
  ...props
}: { libelle: string; aide?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {libelle}
      <input className={champ} {...props} />
      {aide && <span className="text-xs font-normal text-slate-500">{aide}</span>}
    </label>
  );
}

export function FormulaireInscription() {
  const [etat, action, enCours] = useActionState<EtatInscription, FormData>(
    inscrireEntreprise,
    {},
  );

  return (
    <div className="flex flex-col gap-4">
      {etat.succes && <Identifiants {...etat.succes} />}

      <form action={action} className="flex flex-col gap-3">
        <h2 className="font-semibold">Inscrire une entreprise cliente</h2>
        <Champ libelle="Nom de l'entreprise" name="entreprise" required placeholder="Pétrole Kasaï SARL" />

        <h3 className="mt-2 text-sm font-semibold text-slate-600">Directeur général</h3>
        <Champ libelle="Nom complet" name="nom_complet" required autoComplete="off" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Champ
            libelle="Matricule"
            name="matricule"
            required
            placeholder="DG001"
            autoCapitalize="characters"
            aide="Identifiant interne à l'entreprise."
          />
          <Champ
            libelle="Téléphone (WhatsApp)"
            name="telephone"
            type="tel"
            placeholder="+243 81 234 5678"
          />
        </div>
        <Champ
          libelle="E-mail de connexion"
          name="email"
          type="email"
          required
          autoComplete="off"
          aide="Il servira à se connecter. Un mot de passe provisoire sera créé."
        />

        <button
          type="submit"
          disabled={enCours}
          className="self-start rounded-lg bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60"
        >
          {enCours ? "Inscription…" : "Inscrire l'entreprise"}
        </button>
        {etat.erreur && (
          <p role="alert" className="text-sm text-ecart">
            {etat.erreur}
          </p>
        )}
      </form>
    </div>
  );
}

function Identifiants({
  entreprise,
  email,
  motDePasse,
}: NonNullable<EtatInscription["succes"]>) {
  return (
    <section role="status" className="rounded-xl border border-juste bg-green-50 p-4">
      <p className="font-semibold text-juste">« {entreprise} » est inscrite.</p>
      <p className="mt-2 text-sm">Remettez ces identifiants au directeur général :</p>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-slate-500">Adresse</dt>
        <dd className="font-mono">{typeof window === "undefined" ? "" : window.location.origin}/connexion</dd>
        <dt className="text-slate-500">E-mail</dt>
        <dd className="font-mono">{email}</dd>
        <dt className="text-slate-500">Mot de passe provisoire</dt>
        <dd className="font-mono text-lg font-bold tracking-wider">{motDePasse}</dd>
      </dl>
      <p className="mt-3 text-xs text-slate-600">
        Ce mot de passe ne sera plus affiché. Le directeur devra le changer à sa première
        connexion.
      </p>
    </section>
  );
}
