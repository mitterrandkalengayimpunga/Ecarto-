import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, MessageCircle, Phone } from "lucide-react";
import { ActionsAbonnement } from "@/components/admin/actions-abonnement";
import { ListeJournal } from "@/components/admin/journal";
import { BadgeEtat, EnTetePage, EtatVide, Section } from "@/components/admin/ui";
import { chargerClients, chargerJournal, chargerPaiements, chargerUsage } from "@/lib/admin/donnees";
import { exigerAdmin } from "@/lib/admin/porte";
import {
  FOURNISSEURS,
  LIBELLES_STATUT_PAIEMENT,
  date,
  dateEtHeure,
  depuis,
  dollars,
  joursAvant,
  lienWhatsApp,
  montant,
  nomPlan,
  instant,
} from "@/lib/admin/abonnement";
import { LIBELLES_ROLES } from "@/lib/membre";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateMetadata({ params }: PageProps<"/admin/entreprises/[id]">) {
  const { id } = await params;
  const c = UUID.test(id) ? (await chargerClients()).find((x) => x.id === id) : undefined;
  return { title: `${c?.nom ?? "Entreprise"} · Admin` };
}

function Ligne({ libelle, children }: { libelle: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-2 py-1.5 text-sm">
      <dt className="text-slate-500">{libelle}</dt>
      <dd className="min-w-0 break-words text-slate-900">{children}</dd>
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
  const whatsapp = lienWhatsApp(c.directeur?.telephone ?? c.telephone);
  const telephone = c.directeur?.telephone ?? c.telephone;

  return (
    <div className="flex flex-col gap-5">
      <Link href="/admin/entreprises" className="inline-flex w-fit items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft size={18} strokeWidth={1.75} aria-hidden /> Entreprises
      </Link>

      <EnTetePage titre={c.nom} description={[c.sigle, c.ville, c.province].filter(Boolean).join(" · ") || undefined}>
        <BadgeEtat etat={c.etat} />
      </EnTetePage>

      <div className="flex flex-wrap gap-2">
        {whatsapp && (
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-50">
            <MessageCircle size={18} strokeWidth={1.75} aria-hidden /> WhatsApp
          </a>
        )}
        {telephone && (
          <a href={`tel:${telephone.replace(/\s/g, "")}`} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-50">
            <Phone size={18} strokeWidth={1.75} aria-hidden /> Appeler
          </a>
        )}
        {c.email && (
          <a href={`mailto:${c.email}`} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-50">
            <Mail size={18} strokeWidth={1.75} aria-hidden /> E-mail
          </a>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section titre="Identité">
          <dl className="divide-y divide-slate-100">
            <Ligne libelle="RCCM">{c.rccm ?? "—"}</Ligne>
            <Ligne libelle="Compte (e-mail)">{c.email ?? "—"}</Ligne>
            <Ligne libelle="Téléphone">{c.telephone ?? "—"}</Ligne>
            <Ligne libelle="Adresse">{c.adresse ?? "—"}</Ligne>
            <Ligne libelle="Directeur">
              {c.directeur ? `${c.directeur.nom}${c.directeur.telephone ? ` · ${c.directeur.telephone}` : ""}` : "—"}
            </Ligne>
            <Ligne libelle="Inscrite le">{date(c.inscritLe)}</Ligne>
            <Ligne libelle="Dernière connexion">{depuis(c.derniereConnexion, maintenant)}</Ligne>
            <Ligne libelle="Dernière activité">{depuis(c.derniereActivite, maintenant)}</Ligne>
          </dl>
        </Section>

        <Section titre="Abonnement">
          <dl className="divide-y divide-slate-100">
            <Ligne libelle="Plan">{nomPlan(c.plan)}</Ligne>
            <Ligne libelle="État">
              <BadgeEtat etat={c.etat} />
            </Ligne>
            <Ligne libelle={c.statut === "essai" ? "Fin de l'essai" : "Fin de période"}>
              <span className="tabular-nums">{date(c.fin)}</span>
              {restant !== null && c.statut !== "suspendu" && (
                <span className="text-slate-500"> · {restant >= 0 ? `dans ${restant}\u00a0j` : `il y a ${-restant}\u00a0j`}</span>
              )}
            </Ligne>
            {c.motifSuspension && <Ligne libelle="Motif de suspension">{c.motifSuspension}</Ligne>}
            <Ligne libelle="Montant mensuel">
              <span className="tabular-nums">{dollars(c.montantMensuelUsd)}</span>
              <span className="text-slate-500"> · {c.stations} station{c.stations > 1 ? "s" : ""}</span>
            </Ligne>
          </dl>
          <div className="mt-4 border-t border-slate-100 pt-4">
            <ActionsAbonnement entreprise={c.id} nom={c.nom} plan={c.plan} statut={c.statut} montantSuggereUsd={c.montantMensuelUsd} />
          </div>
        </Section>
      </div>

      <Section titre="Paiements">
        {paiements.length ? (
          <ul className="flex flex-col divide-y divide-slate-100 text-sm">
            {paiements.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
                <span className="font-medium text-slate-900 tabular-nums">{montant(p.montantCentimes, p.devise)}</span>
                <span className="text-slate-600">{FOURNISSEURS[p.fournisseur as keyof typeof FOURNISSEURS] ?? p.fournisseur}</span>
                <span className="font-mono text-xs text-slate-600">{p.reference}</span>
                <span className="text-slate-600">{LIBELLES_STATUT_PAIEMENT[p.statut] ?? p.statut}</span>
                <span className="text-xs text-slate-500 tabular-nums">{dateEtHeure(p.recuLe)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <EtatVide texte="Aucun paiement enregistré. « Activer 30 jours » enregistre le paiement reçu avec sa référence." />
        )}
      </Section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section titre="Usage d'Ecarto">
          <dl className="divide-y divide-slate-100">
            <Ligne libelle="Postes saisis">
              <span className="tabular-nums">{usage.postes}</span>
              <span className="text-slate-500"> · {usage.postes30} sur 30 jours</span>
            </Ligne>
            <Ligne libelle="Membres actifs">
              {usage.roles.length ? usage.roles.map(([r, n]) => `${n} ${LIBELLES_ROLES[r as keyof typeof LIBELLES_ROLES] ?? r}`).join(", ") : "—"}
            </Ligne>
            <Ligne libelle="Stations">
              {usage.stations.length ? usage.stations.map((s) => s.nom).join(", ") : "Aucune station créée"}
            </Ligne>
          </dl>
        </Section>

        <Section titre="Journal admin">
          {journal.length ? (
            <ListeJournal lignes={journal} avecEntreprise={false} />
          ) : (
            <EtatVide texte="Aucune action admin sur cette entreprise pour l'instant." />
          )}
        </Section>
      </div>
    </div>
  );
}
