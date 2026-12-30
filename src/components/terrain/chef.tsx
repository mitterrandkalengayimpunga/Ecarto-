"use client";

import { useState } from "react";
import { Lock, Plus, RotateCcw, Truck } from "lucide-react";
import { boutonPrincipal, boutonSecondaire, champ } from "@/components/styles";
import { affecter, ajouterLivraison, aujourdhui, cloturer, ouvrirPoste, saisirJauge, signalerRemiseZero } from "@/lib/terrain/actions";
import { litresDuBareme, resumeService } from "@/lib/terrain/calculs";
import { NOMS_PERIODES, NOMS_PRODUITS } from "@/lib/terrain/libelles";
import type { CuveTerrain, DonneesTerrain, PosteTerrain } from "@/lib/terrain/modele";
import type { MomentJauge, PeriodePoste } from "@/lib/types";
import { francs, litres } from "@/lib/formats";
import { Bloc, lireNombre, nombreFr, Pastille, titrePoste } from "./commun";

// Écran du chef de site : ouvrir le poste, affecter les pompistes, saisir
// les jauges et les livraisons, suivre les caisses, clôturer. Sans réseau aussi.
export function SaisieChef({ d }: { d: DonneesTerrain }) {
  const ouverts = d.postes.filter((p) => p.statut === "ouvert");
  const clotures = d.postes.filter((p) => p.statut === "cloture");

  if (d.cuves.length === 0 || d.pistolets.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
        <p className="font-semibold text-slate-900">La station n’est pas encore réglée</p>
        <p className="mt-1 text-sm text-slate-600">La direction doit d’abord enregistrer les cuves et les pistolets (page Stations).</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <OuvrirPoste d={d} replie={ouverts.length > 0} />
      {ouverts.map((p) => (
        <PosteChef key={p.id} d={d} poste={p} />
      ))}
      {clotures.length > 0 && (
        <Bloc titre="Postes clôturés" sousTitre="Hier et aujourd’hui">
          <ul className="divide-y divide-slate-100 text-sm">
            {clotures.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2">
                <span>{titrePoste(p)}</span>
                <Pastille ton="vert">clôturé</Pastille>
              </li>
            ))}
          </ul>
        </Bloc>
      )}
    </div>
  );
}

function OuvrirPoste({ d, replie }: { d: DonneesTerrain; replie: boolean }) {
  const [ouvert, setOuvert] = useState(!replie);
  const [date, setDate] = useState(aujourdhui);
  const [periode, setPeriode] = useState<PeriodePoste>("matin");
  const [erreur, setErreur] = useState<string | null>(null);
  if (!ouvert) {
    return (
      <button type="button" className={`${boutonSecondaire} w-fit`} onClick={() => setOuvert(true)}>
        <Plus size={15} strokeWidth={1.75} aria-hidden />
        Ouvrir un autre poste
      </button>
    );
  }
  return (
    <Bloc titre="Ouvrir un poste" sousTitre={d.stationNom ?? undefined}>
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (d.postes.some((p) => p.date_poste === date && p.periode === periode)) {
            return setErreur("Ce poste existe déjà.");
          }
          setErreur(null);
          await ouvrirPoste(d, date, periode);
          setOuvert(false);
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            Date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={champ} required />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            Période
            <select value={periode} onChange={(e) => setPeriode(e.target.value as PeriodePoste)} className={champ}>
              {Object.entries(NOMS_PERIODES).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="submit" className={boutonPrincipal}>
          Ouvrir le poste
        </button>
        {erreur && <p className="text-[13px] font-medium text-ecart">{erreur}</p>}
      </form>
    </Bloc>
  );
}

function PosteChef({ d, poste }: { d: DonneesTerrain; poste: PosteTerrain }) {
  const services = d.services.filter((s) => s.poste_id === poste.id);
  const vendeursAffectes = [...new Set(d.affectations.filter((a) => a.poste_id === poste.id).map((a) => a.vendeur_id))];
  const caissesOuvertes = vendeursAffectes.filter((v) => services.find((s) => s.vendeur_id === v)?.statut !== "caisse_rendue");
  const jaugesManquantes = d.cuves.filter((c) => d.jauges.filter((j) => j.poste_id === poste.id && j.cuve_id === c.id).length < 2);
  const bloquants = [
    ...(vendeursAffectes.length === 0 ? ["aucun pompiste affecté"] : []),
    ...(caissesOuvertes.length ? [`${caissesOuvertes.length} caisse${caissesOuvertes.length > 1 ? "s" : ""} pas encore rendue${caissesOuvertes.length > 1 ? "s" : ""}`] : []),
    ...(jaugesManquantes.length ? [`jauge manquante : ${jaugesManquantes.map((c) => c.nom || NOMS_PRODUITS[c.produit]).join(", ")}`] : []),
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 px-1">
        <h2 className="text-lg font-semibold text-slate-950">{titrePoste(poste)}</h2>
        <Pastille ton="ambre">ouvert</Pastille>
      </div>

      <Bloc titre="Pompistes et pistolets" sousTitre="Qui sert à quelle pompe">
        {d.vendeurs.length === 0 ? (
          <p className="text-sm text-slate-500">Aucun pompiste actif dans cette station.</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {d.pistolets
              .filter((p) => p.actif)
              .map((p) => {
                const a = d.affectations.find((x) => x.poste_id === poste.id && x.pistolet_id === p.id);
                const cuve = d.cuves.find((c) => c.id === p.cuve_id);
                const verrou = a && services.find((s) => s.vendeur_id === a.vendeur_id)?.statut === "caisse_rendue";
                return (
                  <li key={p.id} className="flex items-center gap-3">
                    <span className="w-16 shrink-0">
                      <span className="block font-semibold text-slate-950">{p.numero}</span>
                      <span className="block text-xs text-slate-500">{cuve ? NOMS_PRODUITS[cuve.produit] : ""}</span>
                    </span>
                    <select
                      value={a?.vendeur_id ?? ""}
                      disabled={verrou}
                      onChange={(e) => affecter(d, poste.id, p.id, e.target.value || null)}
                      className={champ}
                      aria-label={`Pompiste du pistolet ${p.numero}`}
                    >
                      <option value="">Personne</option>
                      {d.vendeurs.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.nom_complet} ({v.matricule})
                        </option>
                      ))}
                    </select>
                  </li>
                );
              })}
          </ul>
        )}
      </Bloc>

      <Bloc titre="Jauge des cuves" sousTitre="Hauteur mesurée en cm, à l’ouverture et à la fermeture">
        <div className="flex flex-col gap-4">
          {d.cuves.map((c) => (
            <div key={c.id} className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-slate-900">
                {c.nom || "Cuve"} · {NOMS_PRODUITS[c.produit]}
              </p>
              <div className="grid grid-cols-2 gap-3">
                <ChampJauge d={d} poste={poste} cuve={c} moment="ouverture" />
                <ChampJauge d={d} poste={poste} cuve={c} moment="fermeture" />
              </div>
            </div>
          ))}
        </div>
      </Bloc>

      <Livraisons d={d} poste={poste} />

      <Bloc titre="Caisses des pompistes">
        {vendeursAffectes.length === 0 ? (
          <p className="text-sm text-slate-500">Affectez d’abord les pompistes.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {vendeursAffectes.map((v) => {
              const vendeur = d.vendeurs.find((x) => x.id === v);
              const s = services.find((x) => x.vendeur_id === v);
              const r = s ? resumeService(d, s.id, poste.date_poste) : null;
              return (
                <li key={v} className="flex flex-col gap-2 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-950">{vendeur?.nom_complet ?? "Pompiste"}</p>
                    {r && (
                      <p className="text-xs text-slate-500 tabular-nums">
                        {litres(r.litres)} · remis {francs(r.encaisse)}
                      </p>
                    )}
                  </div>
                  {!s ? (
                    <Pastille ton="gris">pas commencé</Pastille>
                  ) : s.statut === "en_cours" ? (
                    <Pastille ton="ambre">en cours</Pastille>
                  ) : r && r.ecart !== 0 ? (
                    <Pastille ton={r.ecart > 0 ? "rouge" : "bleu"}>écart {francs(r.ecart)}</Pastille>
                  ) : (
                    <Pastille ton="vert">caisse juste</Pastille>
                  )}
                  </div>
                  {s && s.statut === "en_cours" && <PassagesAZero d={d} serviceId={s.id} />}
                </li>
              );
            })}
          </ul>
        )}
      </Bloc>

      <Bloc titre="Clôturer le poste" sousTitre="Après la clôture, plus rien ne se modifie">
        {bloquants.length > 0 && (
          <ul className="mb-3 list-disc pl-5 text-sm text-slate-600">
            {bloquants.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        )}
        <button
          type="button"
          disabled={bloquants.length > 0}
          className={`${boutonPrincipal} w-full`}
          onClick={async () => {
            if (confirm(`Clôturer le poste « ${titrePoste(poste)} » ?`)) await cloturer(poste.id);
          }}
        >
          <Lock size={16} strokeWidth={1.75} aria-hidden />
          Clôturer le poste
        </button>
      </Bloc>
    </div>
  );
}

function ChampJauge({ d, poste, cuve, moment }: { d: DonneesTerrain; poste: PosteTerrain; cuve: CuveTerrain; moment: MomentJauge }) {
  const jauge = d.jauges.find((j) => j.poste_id === poste.id && j.cuve_id === cuve.id && j.moment === moment);
  const [texte, setTexte] = useState(jauge ? String(jauge.mesure_cm) : "");
  const [erreur, setErreur] = useState<string | null>(null);
  const cm = lireNombre(texte);
  const apercu = cm !== null ? litresDuBareme(cuve.bareme, cm) : null;
  const change = cm !== null && cm !== jauge?.mesure_cm;

  return (
    <form
      className="flex flex-col gap-1"
      onSubmit={async (e) => {
        e.preventDefault();
        if (cm === null) return setErreur("Hauteur en cm.");
        if (apercu === null) return setErreur("Hors du barème de la cuve.");
        if (apercu > cuve.capacite_litres) return setErreur("Plus que la capacité de la cuve.");
        setErreur(null);
        await saisirJauge(d, poste.id, cuve.id, moment, cm, apercu);
      }}
    >
      <label className="text-xs font-medium text-slate-600">
        {moment === "ouverture" ? "Ouverture" : "Fermeture"}
        <div className="mt-1 flex gap-1.5">
          <input inputMode="decimal" value={texte} onChange={(e) => setTexte(e.target.value)} placeholder="cm" className={`${champ} tabular-nums`} />
          <button type="submit" disabled={!change} className={`${boutonSecondaire} h-11 shrink-0 sm:h-10`}>
            OK
          </button>
        </div>
      </label>
      <p className="text-xs text-slate-500 tabular-nums">
        {apercu !== null ? `≈ ${nombreFr.format(apercu)} L` : " "}
        {jauge && !change && <span className="ml-1 text-emerald-700">· enregistrée</span>}
      </p>
      {erreur && <p className="text-xs font-medium text-ecart">{erreur}</p>}
    </form>
  );
}

function Livraisons({ d, poste }: { d: DonneesTerrain; poste: PosteTerrain }) {
  const liste = d.livraisons.filter((l) => l.poste_id === poste.id);
  const [cuveId, setCuveId] = useState(d.cuves[0]?.id ?? "");
  const [quantite, setQuantite] = useState("");
  const [bon, setBon] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  return (
    <Bloc titre="Livraisons" sousTitre="Carburant reçu pendant le poste">
      {liste.length > 0 && (
        <ul className="mb-3 divide-y divide-slate-100 text-sm">
          {liste.map((l) => {
            const c = d.cuves.find((x) => x.id === l.cuve_id);
            return (
              <li key={l.id} className="flex justify-between py-2">
                <span>
                  {c ? `${c.nom || "Cuve"} · ${NOMS_PRODUITS[c.produit]}` : "Cuve"} · bon {l.numero_bon}
                </span>
                <span className="font-medium tabular-nums">{litres(l.litres)}</span>
              </li>
            );
          })}
        </ul>
      )}
      <form
        className="flex flex-col gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const q = lireNombre(quantite);
          if (!q || q <= 0) return setErreur("Quantité livrée en litres.");
          if (!bon.trim()) return setErreur("Numéro du bon de livraison.");
          setErreur(null);
          await ajouterLivraison(d, poste.id, cuveId, q, bon.trim().slice(0, 40));
          setQuantite("");
          setBon("");
        }}
      >
        <select value={cuveId} onChange={(e) => setCuveId(e.target.value)} className={champ} aria-label="Cuve livrée">
          {d.cuves.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nom || "Cuve"} · {NOMS_PRODUITS[c.produit]}
            </option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <input inputMode="decimal" value={quantite} onChange={(e) => setQuantite(e.target.value)} placeholder="Litres" className={champ} aria-label="Litres livrés" />
          <input value={bon} onChange={(e) => setBon(e.target.value)} placeholder="N° du bon" className={champ} aria-label="Numéro du bon" />
        </div>
        <button type="submit" className={boutonSecondaire}>
          <Truck size={15} strokeWidth={1.75} aria-hidden />
          Ajouter la livraison
        </button>
        {erreur && <p className="text-xs font-medium text-ecart">{erreur}</p>}
      </form>
    </Bloc>
  );
}

// Compteur repassé à zéro pendant le service : seul le chef de site le
// signale (règle de la base). Le pompiste peut ensuite saisir un index de
// fin plus petit que celui du début.
function PassagesAZero({ d, serviceId }: { d: DonneesTerrain; serviceId: string }) {
  const releves = d.releves.filter((r) => r.service_id === serviceId);
  if (releves.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {releves.map((r) => {
        const p = d.pistolets.find((x) => x.id === r.pistolet_id);
        if (!p) return null;
        if (r.remise_zero) {
          return (
            <li key={r.id}>
              <Pastille ton="ambre">{p.numero} : passage à zéro signalé</Pastille>
            </li>
          );
        }
        if (!p.index_max) return null;
        return (
          <li key={r.id}>
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              onClick={async () => {
                if (confirm(`Le compteur du pistolet ${p.numero} est-il repassé à zéro pendant ce service ?`)) await signalerRemiseZero(d, r.id);
              }}
            >
              <RotateCcw size={13} strokeWidth={1.75} aria-hidden />
              {p.numero} : compteur repassé à zéro ?
            </button>
          </li>
        );
      })}
    </ul>
  );
}
