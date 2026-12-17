"use client";

import { useActionState } from "react";
import type { Station } from "@/lib/types";
import {
  ajouterStation,
  supprimerStation,
  type EtatFormulaire,
} from "@/app/tableau-de-bord/actions";

const champ = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-base";

function Message({ etat }: { etat: EtatFormulaire }) {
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

export function FormulaireStation() {
  const [etat, action, enCours] = useActionState(ajouterStation, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <h2 className="font-semibold">Ajouter une station</h2>
      <input name="nom" placeholder="Nom (ex. Station Gombe)" required className={champ} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input name="ville" placeholder="Ville" className={champ} />
        <input name="adresse" placeholder="Adresse" className={champ} />
      </div>
      <button
        type="submit"
        disabled={enCours}
        className="self-start rounded-lg bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60"
      >
        {enCours ? "Ajout…" : "Ajouter"}
      </button>
      <Message etat={etat} />
    </form>
  );
}

function LigneStation({ station }: { station: Station }) {
  const [etat, action, enCours] = useActionState(supprimerStation, {});
  return (
    <li className="flex flex-col gap-1 py-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-medium">{station.nom}</p>
          <p className="text-sm text-slate-500">
            {[station.ville, station.adresse].filter(Boolean).join(" · ") || "Sans adresse"}
          </p>
        </div>
        <form
          action={action}
          onSubmit={(e) => {
            if (!confirm(`Supprimer la station « ${station.nom} » ?`)) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={station.id} />
          <button
            type="submit"
            disabled={enCours}
            className="text-sm text-ecart underline disabled:opacity-60"
          >
            Supprimer
          </button>
        </form>
      </div>
      <Message etat={etat} />
    </li>
  );
}

export function ListeStations({ stations }: { stations: Station[] }) {
  if (stations.length === 0) {
    return <p className="text-slate-500">Aucune station pour l&apos;instant.</p>;
  }
  return (
    <ul className="divide-y divide-slate-200">
      {stations.map((s) => (
        <LigneStation key={s.id} station={s} />
      ))}
    </ul>
  );
}
