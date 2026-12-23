import Link from "next/link";
import { CalendarDays, ReceiptText, Wallet } from "lucide-react";
import { CarteChiffre, EnTetePage, EtatVide, Initiales, Section } from "@/components/admin/ui";
import { enteteTableau } from "@/components/admin/styles";
import { nombreDe } from "@/lib/formats";
import { chargerPaiements } from "@/lib/admin/donnees";
import { exigerAdmin } from "@/lib/admin/porte";
import { FOURNISSEURS, LIBELLES_STATUT_PAIEMENT, dateEtHeure, montant } from "@/lib/admin/abonnement";

export const metadata = { title: "Paiements · Admin" };

const COULEUR_STATUT: Record<string, string> = {
  confirme: "bg-emerald-50 text-emerald-800 ring-emerald-200/80",
  a_verifier: "bg-amber-50 text-amber-900 ring-amber-200/80",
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
    <div className="flex flex-col gap-6">
      <EnTetePage
        surtitre="Clients"
        titre="Paiements"
        description="Paiements reçus par M-Pesa, Orange Money, Airtel Money ou virement, saisis à l’activation d’un abonnement."
      />

      <div className="grid grid-cols-2 gap-3 lg:gap-4">
        {[
          { libelle: `Ce mois-ci · ${nomMois(debut(0))}`, usd: total(debut(0), Infinity, "USD"), cdf: cdfCeMois, Icone: Wallet },
          { libelle: `Mois précédent · ${nomMois(debut(-1))}`, usd: total(debut(-1), debut(0), "USD"), cdf: cdfAvant, Icone: CalendarDays },
        ].map((b) => (
          <CarteChiffre
            key={b.libelle}
            libelle={b.libelle}
            valeur={montant(b.usd)}
            Icone={b.Icone}
            detail={b.cdf > 0 ? `+ ${montant(b.cdf, "CDF")} · paiements confirmés` : "paiements confirmés"}
          />
        ))}
      </div>

      <Section titre="Tous les paiements" description={paiements.length ? nombreDe(paiements.length, "paiement") : undefined} sansMarge>
        {paiements.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <thead className={enteteTableau}>
                <tr>
                  <th className="px-5 py-3 font-semibold">Reçu le</th>
                  <th className="px-4 py-3 font-semibold">Entreprise</th>
                  <th className="px-4 py-3 text-right font-semibold">Montant</th>
                  <th className="px-4 py-3 font-semibold">Moyen</th>
                  <th className="px-4 py-3 font-semibold">Référence</th>
                  <th className="px-5 py-3 font-semibold">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paiements.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3 whitespace-nowrap text-slate-500 tabular-nums">{dateEtHeure(p.recuLe)}</td>
                    <td className="max-w-56 px-4 py-3">
                      <Link href={`/admin/entreprises/${p.entrepriseId}`} className="flex items-center gap-2.5 font-medium text-slate-900 hover:text-marque">
                        <Initiales nom={p.entreprise} />
                        <span className="truncate">{p.entreprise}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold whitespace-nowrap text-slate-950 tabular-nums">{montant(p.montantCentimes, p.devise)}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-700">{FOURNISSEURS[p.fournisseur as keyof typeof FOURNISSEURS] ?? p.fournisseur}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{p.reference}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${COULEUR_STATUT[p.statut] ?? COULEUR_STATUT.annule}`}
                      >
                        {LIBELLES_STATUT_PAIEMENT[p.statut] ?? p.statut}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 sm:p-5">
            <EtatVide
              Icone={ReceiptText}
              texte="Aucun paiement enregistré. Quand un client paie, ouvrez sa fiche et faites « Activer 30 jours » avec la référence du paiement."
              lien={{ href: "/admin/abonnements", libelle: "Voir les abonnements" }}
            />
          </div>
        )}
      </Section>
    </div>
  );
}
