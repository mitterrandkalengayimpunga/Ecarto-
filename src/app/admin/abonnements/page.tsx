import Link from "next/link";
import { CreditCard, FlaskConical, TrendingUp } from "lucide-react";
import { ActionsAbonnement } from "@/components/admin/actions-abonnement";
import { BadgeEtat, CarteChiffre, EnTetePage, EtatVide, Initiales, Section } from "@/components/admin/ui";
import { chargerClients } from "@/lib/admin/donnees";
import { exigerAdmin } from "@/lib/admin/porte";
import { LIBELLES_ETAT, POINTS_ETAT, date, dollars, instant, joursAvant, nomPlan, type EtatAbonnement } from "@/lib/admin/abonnement";
import { nombreDe } from "@/lib/formats";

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

  const puce = (actif: boolean) =>
    `inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors ${
      actif ? "border-marque bg-marque text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
    }`;

  return (
    <div className="flex flex-col gap-6">
      <EnTetePage surtitre="Clients" titre="Abonnements" description="Essais, abonnements payés et suspensions. Chaque action est notée au journal." />

      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-3 lg:gap-4">
        <CarteChiffre
          libelle="Revenu mensuel estimé"
          valeur={dollars(mrr)}
          Icone={TrendingUp}
          detail={`${nombreDe(payants.length, "abonnement actif", "abonnements actifs")} × tarif × stations`}
        />
        <CarteChiffre
          libelle="Abonnements actifs"
          valeur={String(payants.length)}
          Icone={CreditCard}
          detail={`dont ${compte.get("expire_bientot") ?? 0} à renouveler bientôt`}
        />
        <CarteChiffre libelle="En essai" valeur={String(compte.get("essai") ?? 0)} Icone={FlaskConical} detail="14 jours offerts à l’inscription" />
      </div>

      <nav aria-label="Filtrer par état" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href="/admin/abonnements" className={puce(!choisi)} aria-current={!choisi ? "page" : undefined}>
          Tous <span className="tabular-nums opacity-70">{clients.length}</span>
        </Link>
        {ORDRE.map((e) => (
          <Link key={e} href={`/admin/abonnements?etat=${e}`} className={puce(choisi === e)} aria-current={choisi === e ? "page" : undefined}>
            <span className={`size-1.5 rounded-full ${POINTS_ETAT[e]}`} aria-hidden />
            {LIBELLES_ETAT[e]} <span className="tabular-nums opacity-70">{compte.get(e) ?? 0}</span>
          </Link>
        ))}
      </nav>

      <Section titre={choisi ? LIBELLES_ETAT[choisi] : "Tous les abonnements"} description="Les plus urgents en premier" sansMarge>
        {lignes.length ? (
          <ul className="divide-y divide-slate-100">
            {lignes.map((c) => {
              const j = joursAvant(c.fin, maintenant);
              const echeance =
                j === null || c.statut === "suspendu"
                  ? ""
                  : j > 0
                    ? ` · dans ${nombreDe(j, "jour")}`
                    : j === 0
                      ? " · aujourd’hui"
                      : ` · il y a ${nombreDe(-j, "jour")}`;
              return (
                <li key={c.id} className="flex flex-col gap-3 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <Initiales nom={c.nom} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/admin/entreprises/${c.id}`} className="truncate font-medium text-slate-900 hover:text-marque">
                          {c.nom}
                        </Link>
                        <BadgeEtat etat={c.etat} />
                      </div>
                      <p className="mt-0.5 text-[13px] text-slate-500 tabular-nums">
                        {nomPlan(c.plan)} · {dollars(c.montantMensuelUsd)}/mois · échéance le {date(c.fin)}
                        {echeance}
                      </p>
                      {c.motifSuspension && <p className="text-[13px] text-slate-600">Motif : {c.motifSuspension}</p>}
                    </div>
                  </div>
                  <ActionsAbonnement entreprise={c.id} nom={c.nom} plan={c.plan} statut={c.statut} montantSuggereUsd={c.montantMensuelUsd} compact />
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="p-4 sm:p-5">
            <EtatVide
              Icone={CreditCard}
              texte={clients.length ? "Aucun abonnement dans cet état." : "Aucun abonnement : chaque entreprise acceptée reçoit 14 jours d’essai."}
            />
          </div>
        )}
      </Section>
    </div>
  );
}
