import type { Metadata } from "next";
import { exigerRole } from "@/lib/membre";
import { donneesVendeur } from "@/lib/tableau";
import { BarresEcart, Colonnes } from "@/components/graphiques";
import { Carte, EnTete, GrilleTuiles, Section, Tuile, ecartTexte, francs, litres } from "@/components/tableau";
import { nombreDe } from "@/lib/formats";

export const metadata: Metadata = { title: "Mon service" };

const PERIODES = { matin: "Matin", soir: "Soir", nuit: "Nuit" } as const;

// Interface du vendeur : SES services seulement (la RLS ne lui rend que les siens).
export default async function MonService() {
  const { membre } = await exigerRole(["vendeur"], "/mon-service");
  const d = await donneesVendeur();
  const j = d.aujourdhui;
  const enCours = j.services.some((s) => s.statut === "en_cours");

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-4 py-5 sm:px-6 sm:py-6">
      <EnTete titre="Mon service" sousTitre={`${membre.nom_complet} · ${membre.matricule}`} />

      <Section titre="Aujourd’hui">
        <GrilleTuiles>
          <Tuile
            libelle="Litres vendus"
            valeur={litres(j.litres)}
            detail={j.services.length === 0 ? "pas de service aujourd’hui" : enCours ? "service en cours" : "caisse rendue"}
            principal
          />
          <Tuile libelle="À remettre" valeur={francs(j.attendu)} detail="selon les index et le prix" />
          <Tuile libelle="Remis" valeur={francs(j.encaisse)} />
          <Tuile
            libelle="Écart de caisse"
            valeur={ecartTexte(j.ecartCaisse, francs)}
            etat={j.services.length === 0 ? "neutre" : j.ecartCaisse === 0 ? "bon" : "alerte"}
            detail={j.services.length === 0 ? undefined : j.ecartCaisse === 0 ? "caisse juste" : "à expliquer au chef de site"}
          />
        </GrilleTuiles>
        {j.services.some((s) => s.prixManquant) && (
          <p className="text-xs text-ecart">▲ Un prix manque pour un produit : le montant à remettre est incomplet.</p>
        )}
      </Section>

      <Section titre="Les 7 derniers jours">
        <GrilleTuiles>
          <Tuile libelle="Litres vendus" valeur={litres(d.semaine.litres)} detail={nombreDe(d.semaine.services, "service")} />
          <Tuile libelle="Remis" valeur={francs(d.semaine.encaisse)} />
          <Tuile
            libelle="Écart cumulé"
            valeur={ecartTexte(d.semaine.ecartCaisse, francs)}
            etat={d.semaine.services === 0 ? "neutre" : d.semaine.ecartCaisse === 0 ? "bon" : "alerte"}
          />
          <Tuile
            libelle="Services avec écart"
            valeur={`${d.semaine.servicesAvecEcart} / ${d.semaine.services}`}
            etat={d.semaine.servicesAvecEcart === 0 ? "bon" : "alerte"}
            detail={d.semaine.servicesAvecEcart === 0 ? "aucun écart" : "à surveiller"}
          />
        </GrilleTuiles>

        <div className="grid gap-3 sm:grid-cols-2">
          <Carte titre="Litres vendus par jour" sousTitre="Touchez une colonne pour le détail">
            <Colonnes
              titre="Litres vendus par jour"
              points={d.parJour.map((p) => ({ cle: p.date, libelle: p.libelle, court: p.court, valeur: p.litres }))}
              format="litres"
            />
          </Carte>
          <Carte titre="Écart de caisse par jour" sousTitre="En rouge vers le haut : il manque. En bleu vers le bas : surplus.">
            <Colonnes
              titre="Écart de caisse par jour"
              points={d.parJour.map((p) => ({ cle: p.date, libelle: p.libelle, court: p.court, valeur: p.ecartCaisse }))}
              format="ecartFrancs"
              polarite
            />
          </Carte>
        </div>

        <Carte titre="Mes services de la semaine">
          <BarresEcart
            vide="Aucun service sur les 7 derniers jours."
            format="ecartFrancs"
            lignes={d.services.map((s, i) => ({
              cle: `${s.date}-${s.periode}-${i}`,
              nom: new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${s.date}T12:00:00Z`)),
              detail: `${PERIODES[s.periode]} · ${litres(s.litres)}`,
              valeur: s.ecartCaisse,
            }))}
          />
        </Carte>
      </Section>
    </main>
  );
}
