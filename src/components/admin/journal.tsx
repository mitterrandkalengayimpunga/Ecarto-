import Link from "next/link";
import type { LigneJournal } from "@/lib/admin/donnees";
import { FOURNISSEURS, LIBELLES_ACTIONS, date, dateEtHeure, montant, nomPlan } from "@/lib/admin/abonnement";

// Résumé lisible des détails d'une action admin.
function resume(l: LigneJournal): string {
  const d = l.details;
  const morceaux: string[] = [];
  if (typeof d.reference === "string") morceaux.push(`réf. ${d.reference}`);
  if (typeof d.fournisseur === "string") morceaux.push(FOURNISSEURS[d.fournisseur as keyof typeof FOURNISSEURS] ?? d.fournisseur);
  if (typeof d.montant_centimes === "number") morceaux.push(montant(d.montant_centimes, typeof d.devise === "string" ? d.devise : "USD"));
  if (typeof d.jours === "number") morceaux.push(`+${d.jours}\u00a0j`);
  if (typeof d.apres === "string") morceaux.push(`${typeof d.avant === "string" ? nomPlan(d.avant) : "—"} → ${nomPlan(d.apres)}`);
  const fin = d.fin_periode ?? d.jusqu_au;
  if (typeof fin === "string") morceaux.push(`jusqu'au ${date(fin)}`);
  if (typeof d.motif === "string" && d.motif) morceaux.push(`« ${d.motif} »`);
  return morceaux.join(" · ");
}

export function ListeJournal({ lignes, avecEntreprise = true }: { lignes: LigneJournal[]; avecEntreprise?: boolean }) {
  return (
    <ul className="flex flex-col divide-y divide-slate-100 text-sm">
      {lignes.map((l) => (
        <li key={l.id} className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <p className="text-slate-900">
              <span className="font-medium">{LIBELLES_ACTIONS[l.action] ?? l.action}</span>
              {avecEntreprise && l.entrepriseId && (
                <>
                  {" · "}
                  <Link href={`/admin/entreprises/${l.entrepriseId}`} className="hover:underline">
                    {l.entreprise ?? "entreprise"}
                  </Link>
                </>
              )}
            </p>
            {resume(l) && <p className="break-words text-slate-600">{resume(l)}</p>}
          </div>
          <p className="shrink-0 text-xs text-slate-500 tabular-nums sm:text-right">
            {dateEtHeure(l.le)}
            <br className="hidden sm:block" />
            <span className="sm:hidden"> · </span>
            {l.admin}
          </p>
        </li>
      ))}
    </ul>
  );
}
