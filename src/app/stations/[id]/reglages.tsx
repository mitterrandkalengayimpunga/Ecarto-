"use client";

import { useActionState } from "react";
import { Container, Fuel, Plus } from "lucide-react";
import { boutonPrincipal, boutonSecondaire, champ, libelle } from "@/components/styles";
import type { Cuve, Pistolet } from "@/lib/types";
import {
  ajouterCuve,
  ajouterPistolet,
  basculerPistolet,
  modifierBareme,
  type EtatFormulaire,
} from "@/app/stations/actions";
import { NOMS_PRODUITS } from "@/lib/terrain/libelles";

const nombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

function Message({ etat }: { etat: EtatFormulaire }) {
  if (etat.erreur) return <p role="alert" className="text-[13px] font-medium text-ecart">{etat.erreur}</p>;
  if (etat.ok) return <p role="status" className="text-[13px] font-medium text-juste">{etat.ok}</p>;
  return null;
}

function texteBareme(bareme: unknown): string {
  if (!Array.isArray(bareme)) return "";
  return bareme.map((p: { cm: number; litres: number }) => `${p.cm} ${p.litres}`).join("\n");
}

function Titre({ Icone, titre, texte }: { Icone: typeof Fuel; titre: string; texte: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="grid size-8 place-items-center rounded-lg bg-marque/5 text-marque" aria-hidden>
        <Icone size={16} strokeWidth={1.75} />
      </span>
      <div>
        <h2 className="font-semibold text-slate-950">{titre}</h2>
        <p className="text-xs text-slate-500">{texte}</p>
      </div>
    </div>
  );
}

export function FormulaireCuve({ stationId }: { stationId: string }) {
  const [etat, action, enCours] = useActionState(ajouterCuve, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <Titre Icone={Container} titre="Ajouter une cuve" texte="Le barème convertit la jauge (cm) en litres." />
      <input type="hidden" name="station_id" value={stationId} />
      <label className={libelle}>
        Nom (facultatif)
        <input name="nom" placeholder="Ex. Cuve 1" maxLength={60} className={champ} />
      </label>
      <label className={libelle}>
        Produit
        <select name="produit" required className={champ} defaultValue="">
          <option value="" disabled>Choisir…</option>
          {Object.entries(NOMS_PRODUITS).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </label>
      <label className={libelle}>
        Capacité (litres)
        <input name="capacite" inputMode="decimal" required placeholder="Ex. 30000" className={champ} />
      </label>
      <label className={libelle}>
        Barème de jaugeage
        <textarea
          name="bareme"
          required
          rows={6}
          placeholder={"0 0\n50 4200\n100 9800\n150 16500\n200 24000"}
          className={`${champ} h-auto py-2 font-mono`}
        />
        <span className="text-xs font-normal text-slate-500">Une ligne par point : hauteur en cm, puis litres (fiche du fabricant ou du jaugeage).</span>
      </label>
      <button type="submit" disabled={enCours} className={`${boutonPrincipal} w-full`}>
        <Plus size={16} strokeWidth={2} aria-hidden />
        {enCours ? "Ajout…" : "Ajouter la cuve"}
      </button>
      <Message etat={etat} />
    </form>
  );
}

export function LigneCuve({ cuve }: { cuve: Cuve }) {
  const [etat, action, enCours] = useActionState(modifierBareme, {});
  const points = Array.isArray(cuve.bareme) ? cuve.bareme.length : 0;
  return (
    <li className="flex flex-col gap-2 px-4 py-4 sm:px-5">
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-50 text-slate-500 ring-1 ring-slate-200/70" aria-hidden>
          <Container size={16} strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-slate-950">
            {cuve.nom || "Cuve"} · {NOMS_PRODUITS[cuve.produit]}
          </p>
          <p className="text-[13px] text-slate-500 tabular-nums">
            {nombre.format(cuve.capacite_litres)}&nbsp;L · barème de {points} points
          </p>
        </div>
      </div>
      <details className="group">
        <summary className="cursor-pointer text-[13px] font-medium text-marque">Modifier le barème</summary>
        <form action={action} className="mt-2 flex flex-col gap-2">
          <input type="hidden" name="id" value={cuve.id} />
          <input type="hidden" name="station_id" value={cuve.station_id} />
          <textarea name="bareme" rows={6} defaultValue={texteBareme(cuve.bareme)} className={`${champ} h-auto py-2 font-mono`} />
          <button type="submit" disabled={enCours} className={`${boutonSecondaire} w-fit`}>
            {enCours ? "Enregistrement…" : "Enregistrer le barème"}
          </button>
          <Message etat={etat} />
        </form>
      </details>
    </li>
  );
}

export function FormulairePistolet({ stationId, cuves }: { stationId: string; cuves: Cuve[] }) {
  const [etat, action, enCours] = useActionState(ajouterPistolet, {});
  if (cuves.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <Titre Icone={Fuel} titre="Ajouter un pistolet" texte="Chaque pistolet tire dans une cuve." />
        <p className="text-sm text-slate-500">Ajoutez d’abord une cuve.</p>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4">
      <Titre Icone={Fuel} titre="Ajouter un pistolet" texte="Chaque pistolet tire dans une cuve." />
      <input type="hidden" name="station_id" value={stationId} />
      <label className={libelle}>
        Numéro
        <input name="numero" required maxLength={20} placeholder="Ex. P1" className={champ} />
      </label>
      <label className={libelle}>
        Cuve
        <select name="cuve_id" required className={champ} defaultValue="">
          <option value="" disabled>Choisir…</option>
          {cuves.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nom || "Cuve"} · {NOMS_PRODUITS[c.produit]}
            </option>
          ))}
        </select>
      </label>
      <label className={libelle}>
        Index actuel du compteur
        <input name="index" inputMode="decimal" placeholder="Ex. 125430.5" className={champ} />
      </label>
      <label className={libelle}>
        Valeur maximale du compteur (facultatif)
        <input name="index_max" inputMode="decimal" placeholder="Ex. 999999.99" className={champ} />
        <span className="text-xs font-normal text-slate-500">Nécessaire pour signaler un passage à zéro.</span>
      </label>
      <button type="submit" disabled={enCours} className={`${boutonPrincipal} w-full`}>
        <Plus size={16} strokeWidth={2} aria-hidden />
        {enCours ? "Ajout…" : "Ajouter le pistolet"}
      </button>
      <Message etat={etat} />
    </form>
  );
}

export function LignePistolet({ pistolet, cuve }: { pistolet: Pistolet; cuve?: Cuve }) {
  const [etat, action, enCours] = useActionState(basculerPistolet, {});
  return (
    <li className="flex flex-col gap-1 px-4 py-3.5 sm:px-5">
      <div className="flex items-center gap-3">
        <span
          className={`grid size-9 shrink-0 place-items-center rounded-lg text-sm font-semibold ring-1 ${pistolet.actif ? "bg-marque/5 text-marque ring-marque/10" : "bg-slate-50 text-slate-400 ring-slate-200"}`}
          aria-hidden
        >
          {pistolet.numero.slice(0, 3)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-slate-950">
            {pistolet.numero}
            {cuve && <span className="font-normal text-slate-500"> · {NOMS_PRODUITS[cuve.produit]}</span>}
            {!pistolet.actif && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">hors service</span>}
          </p>
          <p className="text-[13px] text-slate-500 tabular-nums">Dernier index : {nombre.format(pistolet.dernier_index)}</p>
        </div>
        <form action={action}>
          <input type="hidden" name="id" value={pistolet.id} />
          <input type="hidden" name="station_id" value={pistolet.station_id} />
          <input type="hidden" name="actif" value={pistolet.actif ? "0" : "1"} />
          <button type="submit" disabled={enCours} className={boutonSecondaire}>
            {pistolet.actif ? "Mettre hors service" : "Remettre en service"}
          </button>
        </form>
      </div>
      <Message etat={etat} />
    </li>
  );
}
