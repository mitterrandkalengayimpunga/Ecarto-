"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Banknote, Fuel, MapPin, Plus, Settings2, Trash2 } from "lucide-react";
import { boutonDanger, boutonPrincipal, boutonSecondaire, champ, libelle } from "@/components/styles";
import type { PrixProduit, Station } from "@/lib/types";
import { NOMS_PRODUITS } from "@/lib/terrain/libelles";
import {
  ajouterStation,
  fixerPrix,
  supprimerStation,
  type EtatFormulaire,
} from "@/app/stations/actions";


function Message({ etat }: { etat: EtatFormulaire }) {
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

export function FormulaireStation() {
  const [etat, action, enCours] = useActionState(ajouterStation, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-lg bg-marque/5 text-marque" aria-hidden>
          <Fuel size={16} strokeWidth={1.75} />
        </span>
        <div>
          <h2 className="font-semibold text-slate-950">Ajouter une station</h2>
          <p className="text-xs text-slate-500">Ses pompes et cuves se règlent ensuite.</p>
        </div>
      </div>
      <label className={libelle}>
        Nom
        <input name="nom" placeholder="Ex. Station Gombe" required maxLength={80} className={champ} />
      </label>
      <label className={libelle}>
        Ville
        <input name="ville" placeholder="Ex. Kinshasa" maxLength={80} className={champ} />
      </label>
      <label className={libelle}>
        Adresse
        <input name="adresse" placeholder="Ex. 12, avenue du Commerce" maxLength={200} className={champ} />
      </label>
      <button type="submit" disabled={enCours} className={`${boutonPrincipal} w-full`}>
        <Plus size={16} strokeWidth={2} aria-hidden />
        {enCours ? "Ajout…" : "Ajouter la station"}
      </button>
      <Message etat={etat} />
    </form>
  );
}

function LigneStation({ station }: { station: Station }) {
  const [etat, action, enCours] = useActionState(supprimerStation, {});
  return (
    <li className="flex flex-col gap-1 px-4 py-4 sm:px-5">
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-50 text-slate-500 ring-1 ring-slate-200/70" aria-hidden>
          <Fuel size={16} strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-slate-950">{station.nom}</p>
          <p className="flex items-center gap-1 truncate text-[13px] text-slate-500">
            <MapPin size={13} strokeWidth={1.75} className="shrink-0" aria-hidden />
            {[station.ville, station.adresse].filter(Boolean).join(" · ") || "Sans adresse"}
          </p>
        </div>
        <Link href={`/stations/${station.id}`} className={boutonSecondaire}>
          <Settings2 size={15} strokeWidth={1.75} aria-hidden />
          <span className="hidden sm:inline">Cuves et pistolets</span>
          <span className="sr-only sm:hidden">Réglages de {station.nom}</span>
        </Link>
        <form
          action={action}
          onSubmit={(e) => {
            if (!confirm(`Supprimer la station « ${station.nom} » ?`)) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={station.id} />
          <button type="submit" disabled={enCours} className={boutonDanger}>
            <Trash2 size={15} strokeWidth={1.75} aria-hidden />
            <span className="hidden sm:inline">Supprimer</span>
            <span className="sr-only sm:hidden">Supprimer {station.nom}</span>
          </button>
        </form>
      </div>
      <Message etat={etat} />
    </li>
  );
}

export function ListeStations({ stations }: { stations: Station[] }) {
  if (stations.length === 0) {
    return <p className="p-6 text-center text-sm text-slate-500">Aucune station pour l’instant : ajoutez la première avec le formulaire.</p>;
  }
  return (
    <ul className="divide-y divide-slate-100">
      {stations.map((s) => (
        <LigneStation key={s.id} station={s} />
      ))}
    </ul>
  );
}

const prixFormat = new Intl.NumberFormat("fr-FR");
const jourFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Prix du litre en vigueur et formulaire pour en fixer un nouveau (direction). */
export function FormulairePrix({ prix, aujourdhui }: { prix: PrixProduit[]; aujourdhui: string }) {
  const [etat, action, enCours] = useActionState(fixerPrix, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-lg bg-marque/5 text-marque" aria-hidden>
          <Banknote size={16} strokeWidth={1.75} />
        </span>
        <div>
          <h2 className="font-semibold text-slate-950">Prix du litre</h2>
          <p className="text-xs text-slate-500">Toutes les stations de l’entreprise.</p>
        </div>
      </div>
      <ul className="flex flex-col gap-1.5 text-sm">
        {(Object.keys(NOMS_PRODUITS) as (keyof typeof NOMS_PRODUITS)[]).map((p) => {
          const actuel = prix.find((x) => x.produit === p);
          return (
            <li key={p} className="flex items-baseline justify-between gap-3">
              <span className="text-slate-600">{NOMS_PRODUITS[p]}</span>
              {actuel ? (
                <span className="text-right tabular-nums">
                  <span className="font-semibold text-slate-950">{prixFormat.format(actuel.prix_litre)}&nbsp;F</span>
                  <span className="block text-xs text-slate-500">depuis le {jourFormat.format(new Date(`${actuel.depuis}T12:00:00Z`))}</span>
                </span>
              ) : (
                <span className="text-xs font-medium text-amber-700">non fixé</span>
              )}
            </li>
          );
        })}
      </ul>
      <div className="grid grid-cols-2 gap-3">
        <label className={`${libelle} col-span-2`}>
          Produit
          <select name="produit" required className={champ} defaultValue="">
            <option value="" disabled>Choisir…</option>
            {Object.entries(NOMS_PRODUITS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
        <label className={libelle}>
          Prix (F)
          <input name="prix" inputMode="numeric" required placeholder="Ex. 3200" className={champ} />
        </label>
        <label className={libelle}>
          À partir du
          <input name="depuis" type="date" required defaultValue={aujourdhui} className={champ} />
        </label>
      </div>
      <button type="submit" disabled={enCours} className={`${boutonPrincipal} w-full`}>
        {enCours ? "Enregistrement…" : "Enregistrer le prix"}
      </button>
      <Message etat={etat} />
    </form>
  );
}
