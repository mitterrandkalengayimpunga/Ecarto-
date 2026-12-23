import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Mail, MessageCircle, Phone, ReceiptText, ScrollText } from "lucide-react";
import { ActionsAbonnement } from "@/components/admin/actions-abonnement";
import { ListeJournal } from "@/components/admin/journal";
import { BadgeEtat, EtatVide, Initiales, Section } from "@/components/admin/ui";
import { boutonSecondaire } from "@/components/admin/styles";
import { chargerClients, chargerJournal, chargerPaiements, chargerUsage } from "@/lib/admin/donnees";
import { exigerAdmin } from "@/lib/admin/porte";
import {
  FOURNISSEURS,
  LIBELLES_STATUT_PAIEMENT,
  date,
  dateEtHeure,
  depuis,
  dollars,
  instant,
  joursAvant,
  lienWhatsApp,
  montant,
  nomPlan,
} from "@/lib/admin/abonnement";
import { nombreDe } from "@/lib/formats";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Rôles accordés en nombre : « 1 chef de site », « 3 chefs de site ».
const ROLES: Record<string, [string, string]> = {
  directeur_general: ["directeur général", "directeurs généraux"],
  directeur_financier: ["directeur financier", "directeurs financiers"],
  comptable: ["comptable général", "comptables généraux"],
  agent_comptable: ["agent comptable", "agents comptables"],
  chef_site: ["chef de site", "chefs de site"],
  vendeur: ["pompiste", "pompistes"],
};

const COULEUR_PAIEMENT: Record<string, string> = {
  confirme: "bg-emerald-50 text-emerald-800 ring-emerald-200/80",
  a_verifier: "bg-amber-50 text-amber-900 ring-amber-200/80",
  annule: "bg-slate-100 text-slate-700 ring-slate-200",
};

export async function generateMetadata({ params }: PageProps<"/admin/entreprises/[id]">) {
  const { id } = await params;
  const c = UUID.test(id) ? (await chargerClients()).find((x) => x.id === id) : undefined;
  return { title: `${c?.nom ?? "Entreprise"} · Admin` };
}

function Ligne({ libelle, children }: { libelle: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-0.5 py-2.5 text-sm min-[420px]:grid-cols-[9rem_1fr] min-[420px]:gap-3">
      <dt className="text-slate-500">{libelle}</dt>
      <dd className="min-w-0 break-words text-slate-900">{children}</dd>
    </div>
  );
}

function Chiffre({ libelle, valeur, detail }: { libelle: string; valeur: React.ReactNode; detail?: string }) {
  return (
    <div className="min-w-0 px-4 py-3 sm:px-5">
      <dt className="text-xs font-medium text-slate-500">{libelle}</dt>
      <dd className="mt-1 truncate text-lg font-semibold tracking-tight text-slate-950 tabular-nums">{valeur}</dd>
      {detail && <dd className="truncate text-xs text-slate-500">{detail}</dd>}
    </div>
  );
}

export default async function FicheEntreprise({ params }: PageProps<"/admin/entreprises/[id]">) {
  await exigerAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const c = (await chargerClients()).find((x) => x.id === id);
  if (!c) notFound();
  const [paiements, journal, usage] = await Promise.all([chargerPaiements(id), chargerJournal(id), chargerUsage(id)]);
  const maintenant = instant();
  const restant = joursAvant(c.fin, maintenant);
  const telephone = c.directeur?.telephone ?? c.telephone;
  const whatsapp = lienWhatsApp(telephone);
  const echeance =
    restant === null || c.statut === "suspendu"
      ? undefined
      : restant > 0
        ? `dans ${nombreDe(restant, "jour")}`
        : restant === 0
          ? "aujourd’hui"
          : `il y a ${nombreDe(-restant, "jour")}`;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/entreprises" className="inline-flex w-fit items-center gap-0.5 text-[13px] font-medium text-slate-500 hover:text-slate-900">
        <ChevronLeft size={16} strokeWidth={1.75} aria-hidden /> Entreprises
      </Link>

      {/* En-tête de la fiche */}
      <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex min-w-0 items-center gap-4">
            <Initiales nom={c.nom} taille="grande" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">{c.nom}</h1>
                <BadgeEtat etat={c.etat} />
              </div>
              <p className="mt-0.5 truncate text-sm text-slate-500">
                {[c.sigle, c.ville, c.province].filter(Boolean).join(" · ") || "—"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={boutonSecondaire}>
                <MessageCircle size={16} strokeWidth={1.75} aria-hidden /> WhatsApp
              </a>
            )}
            {telephone && (
              <a href={`tel:${telephone.replace(/\s/g, "")}`} className={boutonSecondaire}>
                <Phone size={16} strokeWidth={1.75} aria-hidden /> Appeler
              </a>
            )}
            {c.email && (
              <a href={`mailto:${encodeURIComponent(c.email)}`} className={boutonSecondaire}>
                <Mail size={16} strokeWidth={1.75} aria-hidden /> E-mail
              </a>
            )}
          </div>
        </div>
        <dl className="grid grid-cols-2 divide-slate-100 border-t border-slate-100 max-sm:[&>*:nth-child(n+3)]:border-t sm:grid-cols-4 sm:divide-x">
          <Chiffre libelle="Plan" valeur={nomPlan(c.plan)} detail={nombreDe(c.stations, "station")} />
          <Chiffre libelle="Mensuel" valeur={dollars(c.montantMensuelUsd)} detail="estimé" />
          <Chiffre libelle={c.statut === "essai" ? "Fin de l’essai" : "Échéance"} valeur={date(c.fin)} detail={echeance} />
          <Chiffre libelle="Dernière activité" valeur={depuis(c.derniereActivite ?? c.derniereConnexion, maintenant)} />
        </dl>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <Section titre="Identité">
          <dl className="-my-2.5 divide-y divide-slate-100">
            <Ligne libelle="RCCM">
              <span className="font-mono text-[13px]">{c.rccm ?? "—"}</span>
            </Ligne>
            <Ligne libelle="Compte (e-mail)">{c.email ?? "—"}</Ligne>
            <Ligne libelle="Téléphone">{c.telephone ?? "—"}</Ligne>
            <Ligne libelle="Adresse">{c.adresse ?? "—"}</Ligne>
            <Ligne libelle="Directeur général">
              {c.directeur ? (
                <>
                  {c.directeur.nom}
                  {c.directeur.telephone && <span className="text-slate-500"> · {c.directeur.telephone}</span>}
                </>
              ) : (
                "—"
              )}
            </Ligne>
            <Ligne libelle="Inscrite le">{date(c.inscritLe)}</Ligne>
            <Ligne libelle="Dernière connexion">{depuis(c.derniereConnexion, maintenant)}</Ligne>
          </dl>
        </Section>

        <Section titre="Abonnement" description="Chaque action est confirmée puis notée au journal.">
          <dl className="-my-2.5 divide-y divide-slate-100">
            <Ligne libelle="État">
              <BadgeEtat etat={c.etat} />
            </Ligne>
            <Ligne libelle={c.statut === "essai" ? "Fin de l’essai" : "Fin de période"}>
              <span className="tabular-nums">{date(c.fin)}</span>
              {echeance && <span className="text-slate-500"> · {echeance}</span>}
            </Ligne>
            {c.motifSuspension && <Ligne libelle="Motif de suspension">{c.motifSuspension}</Ligne>}
            <Ligne libelle="Montant mensuel">
              <span className="tabular-nums">{dollars(c.montantMensuelUsd)}</span>
              <span className="text-slate-500"> · {nomPlan(c.plan)}, {nombreDe(c.stations, "station")}</span>
            </Ligne>
          </dl>
          <div className="mt-5 border-t border-slate-100 pt-4">
            <ActionsAbonnement entreprise={c.id} nom={c.nom} plan={c.plan} statut={c.statut} montantSuggereUsd={c.montantMensuelUsd} />
          </div>
        </Section>
      </div>

      <Section titre="Paiements" description={paiements.length ? nombreDe(paiements.length, "paiement enregistré", "paiements enregistrés") : undefined} sansMarge>
        {paiements.length ? (
          <ul className="divide-y divide-slate-100">
            {paiements.map((p) => (
              <li key={p.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-sm sm:grid-cols-[7rem_1fr_auto_auto] sm:px-5">
                <span className="font-semibold text-slate-950 tabular-nums">{montant(p.montantCentimes, p.devise)}</span>
                <span className="min-w-0 truncate text-slate-600 max-sm:order-3">
                  {FOURNISSEURS[p.fournisseur as keyof typeof FOURNISSEURS] ?? p.fournisseur} ·{" "}
                  <span className="font-mono text-xs">{p.reference}</span>
                </span>
                <span className={`inline-flex w-fit rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${COULEUR_PAIEMENT[p.statut] ?? COULEUR_PAIEMENT.annule}`}>
                  {LIBELLES_STATUT_PAIEMENT[p.statut] ?? p.statut}
                </span>
                <time dateTime={p.recuLe} className="text-xs text-slate-500 tabular-nums max-sm:order-4 sm:text-right">
                  {dateEtHeure(p.recuLe)}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-4 sm:p-5">
            <EtatVide Icone={ReceiptText} texte="Aucun paiement enregistré. « Activer 30 jours » enregistre le paiement reçu avec sa référence." />
          </div>
        )}
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section titre="Usage d’Ecarto">
          <dl className="-my-2.5 divide-y divide-slate-100">
            <Ligne libelle="Postes saisis">
              <span className="tabular-nums">{usage.postes}</span>
              <span className="text-slate-500"> · {usage.postes30} sur les 30 derniers jours</span>
            </Ligne>
            <Ligne libelle="Membres actifs">
              {usage.roles.length
                ? usage.roles.map(([r, n]) => {
                    const [un, plusieurs] = ROLES[r] ?? [r, r];
                    return nombreDe(n, un, plusieurs);
                  }).join(", ")
                : "—"}
            </Ligne>
            <Ligne libelle="Stations">{usage.stations.length ? usage.stations.map((s) => s.nom).join(", ") : "Aucune station créée"}</Ligne>
          </dl>
        </Section>

        <Section titre="Journal admin" description="Actions de l’équipe Ecarto sur ce compte">
          {journal.length ? (
            <div className="-my-2.5">
              <ListeJournal lignes={journal} avecEntreprise={false} />
            </div>
          ) : (
            <EtatVide Icone={ScrollText} texte="Aucune action admin sur cette entreprise pour l’instant." />
          )}
        </Section>
      </div>
    </div>
  );
}
