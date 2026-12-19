import Link from "next/link";
import { EnTetePage, EtatVide, Section } from "@/components/admin/ui";
import { chargerPaiements } from "@/lib/admin/donnees";
import { exigerAdmin } from "@/lib/admin/porte";
import { FOURNISSEURS, LIBELLES_STATUT_PAIEMENT, dateEtHeure, montant } from "@/lib/admin/abonnement";

export const metadata = { title: "Paiements · Admin" };

const COULEUR_STATUT: Record<string, string> = {
  confirme: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  a_verifier: "bg-amber-50 text-amber-900 ring-amber-200",
  annule: "bg-slate-100 text-slate-700 ring-slate-200",
};

export default async function Paiements() {
  await exigerAdmin();
  const paiements = await chargerPaiements();
  const auj = new Date();
  const debut = (decalage: number) => new Date(auj.getFullYear(), auj.getMonth() + decalage, 1).getTime();
  const total = (de: number, a: number, devise: string) =>
    paiements
      .filter((p) => p.statut === "confirme" && p.devise === devise)
      .filter((p) => {
        const t = new Date(p.recuLe).getTime();
        return t >= de && t < a;
      })
      .reduce((s, p) => s + p.montantCentimes, 0);
  const nomMois = (d: number) => new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(new Date(d));
  const cdfCeMois = total(debut(0), Infinity, "CDF");
  const cdfAvant = total(debut(-1), debut(0), "CDF");

  return (
    <div className="flex flex-col gap-5">
      <EnTetePage titre="Paiements" description="Paiements reçus par M-Pesa, Orange Money, Airtel Money ou virement, saisis à l'activation." />

      <div className="grid grid-cols-2 gap-3">
        {[
          { libelle: `Ce mois-ci (${nomMois(debut(0))})`, usd: total(debut(0), Infinity, "USD"), cdf: cdfCeMois },
          { libelle: `Mois précédent (${nomMois(debut(-1))})`, usd: total(debut(-1), debut(0), "USD"), cdf: cdfAvant },
        ].map((b) => (
          <div key={b.libelle} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-600 first-letter:uppercase">{b.libelle}</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">{montant(b.usd)}</p>
            {b.cdf > 0 && <p className="mt-1 text-xs text-slate-600 tabular-nums">+ {montant(b.cdf, "CDF")}</p>}
            <p className="mt-1 text-xs text-slate-500">paiements confirmés</p>
          </div>
        ))}
      </div>

      <Section titre="Tous les paiements">
        {paiements.length ? (
          <div className="-mx-4 overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="px-4 py-2 font-medium">Reçu le</th>
                  <th className="px-4 py-2 font-medium">Entreprise</th>
                  <th className="px-4 py-2 text-right font-medium">Montant</th>
                  <th className="px-4 py-2 font-medium">Moyen</th>
                  <th className="px-4 py-2 font-medium">Référence</th>
                  <th className="px-4 py-2 font-medium">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paiements.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2 whitespace-nowrap text-slate-600 tabular-nums">{dateEtHeure(p.recuLe)}</td>
                    <td className="max-w-48 truncate px-4 py-2">
                      <Link href={`/admin/entreprises/${p.entrepriseId}`} className="text-slate-900 hover:underline">
                        {p.entreprise}
                      </Link>
                    </td>
                    <td className="px-4 py-2 text-right font-medium whitespace-nowrap text-slate-900 tabular-nums">{montant(p.montantCentimes, p.devise)}</td>
                    <td className="px-4 py-2 whitespace-nowrap text-slate-700">{FOURNISSEURS[p.fournisseur as keyof typeof FOURNISSEURS] ?? p.fournisseur}</td>
                    <td className="px-4 py-2 font-mono text-xs text-slate-700">{p.reference}</td>
                    <td className="px-4 py-2">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${COULEUR_STATUT[p.statut] ?? COULEUR_STATUT.annule}`}>
                        {LIBELLES_STATUT_PAIEMENT[p.statut] ?? p.statut}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EtatVide
            texte="Aucun paiement enregistré. Quand un client paie, ouvrez sa fiche et faites « Activer 30 jours » avec la référence du paiement."
            lien={{ href: "/admin/abonnements", libelle: "Voir les abonnements" }}
          />
        )}
      </Section>
    </div>
  );
}
