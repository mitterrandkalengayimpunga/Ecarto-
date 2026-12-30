"use client";

import { useState } from "react";
import { CheckCircle2, Fuel, Wallet } from "lucide-react";
import { boutonPrincipal, boutonSecondaire, champ } from "@/components/styles";
import { enregistrerEncaissements, enregistrerIndex, rendreCaisse } from "@/lib/terrain/actions";
import { litresReleve, resumeService } from "@/lib/terrain/calculs";
import { NOMS_MOYENS, NOMS_PRODUITS } from "@/lib/terrain/libelles";
import type { DonneesTerrain, PosteTerrain } from "@/lib/terrain/modele";
import type { MoyenPaiement } from "@/lib/types";
import { francs, litres } from "@/lib/formats";
import { ApercuPhoto, Bloc, BoutonPhoto, lireNombre, nombreFr, Pastille, titrePoste } from "./commun";

const MOYENS = Object.keys(NOMS_MOYENS) as MoyenPaiement[];

// Écran du pompiste : index et photos de ses pistolets, puis sa caisse.
// Tout marche sans réseau : les saisies partent dès que le réseau revient.
export function SaisieVendeur({ d }: { d: DonneesTerrain }) {
  const moi = d.membre.id;
  const postes = d.postes.filter(
    (p) => d.affectations.some((a) => a.poste_id === p.id && a.vendeur_id === moi) || d.services.some((s) => s.poste_id === p.id && s.vendeur_id === moi),
  );
  const ouverts = postes.filter((p) => {
    const s = d.services.find((x) => x.poste_id === p.id && x.vendeur_id === moi);
    return p.statut === "ouvert" && s?.statut !== "caisse_rendue";
  });
  const termines = postes.filter((p) => !ouverts.includes(p));

  return (
    <div className="flex flex-col gap-5">
      {ouverts.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
          <Fuel className="mx-auto size-8 text-slate-400" strokeWidth={1.5} aria-hidden />
          <p className="mt-3 font-semibold text-slate-900">Aucun pistolet ne vous est affecté pour l’instant</p>
          <p className="mt-1 text-sm text-slate-600">Demandez à votre chef de site de vous affecter, puis ouvrez cette page avec du réseau une fois.</p>
        </div>
      )}
      {ouverts.map((p) => (
        <PosteVendeur key={p.id} d={d} poste={p} />
      ))}
      {termines.map((p) => (
        <Recapitulatif key={p.id} d={d} poste={p} />
      ))}
    </div>
  );
}

function PosteVendeur({ d, poste }: { d: DonneesTerrain; poste: PosteTerrain }) {
  const moi = d.membre.id;
  const service = d.services.find((s) => s.poste_id === poste.id && s.vendeur_id === moi);
  const mesPistolets = d.affectations
    .filter((a) => a.poste_id === poste.id && a.vendeur_id === moi)
    .map((a) => d.pistolets.find((p) => p.id === a.pistolet_id))
    .filter((p) => p !== undefined);
  const releves = service ? d.releves.filter((r) => r.service_id === service.id) : [];
  const complets = mesPistolets.every((p) => {
    const r = releves.find((x) => x.pistolet_id === p.id);
    return r && r.index_fin !== null && r.photo_debut && r.photo_fin;
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 px-1">
        <h2 className="text-lg font-semibold text-slate-950">{titrePoste(poste)}</h2>
        <Pastille ton={service ? "ambre" : "gris"}>{service ? "service en cours" : "pas commencé"}</Pastille>
      </div>
      {mesPistolets.map((p) => (
        <CartePistolet key={p.id} d={d} posteId={poste.id} pistoletId={p.id} />
      ))}
      <Caisse d={d} poste={poste} serviceId={service?.id ?? null} complets={complets && mesPistolets.length > 0} />
    </div>
  );
}

function CartePistolet({ d, posteId, pistoletId }: { d: DonneesTerrain; posteId: string; pistoletId: string }) {
  const pistolet = d.pistolets.find((p) => p.id === pistoletId)!;
  const cuve = d.cuves.find((c) => c.id === pistolet.cuve_id);
  const service = d.services.find((s) => s.poste_id === posteId && s.vendeur_id === d.membre.id);
  const releve = service ? d.releves.find((r) => r.service_id === service.id && r.pistolet_id === pistoletId) : undefined;
  const vendus = releve ? litresReleve(releve.index_debut, releve.index_fin, pistolet.index_max, releve.remise_zero) : null;

  return (
    <Bloc
      titre={`Pistolet ${pistolet.numero}`}
      sousTitre={cuve ? NOMS_PRODUITS[cuve.produit] : undefined}
      action={vendus !== null ? <Pastille ton="vert">{litres(vendus)}</Pastille> : undefined}
    >
      <div className="flex flex-col gap-4">
        <SaisieIndex
          titre="Index de début"
          valeur={releve?.index_debut ?? null}
          photo={releve?.photo_debut ?? null}
          suggestion={pistolet.dernier_index}
          onEnregistrer={(v, ph) => enregistrerIndex(d, posteId, pistoletId, "debut", v, ph)}
        />
        {releve && (
          <SaisieIndex
            titre="Index de fin"
            valeur={releve.index_fin}
            photo={releve.photo_fin}
            minimum={releve.remise_zero ? undefined : releve.index_debut}
            note={releve.remise_zero ? "Passage à zéro du compteur signalé par le chef de site." : undefined}
            onEnregistrer={(v, ph) => enregistrerIndex(d, posteId, pistoletId, "fin", v, ph)}
          />
        )}
      </div>
    </Bloc>
  );
}

function SaisieIndex({
  titre,
  valeur,
  photo,
  suggestion,
  minimum,
  note,
  onEnregistrer,
}: {
  titre: string;
  valeur: number | null;
  photo: string | null;
  suggestion?: number;
  minimum?: number;
  note?: string;
  onEnregistrer: (v: number, photo: Blob | null) => Promise<void>;
}) {
  const [modif, setModif] = useState(valeur === null);
  const [texte, setTexte] = useState((valeur ?? suggestion ?? "").toString().replace(".", ","));
  const [nouvellePhoto, setNouvellePhoto] = useState<Blob | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  if (!modif && valeur !== null) {
    return (
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-slate-500">{titre}</p>
          <p className="text-lg font-semibold text-slate-950 tabular-nums">{nombreFr.format(valeur)}</p>
        </div>
        <ApercuPhoto chemin={photo} />
        <button type="button" className={boutonSecondaire} onClick={() => setModif(true)}>
          Corriger
        </button>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const v = lireNombre(texte);
        if (v === null) return setErreur("Écrivez l’index affiché sur la pompe.");
        if (minimum !== undefined && v < minimum)
          return setErreur(
            "L’index de fin est plus petit que celui du début. Si le compteur est repassé à zéro, demandez au chef de site de le signaler, puis recommencez avec du réseau.",
          );
        if (!nouvellePhoto && !photo) return setErreur("Prenez la photo du compteur.");
        setErreur(null);
        setEnvoi(true);
        await onEnregistrer(v, nouvellePhoto);
        setEnvoi(false);
        setNouvellePhoto(null);
        setModif(false);
      }}
    >
      <label className="text-xs font-medium text-slate-500" htmlFor={`index-${titre}`}>
        {titre}
      </label>
      <input
        id={`index-${titre}`}
        inputMode="decimal"
        autoComplete="off"
        value={texte}
        onChange={(e) => setTexte(e.target.value)}
        className={`${champ} text-lg font-semibold tabular-nums`}
        placeholder="Index du compteur"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <BoutonPhoto photo={nouvellePhoto} onPhoto={setNouvellePhoto} />
        <button type="submit" disabled={envoi} className={boutonPrincipal}>
          {envoi ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>
      {note && <p className="text-xs font-medium text-amber-700">{note}</p>}
      {photo && !nouvellePhoto && <p className="text-xs text-slate-500">La photo déjà prise est gardée si vous n’en reprenez pas.</p>}
      {erreur && (
        <p role="alert" className="text-[13px] font-medium text-ecart">
          {erreur}
        </p>
      )}
    </form>
  );
}

function Caisse({ d, poste, serviceId, complets }: { d: DonneesTerrain; poste: PosteTerrain; serviceId: string | null; complets: boolean }) {
  const existants = serviceId ? d.encaissements.filter((e) => e.service_id === serviceId) : [];
  const [montants, setMontants] = useState<Record<MoyenPaiement, string>>(() =>
    Object.fromEntries(MOYENS.map((m) => [m, String(existants.find((e) => e.moyen === m)?.montant ?? "")])) as Record<MoyenPaiement, string>,
  );
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  if (!serviceId) return null;
  const resume = resumeService(d, serviceId, poste.date_poste);
  const saisis = MOYENS.reduce((s, m) => s + (lireNombre(montants[m]) ?? 0), 0);

  function lire(): Partial<Record<MoyenPaiement, number>> | null {
    const r: Partial<Record<MoyenPaiement, number>> = {};
    for (const m of MOYENS) {
      const v = lireNombre(montants[m]);
      if (montants[m].trim() && (v === null || !Number.isInteger(v))) {
        setErreur(`Montant « ${NOMS_MOYENS[m]} » : un nombre entier de francs.`);
        return null;
      }
      const avant = existants.find((e) => e.moyen === m)?.montant;
      if (v !== null && v !== avant) r[m] = v;
      if (v === null && avant !== undefined) r[m] = 0;
    }
    setErreur(null);
    return r;
  }

  return (
    <Bloc titre="Ma caisse" sousTitre="Montants encaissés pendant le service">
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          {MOYENS.map((m) => (
            <label key={m} className="flex flex-col gap-1 text-xs font-medium text-slate-600">
              {NOMS_MOYENS[m]}
              <input
                inputMode="numeric"
                value={montants[m]}
                onChange={(e) => setMontants({ ...montants, [m]: e.target.value })}
                placeholder="0"
                className={`${champ} tabular-nums`}
              />
            </label>
          ))}
        </div>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-xl bg-slate-50 p-3 text-sm">
          <dt className="text-slate-600">Litres vendus</dt>
          <dd className="text-right font-medium tabular-nums">{litres(resume.litres)}</dd>
          <dt className="text-slate-600">À remettre</dt>
          <dd className="text-right font-semibold tabular-nums">{francs(resume.attendu)}</dd>
          <dt className="text-slate-600">Déclaré</dt>
          <dd className="text-right font-medium tabular-nums">{francs(saisis)}</dd>
          <dt className="text-slate-600">Écart</dt>
          <dd className={`text-right font-semibold tabular-nums ${resume.attendu - saisis === 0 ? "text-juste" : "text-ecart"}`}>{francs(resume.attendu - saisis)}</dd>
        </dl>
        {resume.prixManquant && <p className="text-xs font-medium text-amber-700">Un prix du litre manque : le montant à remettre est incomplet.</p>}
        {!complets && <p className="text-xs text-slate-500">Pour rendre la caisse : index de fin et deux photos pour chaque pistolet.</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={envoi}
            className={boutonSecondaire}
            onClick={async () => {
              const r = lire();
              if (!r) return;
              setEnvoi(true);
              if (Object.keys(r).length) await enregistrerEncaissements(d, serviceId, r);
              setEnvoi(false);
            }}
          >
            <Wallet size={15} strokeWidth={1.75} aria-hidden />
            Enregistrer
          </button>
          <button
            type="button"
            disabled={envoi || !complets}
            className={boutonPrincipal}
            onClick={async () => {
              const r = lire();
              if (!r) return;
              if (!confirm(`Rendre la caisse ? Déclaré : ${francs(saisis)}. Après, plus rien ne se modifie.`)) return;
              setEnvoi(true);
              if (Object.keys(r).length) await enregistrerEncaissements(d, serviceId, r);
              await rendreCaisse(serviceId);
              setEnvoi(false);
            }}
          >
            <CheckCircle2 size={16} strokeWidth={2} aria-hidden />
            Rendre ma caisse
          </button>
        </div>
        {erreur && (
          <p role="alert" className="text-[13px] font-medium text-ecart">
            {erreur}
          </p>
        )}
      </div>
    </Bloc>
  );
}

function Recapitulatif({ d, poste }: { d: DonneesTerrain; poste: PosteTerrain }) {
  const service = d.services.find((s) => s.poste_id === poste.id && s.vendeur_id === d.membre.id);
  if (!service) return null;
  const r = resumeService(d, service.id, poste.date_poste);
  return (
    <Bloc titre={titrePoste(poste)} sousTitre="Récapitulatif" action={<Pastille ton="vert">caisse rendue</Pastille>}>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
        <dt className="text-slate-600">Litres vendus</dt>
        <dd className="text-right font-medium tabular-nums">{litres(r.litres)}</dd>
        <dt className="text-slate-600">À remettre</dt>
        <dd className="text-right font-medium tabular-nums">{francs(r.attendu)}</dd>
        <dt className="text-slate-600">Remis</dt>
        <dd className="text-right font-medium tabular-nums">{francs(r.encaisse)}</dd>
        <dt className="text-slate-600">Écart</dt>
        <dd className={`text-right font-semibold tabular-nums ${r.ecart === 0 ? "text-juste" : "text-ecart"}`}>{francs(r.ecart)}</dd>
      </dl>
    </Bloc>
  );
}
