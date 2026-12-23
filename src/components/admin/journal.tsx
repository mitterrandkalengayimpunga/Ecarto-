import Link from "next/link";
import { CalendarPlus, CheckCircle2, PauseCircle, Repeat, type LucideIcon } from "lucide-react";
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
  if (typeof fin === "string") morceaux.push(`jusqu’au ${date(fin)}`);
  if (typeof d.motif === "string" && d.motif) morceaux.push(`« ${d.motif} »`);
  return morceaux.join(" · ");
}

const ICONES: Record<string, { Icone: LucideIcon; ton: string }> = {
  activer: { Icone: CheckCircle2, ton: "bg-emerald-50 text-emerald-700" },
  prolonger: { Icone: CalendarPlus, ton: "bg-sky-50 text-sky-700" },
  changer_plan: { Icone: Repeat, ton: "bg-slate-100 text-slate-700" },
  suspendre: { Icone: PauseCircle, ton: "bg-red-50 text-red-700" },
};

export function ListeJournal({ lignes, avecEntreprise = true }: { lignes: LigneJournal[]; avecEntreprise?: boolean }) {
  return (
    <ul className="divide-y divide-slate-100">
      {lignes.map((l) => {
        const { Icone, ton } = ICONES[l.action] ?? { Icone: CheckCircle2, ton: "bg-slate-100 text-slate-700" };
        const texte = resume(l);
        return (
          <li key={l.id} className="flex gap-3 py-3 text-sm">
            <span className={`grid size-8 shrink-0 place-items-center rounded-full ${ton}`}>
              <Icone size={15} strokeWidth={1.75} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="text-slate-900">
                  <span className="font-medium">{LIBELLES_ACTIONS[l.action] ?? l.action}</span>
                  {avecEntreprise && l.entrepriseId && (
                    <>
                      {" · "}
                      <Link href={`/admin/entreprises/${l.entrepriseId}`} className="hover:text-marque hover:underline">
                        {l.entreprise ?? "entreprise"}
                      </Link>
                    </>
                  )}
                </p>
                <time dateTime={l.le} className="text-xs text-slate-500 tabular-nums">
                  {dateEtHeure(l.le)}
                </time>
              </div>
              {texte && <p className="mt-0.5 break-words text-[13px] text-slate-600">{texte}</p>}
              <p className="mt-0.5 truncate text-xs text-slate-400">par {l.admin}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
