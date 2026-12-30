import type { Metadata } from "next";
import { AlertTriangle, Banknote, CalendarDays, CheckCircle2, Clock, Fuel, Wallet } from "lucide-react";
import { exigerRole } from "@/lib/membre";
import { donneesVendeur, type ServiceDuJour } from "@/lib/tableau";
import { Colonnes } from "@/components/graphiques";
import { Carte, EnTete, GrilleTuiles, Section, Tuile, ecartTexte, francs, litres } from "@/components/tableau";
import { nombreDe } from "@/lib/formats";
import { LienSaisie } from "@/components/terrain/lien-saisie";

export const metadata: Metadata = { title: "Mon service" };

const PERIODES = { matin: "Matin", soir: "Soir", nuit: "Nuit" } as const;
const jourCourt = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

// Pastille d'écart : vert si juste, rouge s'il manque, bleu si surplus.
function PastilleEcart({ ecart }: { ecart: number }) {
  const ton =
    ecart === 0
      ? "bg-emerald-50 text-emerald-800 ring-emerald-200/80"
      : ecart > 0
        ? "bg-red-50 text-red-800 ring-red-200/80"
        : "bg-sky-50 text-sky-800 ring-sky-200/80";
  return (
    <span className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap tabular-nums ring-1 ring-inset ${ton}`}>
      {ecartTexte(ecart, francs)}
    </span>
  );
}

function LigneService({ s, avecDate }: { s: ServiceDuJour; avecDate: boolean }) {
  const enCours = s.statut === "en_cours";
  return (
    <li className="flex items-center gap-3 py-3">
      <span
        className={`grid size-9 shrink-0 place-items-center rounded-lg ${enCours ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}
        aria-hidden
      >
        {enCours ? <Clock size={16} strokeWidth={1.75} /> : <CheckCircle2 size={16} strokeWidth={1.75} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-950">
          {avecDate && <span className="first-letter:uppercase">{jourCourt.format(new Date(`${s.date}T12:00:00Z`))} · </span>}
          {PERIODES[s.periode]}
        </p>
        <p className="text-xs text-slate-500 tabular-nums">
          {litres(s.litres)} · {enCours ? "en cours" : `remis ${francs(s.encaisse)}`}
        </p>
      </div>
      {enCours ? (
        <span className="shrink-0 text-xs font-medium text-amber-700">en cours</span>
      ) : (
        <PastilleEcart ecart={s.ecartCaisse} />
      )}
    </li>
  );
}

// Interface du vendeur : SES services seulement (la RLS ne lui rend que les siens).
export default async function MonService() {
  const { membre } = await exigerRole(["vendeur"], "/mon-service");
  const d = await donneesVendeur();
  const j = d.aujourdhui;
  const aucun = j.services.length === 0;
  const enCours = j.services.some((s) => s.statut === "en_cours");
  const prixManquant = j.services.some((s) => s.prixManquant);
  const part = j.attendu > 0 ? Math.min(100, Math.round((j.encaisse / j.attendu) * 100)) : 0;

  const etat = aucun
    ? { texte: "Pas de service aujourd’hui", ton: "bg-slate-100 text-slate-700" }
    : enCours
      ? { texte: "Service en cours", ton: "bg-amber-100 text-amber-900" }
      : j.ecartCaisse === 0
        ? { texte: "Caisse juste", ton: "bg-emerald-100 text-emerald-900" }
        : { texte: "Écart à expliquer", ton: "bg-red-100 text-red-900" };

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-4 py-5 sm:px-6 sm:py-6">
      <EnTete titre="Mon service" sousTitre={`${membre.nom_complet} · Matricule ${membre.matricule}`} />
      <LienSaisie texte="Index, photos et caisse. Marche sans réseau." />

      <Section titre="Aujourd’hui">
        {/* Carte principale : ce que le pompiste doit remettre. */}
        <div className="overflow-hidden rounded-2xl bg-marque text-white shadow-[0_1px_2px_rgba(15,23,42,0.08)]">
          <div className="flex flex-col gap-4 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium text-white/75">À remettre à la caisse</p>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${etat.ton}`}>{etat.texte}</span>
            </div>
            <p className="text-[32px] leading-none font-semibold tracking-tight tabular-nums sm:text-4xl">{francs(j.attendu)}</p>
            {!aucun && (
              <div>
                <div className="h-2 overflow-hidden rounded-full bg-white/15" aria-hidden>
                  <div className={`h-full rounded-full ${part >= 100 ? "bg-emerald-400" : "bg-ambre"}`} style={{ width: `${part}%` }} />
                </div>
                <p className="mt-2 text-sm text-white/80 tabular-nums">
                  Remis : <span className="font-semibold text-white">{francs(j.encaisse)}</span>
                  {j.attendu > 0 && <span> ({part} %)</span>}
                </p>
              </div>
            )}
            <p className="text-xs text-white/60">Calculé à partir de vos index et du prix du jour.</p>
          </div>
          {prixManquant && (
            <p className="flex items-start gap-2 bg-ambre px-5 py-2.5 text-xs font-medium text-marque sm:px-6">
              <AlertTriangle size={14} strokeWidth={2} className="mt-px shrink-0" aria-hidden />
              Un prix manque pour un produit : le montant à remettre est incomplet.
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 lg:gap-3">
          <Tuile
            libelle="Litres vendus"
            valeur={litres(j.litres)}
            detail={aucun ? "pas de service" : nombreDe(j.services.length, "service")}
            Icone={Fuel}
          />
          <Tuile
            libelle="Écart de caisse"
            valeur={enCours || aucun ? "—" : ecartTexte(j.ecartCaisse, francs)}
            etat={aucun || enCours ? "neutre" : j.ecartCaisse === 0 ? "bon" : "alerte"}
            detail={aucun ? undefined : enCours ? "connu à la clôture" : j.ecartCaisse === 0 ? "caisse juste" : "à expliquer au chef de site"}
            Icone={Banknote}
          />
        </div>

        {!aucun && (
          <Carte titre="Mes services du jour">
            <ul className="-my-3 divide-y divide-slate-100">
              {j.services.map((s, i) => (
                <LigneService key={`${s.periode}-${i}`} s={s} avecDate={false} />
              ))}
            </ul>
          </Carte>
        )}
      </Section>

      <Section titre="Les 7 derniers jours" description="Aujourd’hui compris">
        <GrilleTuiles>
          <Tuile libelle="Litres vendus" valeur={litres(d.semaine.litres)} detail={nombreDe(d.semaine.services, "service")} Icone={Fuel} />
          <Tuile libelle="Remis" valeur={francs(d.semaine.encaisse)} detail={`attendu ${francs(d.semaine.attendu)}`} Icone={Wallet} />
          <Tuile
            libelle="Écart cumulé"
            valeur={ecartTexte(d.semaine.ecartCaisse, francs)}
            etat={d.semaine.services === 0 ? "neutre" : d.semaine.ecartCaisse === 0 ? "bon" : "alerte"}
            detail={d.semaine.services === 0 ? undefined : d.semaine.ecartCaisse === 0 ? "caisse juste" : "sur la semaine"}
            Icone={Banknote}
          />
          <Tuile
            libelle="Services avec écart"
            valeur={`${d.semaine.servicesAvecEcart} / ${d.semaine.services}`}
            etat={d.semaine.services === 0 ? "neutre" : d.semaine.servicesAvecEcart === 0 ? "bon" : "alerte"}
            detail={d.semaine.services === 0 ? undefined : d.semaine.servicesAvecEcart === 0 ? "aucun écart" : "à surveiller"}
            Icone={CalendarDays}
          />
        </GrilleTuiles>

        <div className="grid gap-2.5 md:grid-cols-2 lg:gap-3">
          <Carte titre="Litres vendus par jour" sousTitre="Touchez une colonne pour le détail">
            <Colonnes
              titre="Litres vendus par jour"
              points={d.parJour.map((p) => ({ cle: p.date, libelle: p.libelle, court: p.court, valeur: p.litres }))}
              format="litres"
            />
          </Carte>
          <Carte titre="Écart de caisse par jour" sousTitre="En rouge vers le haut : il manque. En bleu vers le bas : surplus.">
            <Colonnes
              titre="Écart de caisse par jour"
              points={d.parJour.map((p) => ({ cle: p.date, libelle: p.libelle, court: p.court, valeur: p.ecartCaisse }))}
              format="ecartFrancs"
              polarite
            />
          </Carte>
        </div>

        <Carte titre="Mes services de la semaine" sousTitre="Le plus récent en premier">
          {d.services.length === 0 ? (
            <p className="text-sm text-slate-500">Aucun service sur les 7 derniers jours.</p>
          ) : (
            <ul className="-my-3 divide-y divide-slate-100">
              {d.services.map((s, i) => (
                <LigneService key={`${s.date}-${s.periode}-${i}`} s={s} avecDate />
              ))}
            </ul>
          )}
        </Carte>
      </Section>
    </main>
  );
}
