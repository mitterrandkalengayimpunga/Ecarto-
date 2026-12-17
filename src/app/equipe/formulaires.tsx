"use client";

import { useActionState, useState } from "react";
import {
  affecterStation,
  ajouterMembre,
  changerActif,
  changerStation,
  nouveauCode,
  retirerStation,
  type EtatEquipe,
} from "@/app/equipe/actions";

const champ = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-base";
const bouton =
  "self-start rounded-lg bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60";

type StationCourte = { id: string; nom: string };

function Message({ etat }: { etat: EtatEquipe }) {
  if (etat.erreur)
    return (
      <p role="alert" className="text-sm text-ecart">
        {etat.erreur}
      </p>
    );
  if (etat.ok)
    return (
      <p role="status" className="text-sm text-juste">
        {etat.ok}
      </p>
    );
  return null;
}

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

const ROLES = [
  {
    valeur: "vendeur",
    libelle: "Pompiste",
    aide: "Se connecte avec son matricule et un code à 6 chiffres, sans e-mail.",
  },
  { valeur: "comptable", libelle: "Comptable général", aide: "Voit toutes les stations, en temps réel." },
  {
    valeur: "agent_comptable",
    libelle: "Agent comptable",
    aide: "Voit seulement les stations que vous lui affectez, sans rien modifier.",
  },
  { valeur: "chef_site", libelle: "Chef de site", aide: "Gère sa station." },
  { valeur: "directeur_financier", libelle: "Directeur financier", aide: "Voit toutes les stations." },
  { valeur: "directeur_general", libelle: "Directeur général", aide: "Voit toutes les stations." },
] as const;

export function FormulaireMembre({ stations }: { stations: StationCourte[] }) {
  const [etat, action, enCours] = useActionState(ajouterMembre, {});
  const [role, setRole] = useState<string>("vendeur");
  const pompiste = role === "vendeur";
  const aide = ROLES.find((r) => r.valeur === role)?.aide;

  return (
    <div className="flex flex-col gap-4">
      {etat.identifiants && <Identifiants {...etat.identifiants} />}
      {etat.pompiste && <IdentifiantsPompiste {...etat.pompiste} />}
      <form action={action} className="flex flex-col gap-3">
        <h2 className="font-semibold">Ajouter un membre</h2>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Rôle
          <select
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className={champ}
          >
            {ROLES.map((r) => (
              <option key={r.valeur} value={r.valeur}>
                {r.libelle}
              </option>
            ))}
          </select>
          {aide && <span className="text-xs font-normal text-slate-500">{aide}</span>}
        </label>

        <Champ libelle="Nom complet" name="nom_complet" required autoComplete="off" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Champ
            libelle="Matricule"
            name="matricule"
            required
            placeholder={pompiste ? "V012" : "CPT002"}
            autoCapitalize="characters"
          />
          <Champ libelle="Téléphone (WhatsApp)" name="telephone" type="tel" placeholder="+243 81 234 5678" />
        </div>
        {!pompiste && (
          <Champ
            libelle="E-mail de connexion"
            name="email"
            type="email"
            required
            autoComplete="off"
            aide="Un mot de passe provisoire sera créé, à changer à la première connexion."
          />
        )}

        {(role === "chef_site" || pompiste) && (
          <label className="flex flex-col gap-1 text-sm font-medium">
            Station
            <select name="station" required className={champ} defaultValue="">
              <option value="" disabled>
                Choisir…
              </option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nom}
                </option>
              ))}
            </select>
          </label>
        )}

        {role === "agent_comptable" && (
          <fieldset className="flex flex-col gap-1 text-sm">
            <legend className="mb-1 font-medium">Stations suivies</legend>
            {stations.length === 0 && <p className="text-slate-500">Ajoutez d&apos;abord une station.</p>}
            {stations.map((s) => (
              <label key={s.id} className="flex items-center gap-2 py-1">
                <input type="checkbox" name="stations_suivies" value={s.id} className="size-5" />
                {s.nom}
              </label>
            ))}
          </fieldset>
        )}

        <button type="submit" disabled={enCours} className={bouton}>
          {enCours ? "Ajout…" : "Ajouter"}
        </button>
        {etat.erreur && <Message etat={etat} />}
      </form>
    </div>
  );
}

function Identifiants({ nom, email, motDePasse }: NonNullable<EtatEquipe["identifiants"]>) {
  return (
    <section role="status" className="rounded-xl border border-juste bg-green-50 p-4">
      <p className="font-semibold text-juste">{nom} peut maintenant se connecter.</p>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-slate-500">E-mail</dt>
        <dd className="font-mono">{email}</dd>
        <dt className="text-slate-500">Mot de passe provisoire</dt>
        <dd className="font-mono text-lg font-bold tracking-wider">{motDePasse}</dd>
      </dl>
      <p className="mt-3 text-xs text-slate-600">
        Ce mot de passe ne sera plus affiché. Il devra être changé à la première connexion.
      </p>
    </section>
  );
}

export function IdentifiantsPompiste({
  nom,
  entreprise,
  matricule,
  code,
}: NonNullable<EtatEquipe["pompiste"]>) {
  const lien = `${typeof window === "undefined" ? "" : window.location.origin}/connexion?entreprise=${entreprise}`;
  return (
    <section role="status" className="rounded-xl border border-juste bg-green-50 p-4">
      <p className="font-semibold text-juste">Identifiants de {nom}</p>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-slate-500">Lien</dt>
        <dd className="font-mono break-all">{lien}</dd>
        <dt className="text-slate-500">Code entreprise</dt>
        <dd className="font-mono">{entreprise}</dd>
        <dt className="text-slate-500">Matricule</dt>
        <dd className="font-mono">{matricule}</dd>
        <dt className="text-slate-500">Code provisoire</dt>
        <dd className="font-mono text-lg font-bold tracking-widest">{code}</dd>
      </dl>
      <p className="mt-3 text-xs text-slate-600">
        Ce code ne sera plus affiché. Le pompiste choisira son propre code à la première connexion.
      </p>
    </section>
  );
}

// Actions sur un pompiste ou un chef de site : changer de station, nouveau code.
export function ActionsTerrain({
  id,
  pompiste,
  stationId,
  stations,
}: {
  id: string;
  pompiste: boolean;
  stationId: string | null;
  stations: StationCourte[];
}) {
  const [etatStation, changer, changeEnCours] = useActionState(changerStation, {});
  const [etatCode, demanderCode, codeEnCours] = useActionState(nouveauCode, {});
  return (
    <div className="mt-2 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <form action={changer} className="flex items-center gap-2">
          <input type="hidden" name="id" value={id} />
          <select
            name="station_id"
            defaultValue={stationId ?? ""}
            aria-label="Station"
            className={`${champ} py-1 text-sm`}
          >
            {stations.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nom}
              </option>
            ))}
          </select>
          <button type="submit" disabled={changeEnCours} className="text-sm underline disabled:opacity-60">
            Changer de station
          </button>
        </form>
        {pompiste && (
          <form
            action={demanderCode}
            onSubmit={(e) => {
              if (!confirm("Créer un nouveau code ? L'ancien ne marchera plus.")) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={id} />
            <button type="submit" disabled={codeEnCours} className="text-sm underline disabled:opacity-60">
              Nouveau code
            </button>
          </form>
        )}
      </div>
      <Message etat={etatStation} />
      {etatCode.pompiste ? <IdentifiantsPompiste {...etatCode.pompiste} /> : <Message etat={etatCode} />}
    </div>
  );
}

// Stations d'un agent comptable : retirer une station, en ajouter une.
export function StationsAgent({
  membreId,
  suivies,
  stations,
}: {
  membreId: string;
  suivies: { id: string; stationId: string; station: string }[];
  stations: StationCourte[];
}) {
  const [etatAjout, ajouter, ajoutEnCours] = useActionState(affecterStation, {});
  const [etatRetrait, retirer, retraitEnCours] = useActionState(retirerStation, {});
  const restantes = stations.filter((s) => !suivies.some((x) => x.stationId === s.id));

  return (
    <div className="mt-2 flex flex-col gap-2">
      <ul className="flex flex-wrap gap-2">
        {suivies.length === 0 && (
          <li className="text-sm text-ecart">Aucune station : cet agent ne voit rien.</li>
        )}
        {suivies.map((s) => (
          <li key={s.id}>
            <form action={retirer} className="flex items-center gap-1 rounded-full bg-slate-100 py-1 pr-1 pl-3 text-sm">
              {s.station}
              <input type="hidden" name="id" value={s.id} />
              <button
                type="submit"
                disabled={retraitEnCours}
                aria-label={`Retirer ${s.station}`}
                className="rounded-full px-2 text-slate-500 hover:bg-slate-200"
              >
                ×
              </button>
            </form>
          </li>
        ))}
      </ul>
      {restantes.length > 0 && (
        <form action={ajouter} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="membre_id" value={membreId} />
          <select name="station_id" defaultValue="" className={`${champ} py-1 text-sm`}>
            <option value="" disabled>
              Ajouter une station…
            </option>
            {restantes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nom}
              </option>
            ))}
          </select>
          <button type="submit" disabled={ajoutEnCours} className="text-sm underline disabled:opacity-60">
            Affecter
          </button>
        </form>
      )}
      <Message etat={etatAjout} />
      <Message etat={etatRetrait} />
    </div>
  );
}

export function BoutonActif({ id, nom, actif }: { id: string; nom: string; actif: boolean }) {
  const [etat, action, enCours] = useActionState(changerActif, {});
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (actif && !confirm(`Désactiver ${nom} ? Il ou elle ne verra plus rien.`)) e.preventDefault();
      }}
      className="flex flex-col items-end gap-1"
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="actif" value={actif ? "non" : "oui"} />
      <button
        type="submit"
        disabled={enCours}
        className={`text-sm underline disabled:opacity-60 ${actif ? "text-ecart" : "text-slate-700"}`}
      >
        {actif ? "Désactiver" : "Réactiver"}
      </button>
      <Message etat={etat} />
    </form>
  );
}
