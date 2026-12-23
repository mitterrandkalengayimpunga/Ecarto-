import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  Inbox,
  ReceiptText,
  UserPlus,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Barres, CarteChiffre, EnTetePage, EtatVide, LienSection, Section } from "@/components/admin/ui";
import { chargerClients, chargerJournal, chargerPaiements, compterDemandesEnAttente } from "@/lib/admin/donnees";
import { exigerAdmin } from "@/lib/admin/porte";
import { JOUR, LIBELLES_ACTIONS, depuis, instant, joursAvant, montant } from "@/lib/admin/abonnement";
import { nombreDe } from "@/lib/formats";

export const metadata = { title: "Vue d’ensemble · Admin" };

const debutMois = (d: Date, decalage = 0) => new Date(d.getFullYear(), d.getMonth() + decalage, 1).getTime();

// Tendance lisible : « +2 sur 30 j », « −1 sur 30 j », « stable ».
function tendance(maintenant: number, avant: number, suffixe: string) {
  const d = maintenant - avant;
  if (d === 0) return { sens: "stable" as const, texte: `stable ${suffixe}` };
  return { sens: d > 0 ? ("hausse" as const) : ("baisse" as const), texte: `${d > 0 ? "+" : "−"}${Math.abs(d)} ${suffixe}` };
}

type Tache = { cle: string; Icone: LucideIcon; ton: string; titre: React.ReactNode; detail: string; href: string };

export default async function VueEnsemble() {
  await exigerAdmin();
  const [clients, paiements, journal, demandes] = await Promise.all([
    chargerClients(),
    chargerPaiements(),
    chargerJournal(),
    compterDemandesEnAttente(),
  ]);
  const maintenant = instant();
  const aujourdHui = new Date(maintenant);

  // ---- Chiffres clés ----------------------------------------------------
  const il30 = maintenant - 30 * JOUR;
  const nouveaux30 = clients.filter((c) => new Date(c.inscritLe).getTime() >= il30).length;
  const nouveaux30Avant = clients.filter((c) => {
    const t = new Date(c.inscritLe).getTime();
    return t >= il30 - 30 * JOUR && t < il30;
  }).length;
  const actifs7 = clients.filter((c) => {
    const vu = c.derniereActivite ?? c.derniereConnexion;
    return vu && new Date(vu).getTime() >= maintenant - 7 * JOUR;
  }).length;
  const payants = clients.filter((c) => c.etat === "actif" || c.etat === "expire_bientot");
  const enEssai = clients.filter((c) => c.etat === "essai").length;
  const confirmes = paiements.filter((p) => p.statut === "confirme" && p.devise === "USD");
  const encaisse = (debut: number, fin: number) =>
    confirmes
      .filter((p) => {
        const t = new Date(p.recuLe).getTime();
        return t >= debut && t < fin;
      })
      .reduce((s, p) => s + p.montantCentimes, 0);
  const ceMois = encaisse(debutMois(aujourdHui), Infinity);
  const moisDernier = encaisse(debutMois(aujourdHui, -1), debutMois(aujourdHui));
  const tendanceEncaisse =
    moisDernier === 0
      ? undefined
      : {
          sens: ceMois > moisDernier ? ("hausse" as const) : ceMois < moisDernier ? ("baisse" as const) : ("stable" as const),
          texte: `${ceMois >= moisDernier ? "+" : "−"}${Math.round((Math.abs(ceMois - moisDernier) / moisDernier) * 100)}\u00a0%`,
        };

  // ---- Inscriptions des 30 derniers jours -------------------------------
  const jours = Array.from({ length: 30 }, (_, i) => new Date(maintenant - (29 - i) * JOUR).toISOString().slice(0, 10));
  const parJour = new Map(jours.map((j) => [j, 0]));
  for (const c of clients) {
    const j = c.inscritLe.slice(0, 10);
    if (parJour.has(j)) parJour.set(j, (parJour.get(j) ?? 0) + 1);
  }

  // ---- À traiter ---------------------------------------------------------
  const taches: Tache[] = [];
  if (demandes > 0)
    taches.push({
      cle: "demandes",
      Icone: Inbox,
      ton: "bg-sky-50 text-sky-700",
      titre: `${nombreDe(demandes, "demande")} d’inscription en attente`,
      detail: "RCCM à vérifier, compte à activer",
      href: "/administration",
    });
  for (const c of clients) {
    const j = joursAvant(c.fin, maintenant);
    if (c.etat === "essai" && j !== null && j <= 3)
      taches.push({
        cle: `essai-${c.id}`,
        Icone: Clock,
        ton: "bg-amber-50 text-amber-700",
        titre: <>Fin d’essai · {c.nom}</>,
        detail: j <= 0 ? "Se termine aujourd’hui" : `Se termine dans ${nombreDe(j, "jour")}`,
        href: `/admin/entreprises/${c.id}`,
      });
    if (c.etat === "expire" && j !== null && j > -7)
      taches.push({
        cle: `expire-${c.id}`,
        Icone: AlertTriangle,
        ton: "bg-red-50 text-red-700",
        titre: <>Abonnement expiré · {c.nom}</>,
        detail: `Expiré depuis ${nombreDe(-j, "jour")}\u00a0: à relancer`,
        href: `/admin/entreprises/${c.id}`,
      });
  }
  for (const p of paiements.filter((x) => x.statut === "a_verifier"))
    taches.push({
      cle: `paiement-${p.id}`,
      Icone: ReceiptText,
      ton: "bg-emerald-50 text-emerald-700",
      titre: <>Paiement à vérifier · {montant(p.montantCentimes, p.devise)}</>,
      detail: p.entreprise,
      href: "/admin/paiements",
    });

  // ---- Activité récente --------------------------------------------------
  const evenements = [
    ...clients.map((c) => ({
      le: c.inscritLe,
      Icone: UserPlus,
      texte: (
        <>
          Nouvelle entreprise · <strong className="font-medium text-slate-900">{c.nom}</strong>
        </>
      ),
      lien: `/admin/entreprises/${c.id}`,
    })),
    ...paiements.map((p) => ({
      le: p.recuLe,
      Icone: Wallet,
      texte: (
        <>
          Paiement de <strong className="font-medium text-slate-900 tabular-nums">{montant(p.montantCentimes, p.devise)}</strong> · {p.entreprise}
        </>
      ),
      lien: `/admin/entreprises/${p.entrepriseId}`,
    })),
    ...journal.map((l) => ({
      le: l.le,
      Icone: CheckCircle2,
      texte: (
        <>
          {LIBELLES_ACTIONS[l.action] ?? l.action}
          {l.entreprise ? (
            <>
              {" · "}
              <strong className="font-medium text-slate-900">{l.entreprise}</strong>
            </>
          ) : null}
        </>
      ),
      lien: l.entrepriseId ? `/admin/entreprises/${l.entrepriseId}` : "/admin/journal",
    })),
  ]
    .sort((a, b) => (a.le < b.le ? 1 : -1))
    .slice(0, 8);

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <EnTetePage
        surtitre="Vue d’ensemble"
        titre="Bonjour"
        description="Vos entreprises clientes, leurs abonnements et l’argent encaissé, en un coup d’œil."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <CarteChiffre
          libelle="Entreprises inscrites"
          valeur={String(clients.length)}
          Icone={Building2}
          tendance={tendance(nouveaux30, nouveaux30Avant, "sur 30\u00a0j")}
        />
        <CarteChiffre libelle="Actives sur 7 jours" valeur={String(actifs7)} Icone={Activity} detail="au moins un membre connecté" />
        <CarteChiffre libelle="Abonnés payants" valeur={String(payants.length)} Icone={CreditCard} detail={`${nombreDe(enEssai, "entreprise")} en essai`} />
        <CarteChiffre
          libelle="Encaissé ce mois-ci"
          valeur={montant(ceMois)}
          Icone={Wallet}
          tendance={tendanceEncaisse}
          detail={`mois dernier\u00a0: ${montant(moisDernier)}`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:gap-8">
        <Section
          titre="Inscriptions"
          description="30 derniers jours, aujourd’hui en ambre"
          action={<LienSection href="/admin/entreprises">Entreprises</LienSection>}
        >
          {clients.length ? (
            <Barres valeurs={jours.map((j) => ({ jour: j, n: parJour.get(j) ?? 0 }))} legende="Inscriptions sur 30 jours" />
          ) : (
            <EtatVide
              Icone={Building2}
              texte="Aucune entreprise inscrite pour l’instant. Les demandes déposées sur le site arrivent dans « Demandes d’inscription »."
              lien={{ href: "/administration", libelle: "Voir les demandes" }}
            />
          )}
        </Section>

        <Section
          titre="À traiter"
          description={taches.length ? `${nombreDe(taches.length, "point")} demandant votre attention` : "Tout est à jour"}
          sansMarge
        >
          {taches.length ? (
            <ul className="divide-y divide-slate-100">
              {taches.map((t) => (
                <li key={t.cle}>
                  <Link href={t.href} className="group flex items-center gap-3 px-4 py-3 hover:bg-slate-50 sm:px-5">
                    <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${t.ton}`}>
                      <t.Icone size={16} strokeWidth={1.75} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-900">{t.titre}</span>
                      <span className="block truncate text-[13px] text-slate-500">{t.detail}</span>
                    </span>
                    <ChevronRight size={16} strokeWidth={1.75} aria-hidden className="shrink-0 text-slate-300 group-hover:text-slate-500" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4 sm:p-5">
              <EtatVide Icone={CheckCircle2} texte="Rien à traiter : aucun essai qui se termine, aucun abonnement à relancer, aucun paiement à vérifier." />
            </div>
          )}
        </Section>
      </div>

      <Section
        titre="Activité récente"
        description="Inscriptions, paiements et actions admin"
        action={<LienSection href="/admin/journal">Journal</LienSection>}
        sansMarge
      >
        {evenements.length ? (
          <ol className="divide-y divide-slate-100">
            {evenements.map((e, i) => (
              <li key={i}>
                <Link href={e.lien} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 sm:px-5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-50 text-slate-500 ring-1 ring-slate-200/70">
                    <e.Icone size={15} strokeWidth={1.75} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm text-slate-600">{e.texte}</span>
                  <time dateTime={e.le} className="shrink-0 text-xs text-slate-500 tabular-nums">
                    {depuis(e.le, maintenant)}
                  </time>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <div className="p-4 sm:p-5">
            <EtatVide Icone={Activity} texte="Aucun événement pour l’instant : inscriptions, paiements et actions admin apparaîtront ici." />
          </div>
        )}
      </Section>
    </div>
  );
}
