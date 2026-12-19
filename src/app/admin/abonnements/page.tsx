import Link from "next/link";
import { ActionsAbonnement } from "@/components/admin/actions-abonnement";
import { BadgeEtat, EnTetePage, EtatVide, Section } from "@/components/admin/ui";
import { chargerClients } from "@/lib/admin/donnees";
import { exigerAdmin } from "@/lib/admin/porte";
import { LIBELLES_ETAT, date, dollars, joursAvant, nomPlan, type EtatAbonnement, instant } from "@/lib/admin/abonnement";

export const metadata = { title: "Abonnements · Admin" };

// Ordre d'affichage : ce qui demande une action d'abord.
const ORDRE: EtatAbonnement[] = ["expire_bientot", "expire", "essai", "suspendu", "actif", "sans"];

export default async function Abonnements({ searchParams }: PageProps<"/admin/abonnements">) {
  await exigerAdmin();
  const { etat } = await searchParams;
  const choisi = (ORDRE as string[]).includes(String(etat)) ? (etat as EtatAbonnement) : null;
  const clients = await chargerClients();
  const maintenant = instant();

  const compte = new Map<EtatAbonnement, number>(ORDRE.map((e) => [e, 0]));
  for (const c of clients) compte.set(c.etat, (compte.get(c.etat) ?? 0) + 1);
  const payants = clients.filter((c) => c.etat === "actif" || c.etat === "expire_bientot");
  const mrr = payants.reduce((s, c) => s + c.montantMensuelUsd, 0);
  const lignes = clients
    .filter((c) => !choisi || c.etat === choisi)
    .sort((a, b) => ORDRE.indexOf(a.etat) - ORDRE.indexOf(b.etat) || (a.fin ?? "9999").localeCompare(b.fin ?? "9999"));

  return (
    <div className="flex flex-col gap-5">
      <EnTetePage titre="Abonnements" description="Essais, abonnements payés et suspensions. Les actions sont notées au journal." />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-600">Revenu mensuel estimé</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">{dollars(mrr)}</p>
          <p className="mt-1 text-xs text-slate-600">
            Estimé : {payants.length} abonnement{payants.length > 1 ? "s" : ""} actif{payants.length > 1 ? "s" : ""} × tarif du plan × stations. Pas un encaissement.
          </p>
        </div>
        {(["essai", "actif"] as const).map((e) => (
          <div key={e} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-600">{LIBELLES_ETAT[e]}</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">{(compte.get(e) ?? 0) + (e === "actif" ? compte.get("expire_bientot") ?? 0 : 0)}</p>
          </div>
        ))}
      </div>

      <nav aria-label="Filtrer par état" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link
          href="/admin/abonnements"
          className={`shrink-0 rounded-full border px-3 py-1.5 text-sm ${!choisi ? "border-marque bg-marque text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}
        >
          Tous <span className="tabular-nums">{clients.length}</span>
        </Link>
        {ORDRE.map((e) => (
          <Link
            key={e}
            href={`/admin/abonnements?etat=${e}`}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-sm ${choisi === e ? "border-marque bg-marque text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}
          >
            {LIBELLES_ETAT[e]} <span className="tabular-nums">{compte.get(e) ?? 0}</span>
          </Link>
        ))}
      </nav>

      <Section titre={choisi ? LIBELLES_ETAT[choisi] : "Tous les abonnements"}>
        {lignes.length ? (
          <ul className="flex flex-col divide-y divide-slate-100">
            {lignes.map((c) => {
              const j = joursAvant(c.fin, maintenant);
              return (
                <li key={c.id} className="flex flex-col gap-3 py-3 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/entreprises/${c.id}`} className="truncate font-medium text-slate-900 hover:underline">
                        {c.nom}
                      </Link>
                      <BadgeEtat etat={c.etat} />
                    </div>
                    <p className="mt-0.5 text-sm text-slate-600 tabular-nums">
                      {nomPlan(c.plan)} · {dollars(c.montantMensuelUsd)}/mois · fin {date(c.fin)}
                      {j !== null && c.statut !== "suspendu" ? ` (${j >= 0 ? `dans ${j}\u00a0j` : `il y a ${-j}\u00a0j`})` : ""}
                    </p>
                    {c.motifSuspension && <p className="text-sm text-slate-600">Motif : {c.motifSuspension}</p>}
                  </div>
                  <ActionsAbonnement entreprise={c.id} nom={c.nom} plan={c.plan} statut={c.statut} montantSuggereUsd={c.montantMensuelUsd} compact />
                </li>
              );
            })}
          </ul>
        ) : (
          <EtatVide texte={clients.length ? "Aucun abonnement dans cet état." : "Aucun abonnement : chaque entreprise acceptée reçoit 14 jours d'essai."} />
        )}
      </Section>
    </div>
  );
}
