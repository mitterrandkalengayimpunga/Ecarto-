"use client";

import { useActionState, useState, useSyncExternalStore } from "react";
import { ArrowLeftRight, Check, Copy, KeyRound, Plus, UserPlus, UserRoundCheck, UserX, X } from "lucide-react";
import { boutonDanger, boutonPrincipal, boutonSecondaire, champ, champPetit, libelle } from "@/components/styles";
import {
  affecterStation,
  ajouterMembre,
  changerActif,
  changerStation,
  nouveauCode,
  retirerStation,
  type EtatEquipe,
} from "@/app/equipe/actions";


type StationCourte = { id: string; nom: string };

function Message({ etat }: { etat: EtatEquipe }) {
  if (etat.erreur)
    return (
      <p role="alert" className="text-[13px] font-medium text-ecart">
        {etat.erreur}
      </p>
    );
  if (etat.ok)
    return (
      <p role="status" className="text-[13px] font-medium text-juste">
        {etat.ok}
      </p>
    );
  return null;
}

function Champ({
  libelle: texte,
  aide,
  ...props
}: { libelle: string; aide?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={libelle}>
      {texte}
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
      <form action={action} className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-marque/5 text-marque" aria-hidden>
            <UserPlus size={16} strokeWidth={1.75} />
          </span>
          <div>
            <h2 className="font-semibold text-slate-950">Ajouter un membre</h2>
            <p className="text-xs text-slate-500">Le compte est créé tout de suite.</p>
          </div>
        </div>
        <label className={libelle}>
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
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
          <label className={libelle}>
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
            <legend className="mb-1 font-medium text-slate-800">Stations suivies</legend>
            {stations.length === 0 && <p className="text-slate-500">Ajoutez d’abord une station.</p>}
            {stations.map((s) => (
              <label key={s.id} className="flex items-center gap-2 py-1">
                <input type="checkbox" name="stations_suivies" value={s.id} className="size-4 accent-marque" />
                {s.nom}
              </label>
            ))}
          </fieldset>
        )}

        <button type="submit" disabled={enCours} className={`${boutonPrincipal} w-full`}>
          <Plus size={16} strokeWidth={2} aria-hidden />
          {enCours ? "Ajout…" : "Ajouter le membre"}
        </button>
        {etat.erreur && <Message etat={etat} />}
      </form>
    </div>
  );
}

function Identifiants({ nom, email, motDePasse }: NonNullable<EtatEquipe["identifiants"]>) {
  return (
    <section role="status" className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
      <p className="font-semibold text-emerald-900">{nom} peut maintenant se connecter.</p>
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
    <section role="status" className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
      <p className="font-semibold text-emerald-900">Identifiants de {nom}</p>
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
      <div className="flex flex-wrap items-center gap-2">
        <form action={changer} className="flex w-full items-center gap-2 sm:w-auto">
          <input type="hidden" name="id" value={id} />
          <select name="station_id" defaultValue={stationId ?? ""} aria-label="Station" className={`${champPetit} min-w-0 flex-1 sm:flex-none`}>
            {stations.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nom}
              </option>
            ))}
          </select>
          <button type="submit" disabled={changeEnCours} className={`${boutonSecondaire} shrink-0 whitespace-nowrap`}>
            <ArrowLeftRight size={15} strokeWidth={1.75} aria-hidden />
            Changer<span className="hidden sm:inline"> de station</span>
          </button>
        </form>
        {pompiste && (
          <form
            action={demanderCode}
            onSubmit={(e) => {
              if (!confirm("Créer un nouveau code ? L’ancien ne fonctionnera plus.")) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={id} />
            <button type="submit" disabled={codeEnCours} className={boutonSecondaire}>
              <KeyRound size={15} strokeWidth={1.75} aria-hidden />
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
          <li className="text-sm text-ecart">Aucune station : cet agent ne voit rien.</li>
        )}
        {suivies.map((s) => (
          <li key={s.id}>
            <form action={retirer} className="flex items-center gap-1 rounded-full border border-slate-200 bg-white py-0.5 pr-0.5 pl-3 text-[13px] font-medium text-slate-700">
              {s.station}
              <input type="hidden" name="id" value={s.id} />
              <button
                type="submit"
                disabled={retraitEnCours}
                aria-label={`Retirer ${s.station}`}
                className="grid size-7 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={14} strokeWidth={2} aria-hidden />
              </button>
            </form>
          </li>
        ))}
      </ul>
      {restantes.length > 0 && (
        <form action={ajouter} className="flex items-center gap-2">
          <input type="hidden" name="membre_id" value={membreId} />
          <select name="station_id" defaultValue="" className={`${champPetit} min-w-0 flex-1 sm:flex-none`}>
            <option value="" disabled>
              Ajouter une station…
            </option>
            {restantes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nom}
              </option>
            ))}
          </select>
          <button type="submit" disabled={ajoutEnCours} className={`${boutonSecondaire} shrink-0`}>
            <Plus size={15} strokeWidth={1.75} aria-hidden />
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
        if (actif && !confirm(`Désactiver ${nom} ? Il ou elle ne verra plus rien.`)) e.preventDefault();
      }}
      className="flex flex-col items-end gap-1"
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="actif" value={actif ? "non" : "oui"} />
      <button type="submit" disabled={enCours} className={actif ? boutonDanger : boutonSecondaire}>
        {actif ? <UserX size={15} strokeWidth={1.75} aria-hidden /> : <UserRoundCheck size={15} strokeWidth={1.75} aria-hidden />}
        <span className="hidden sm:inline">{actif ? "Désactiver" : "Réactiver"}</span>
        <span className="sr-only sm:hidden">{actif ? `Désactiver ${nom}` : `Réactiver ${nom}`}</span>
      </button>
      <Message etat={etat} />
    </form>
  );
}

// Lien de connexion des pompistes, avec un bouton pour le copier.
export function CopierLien({ chemin }: { chemin: string }) {
  const [copie, setCopie] = useState(false);
  // Adresse du site, lue dans le navigateur seulement (vide au rendu serveur).
  const origine = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "",
  );
  const lien = `${origine}${chemin}`;
  return (
    <div className="mt-1 flex items-center gap-2">
      <code className="min-w-0 flex-1 truncate rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-xs text-slate-700">{lien}</code>
      <button
        type="button"
        className={boutonSecondaire}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(lien);
            setCopie(true);
            setTimeout(() => setCopie(false), 2000);
          } catch {
            setCopie(false);
          }
        }}
      >
        {copie ? <Check size={15} strokeWidth={2} aria-hidden /> : <Copy size={15} strokeWidth={1.75} aria-hidden />}
        {copie ? "Copié" : "Copier"}
      </button>
    </div>
  );
}
