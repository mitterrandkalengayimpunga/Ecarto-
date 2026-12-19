import Link from "next/link";
import { Activity, Building2, CreditCard, Wallet } from "lucide-react";
import { Barres, BadgeEtat, CarteChiffre, EnTetePage, EtatVide, Section } from "@/components/admin/ui";
import { chargerClients, chargerJournal, chargerPaiements, compterDemandesEnAttente } from "@/lib/admin/donnees";
import { exigerAdmin } from "@/lib/admin/porte";
import { JOUR, LIBELLES_ACTIONS, dateEtHeure, joursAvant, montant, instant } from "@/lib/admin/abonnement";

export const metadata = { title: "Vue d'ensemble · Admin" };

const debutMois = (d: Date, decalage = 0) => new Date(d.getFullYear(), d.getMonth() + decalage, 1).getTime();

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

  // ---- Chiffres -------------------------------------------------------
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
  const ecart = (a: number, b: number) => (a - b >= 0 ? `+${a - b}` : `${a - b}`);

  // ---- Inscriptions des 30 derniers jours ----------------------------
  const jours = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(maintenant - (29 - i) * JOUR);
    return d.toISOString().slice(0, 10);
  });
  const parJour = new Map(jours.map((j) => [j, 0]));
  for (const c of clients) {
    const j = c.inscritLe.slice(0, 10);
    if (parJour.has(j)) parJour.set(j, (parJour.get(j) ?? 0) + 1);
  }

  // ---- À traiter ------------------------------------------------------
  const essaisFinissants = clients.filter((c) => {
    const j = joursAvant(c.fin, maintenant);
    return c.etat === "essai" && j !== null && j <= 3;
  });
  const aRelancer = clients.filter((c) => {
    const j = joursAvant(c.fin, maintenant);
    return c.etat === "expire" && j !== null && j > -7;
  });
  const aVerifier = paiements.filter((p) => p.statut === "a_verifier");
  const rienATraiter = !essaisFinissants.length && !aRelancer.length && !aVerifier.length && !demandes;

  // ---- Activité récente ----------------------------------------------
  const evenements = [
    ...clients.map((c) => ({ le: c.inscritLe, texte: `Inscription de ${c.nom}`, lien: `/admin/entreprises/${c.id}` })),
    ...paiements.map((p) => ({
      le: p.recuLe,
      texte: `Paiement ${montant(p.montantCentimes, p.devise)} · ${p.entreprise}`,
      lien: `/admin/entreprises/${p.entrepriseId}`,
    })),
    ...journal.map((l) => ({
      le: l.le,
      texte: `${LIBELLES_ACTIONS[l.action] ?? l.action}${l.entreprise ? ` · ${l.entreprise}` : ""}`,
      lien: l.entrepriseId ? `/admin/entreprises/${l.entrepriseId}` : "/admin/journal",
    })),
  ]
    .sort((a, b) => (a.le < b.le ? 1 : -1))
    .slice(0, 10);

  return (
    <div className="flex flex-col gap-6">
      <EnTetePage titre="Vue d'ensemble" description="Les entreprises clientes d'Ecarto, leurs abonnements et l'argent encaissé." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <CarteChiffre
          libelle="Entreprises inscrites"
          valeur={String(clients.length)}
          Icone={Building2}
          variation={`${ecart(nouveaux30, nouveaux30Avant)} sur 30 jours (${nouveaux30} nouvelles)`}
        />
        <CarteChiffre libelle="Actives (7 jours)" valeur={String(actifs7)} Icone={Activity} variation="au moins un membre a utilisé Ecarto" />
        <CarteChiffre libelle="Abonnés payants" valeur={String(payants.length)} Icone={CreditCard} variation={`${clients.filter((c) => c.etat === "essai").length} en essai`} />
        <CarteChiffre
          libelle="Encaissé ce mois-ci"
          valeur={montant(ceMois)}
          Icone={Wallet}
          variation={`mois dernier : ${montant(moisDernier)}`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Section titre="Inscriptions des 30 derniers jours">
          {clients.length ? (
            <Barres valeurs={jours.map((j) => ({ jour: j, n: parJour.get(j) ?? 0 }))} legende="Inscriptions sur 30 jours" />
          ) : (
            <EtatVide
              texte="Aucune entreprise inscrite pour l'instant. Les demandes déposées sur le site arrivent dans « Demandes d'inscription »."
              lien={{ href: "/administration", libelle: "Voir les demandes" }}
            />
          )}
        </Section>

        <Section titre="À traiter">
          {rienATraiter ? (
            <EtatVide texte="Rien à traiter : aucun essai qui finit, aucun abonnement à relancer, aucun paiement à vérifier." />
          ) : (
            <ul className="flex flex-col divide-y divide-slate-100 text-sm">
              {demandes > 0 && (
                <li className="flex items-center justify-between gap-3 py-2">
                  <span>
                    {demandes} demande{demandes > 1 ? "s" : ""} d&apos;inscription en attente
                  </span>
                  <Link href="/administration" className="font-medium text-marque">
                    Traiter
                  </Link>
                </li>
              )}
              {essaisFinissants.map((c) => (
                <li key={`e${c.id}`} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0 truncate">
                    Essai de <strong className="font-medium">{c.nom}</strong> : {(joursAvant(c.fin, maintenant) ?? 0) <= 0 ? "finit aujourd'hui" : `finit dans ${joursAvant(c.fin, maintenant)}\u00a0j`}
                  </span>
                  <Link href={`/admin/entreprises/${c.id}`} className="shrink-0 font-medium text-marque">
                    Ouvrir
                  </Link>
                </li>
              ))}
              {aRelancer.map((c) => (
                <li key={`r${c.id}`} className="flex items-center justify-between gap-3 py-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <BadgeEtat etat="expire" />
                    <span className="min-w-0 truncate">{c.nom} · à relancer</span>
                  </span>
                  <Link href={`/admin/entreprises/${c.id}`} className="shrink-0 font-medium text-marque">
                    Ouvrir
                  </Link>
                </li>
              ))}
              {aVerifier.map((p) => (
                <li key={`p${p.id}`} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0 truncate">
                    Paiement à vérifier : {montant(p.montantCentimes, p.devise)} · {p.entreprise}
                  </span>
                  <Link href="/admin/paiements" className="shrink-0 font-medium text-marque">
                    Voir
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section titre="Activité récente">
        {evenements.length ? (
          <ul className="flex flex-col divide-y divide-slate-100 text-sm">
            {evenements.map((e, i) => (
              <li key={i} className="flex items-center justify-between gap-3 py-2">
                <Link href={e.lien} className="min-w-0 truncate text-slate-800 hover:underline">
                  {e.texte}
                </Link>
                <span className="shrink-0 text-xs text-slate-500 tabular-nums">{dateEtHeure(e.le)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <EtatVide texte="Aucun événement pour l'instant : inscriptions, paiements et actions admin apparaîtront ici." />
        )}
      </Section>
    </div>
  );
}
