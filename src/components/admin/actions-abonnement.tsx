"use client";

import { useActionState, useRef } from "react";
import { CalendarPlus, CheckCircle2, PauseCircle, Repeat } from "lucide-react";
import {
  activer,
  changerPlan,
  prolonger,
  suspendre,
  type EtatAction,
} from "@/app/admin/actions";
import { FOURNISSEURS } from "@/lib/admin/abonnement";
import { siteConfig } from "@/config/site";

const champ =
  "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-base text-slate-900 shadow-[0_1px_1px_rgba(15,23,42,0.03)] placeholder:text-slate-400 focus:border-marque focus:ring-2 focus:ring-marque/15 focus:outline-none sm:text-sm";

type Props = {
  entreprise: string;
  nom: string;
  plan: string;
  statut: string | null;
  montantSuggereUsd: number;
  compact?: boolean;
};

// Chaque action ouvre une fenêtre qui dit ce qui va se passer, puis
// demande confirmation. Le serveur revérifie tout.
function Fenetre({
  libelle,
  Icone,
  titre,
  explication,
  action,
  confirmer,
  danger,
  principal,
  compact,
  children,
}: {
  libelle: string;
  Icone: typeof CheckCircle2;
  titre: string;
  explication: React.ReactNode;
  action: (e: EtatAction, f: FormData) => Promise<EtatAction>;
  confirmer: string;
  danger?: boolean;
  principal?: boolean;
  compact?: boolean;
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [etat, envoyer, enCours] = useActionState(action, {});
  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-[13px] font-medium shadow-[0_1px_1px_rgba(15,23,42,0.03)] transition-colors ${
          danger
            ? "border-red-200 bg-white text-red-700 hover:bg-red-50"
            : principal
              ? "border-marque bg-marque text-white hover:bg-marque-clair"
              : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
        }`}
      >
        <Icone size={16} strokeWidth={1.75} aria-hidden />
        {compact ? (
          <span className="sr-only sm:not-sr-only">{libelle}</span>
        ) : (
          libelle
        )}
      </button>
      <dialog
        ref={ref}
        className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 p-0 shadow-[0_20px_50px_-12px_rgba(15,23,42,0.25)] backdrop:bg-slate-950/40 backdrop:backdrop-blur-[2px]"
      >
        <form action={envoyer} className="flex flex-col">
          <div className="flex items-start gap-3 border-b border-slate-100 p-5">
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-full ${danger ? "bg-red-50 text-red-700" : "bg-slate-100 text-marque"}`}
            >
              <Icone size={18} strokeWidth={1.75} aria-hidden />
            </span>
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-slate-950">
                {titre}
              </h3>
              <div className="mt-1 text-sm text-slate-600">{explication}</div>
            </div>
          </div>
          <div className="flex flex-col gap-4 p-5">
            {children}
            {etat.erreur && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200"
              >
                {etat.erreur}
              </p>
            )}
            {etat.ok && (
              <p
                role="status"
                className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-200"
              >
                {etat.ok}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3.5">
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {etat.ok ? "Fermer" : "Annuler"}
            </button>
            {!etat.ok && (
              <button
                type="submit"
                disabled={enCours}
                className={`h-10 rounded-lg px-4 text-sm font-semibold text-white disabled:opacity-60 ${danger ? "bg-red-700 hover:bg-red-800" : "bg-marque hover:bg-marque-clair"}`}
              >
                {enCours ? "En cours…" : confirmer}
              </button>
            )}
          </div>
        </form>
      </dialog>
    </>
  );
}

export function ActionsAbonnement({
  entreprise,
  nom,
  plan,
  statut,
  montantSuggereUsd,
  compact,
}: Props) {
  const cache = <input type="hidden" name="entreprise" value={entreprise} />;
  return (
    <div className="flex flex-wrap gap-2">
      <Fenetre
        libelle="Activer 30 jours"
        principal
        Icone={CheckCircle2}
        titre={`Activer 30 jours · ${nom}`}
        explication={
          <>
            Enregistre le paiement reçu, passe l’abonnement à « Actif » et
            ajoute 30 jours (à partir de la fin de la période en cours si elle
            n’est pas finie). L’action est notée au journal avec la référence.
          </>
        }
        action={activer}
        confirmer="Activer"
        compact={compact}
      >
        {cache}
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          Référence du paiement *
          <input
            name="reference"
            required
            minLength={3}
            maxLength={80}
            placeholder="Ex. MP241219.1530.A12345"
            className={`${champ} font-mono uppercase placeholder:font-sans placeholder:normal-case`}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Moyen
            <select
              name="fournisseur"
              required
              defaultValue="mpesa"
              className={champ}
            >
              {Object.entries(FOURNISSEURS).map(([cle, libelle]) => (
                <option key={cle} value={cle}>
                  {libelle}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Montant ($)
            <input
              name="montant"
              type="number"
              min={1}
              step="0.01"
              required
              defaultValue={montantSuggereUsd}
              className={`${champ} tabular-nums`}
            />
          </label>
        </div>
      </Fenetre>

      {statut !== "suspendu" && (
        <Fenetre
          libelle="Prolonger de 30 jours"
          Icone={CalendarPlus}
          titre={`Prolonger de 30 jours · ${nom}`}
          explication="Ajoute 30 jours sans paiement (geste commercial, retard accepté). Le motif est noté au journal."
          action={prolonger}
          confirmer="Prolonger"
          compact={compact}
        >
          {cache}
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Motif *
            <input
              name="motif"
              required
              minLength={3}
              maxLength={300}
              placeholder="Ex. paiement promis le 5"
              className={champ}
            />
          </label>
        </Fenetre>
      )}

      <Fenetre
        libelle="Changer de plan"
        Icone={Repeat}
        titre={`Changer de plan · ${nom}`}
        explication="Le nouveau plan s’applique au prochain paiement. Les dates de l’abonnement ne changent pas."
        action={changerPlan}
        confirmer="Changer"
        compact={compact}
      >
        {cache}
        <select name="plan" defaultValue={plan} className={champ}>
          {siteConfig.plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nom} · {p.prixUsd} $ par station et par mois
            </option>
          ))}
        </select>
      </Fenetre>

      {statut !== "suspendu" && (
        <Fenetre
          libelle="Suspendre"
          Icone={PauseCircle}
          titre={`Suspendre · ${nom}`}
          explication="L’abonnement passe à « Suspendu ». Il ne se réactive qu’avec un nouveau paiement (Activer 30 jours)."
          action={suspendre}
          confirmer="Suspendre"
          danger
          compact={compact}
        >
          {cache}
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Motif *
            <input
              name="motif"
              required
              minLength={3}
              maxLength={300}
              placeholder="Ex. impayé depuis 15 jours"
              className={champ}
            />
          </label>
        </Fenetre>
      )}
    </div>
  );
}
