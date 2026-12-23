import type { DonneesStation } from "@/lib/tableau";
import { BarresEcart, Colonnes, PartsProduits } from "@/components/graphiques";
import { Carte, GrilleTuiles, Section, Tuile, ecartTexte, francs, litres } from "@/components/tableau";
import { accord, nombreDe } from "@/lib/formats";

// Tableau du jour et de la semaine pour le chef de site (sa station) et
// la direction (toutes les stations, avec la comparaison entre stations).
// Les données arrivent déjà limitées par la RLS.
export function TableauStation({ d, direction = false }: { d: DonneesStation; direction?: boolean }) {
  const j = d.aujourdhui;
  const aucunPoste = j.postes === 0;
  const points = (champ: "litres" | "ecartCaisse" | "encaisse") =>
    d.parJour.map((p) => ({ cle: p.date, libelle: p.libelle, court: p.court, valeur: p[champ] }));

  return (
    <>
      <Section titre="Aujourd’hui">
        <GrilleTuiles>
          <Tuile
            libelle="Litres vendus"
            valeur={litres(j.litres)}
            detail={aucunPoste ? "aucun poste ouvert" : nombreDe(j.postes, "poste")}
            principal
          />
          <Tuile libelle="Encaissé" valeur={francs(j.encaisse)} detail={`attendu ${francs(j.attendu)}`} />
          <Tuile
            libelle="Écart de caisse"
            valeur={ecartTexte(j.ecartCaisse, francs)}
            etat={aucunPoste ? "neutre" : j.ecartCaisse === 0 ? "bon" : "alerte"}
            detail={aucunPoste ? undefined : j.ecartCaisse === 0 ? "toutes les caisses sont justes" : "voir les vendeurs"}
          />
          <Tuile
            libelle="Écart de cuve"
            valeur={j.ecartCuve === null ? "—" : ecartTexte(j.ecartCuve, litres)}
            etat={j.ecartCuve === null ? "neutre" : j.jaugeManquante || j.ecartCuve !== 0 ? "alerte" : "bon"}
            detail={j.jaugeManquante ? "jauge manquante sur un poste" : j.ecartCuve === 0 ? "cuves justes" : undefined}
          />
        </GrilleTuiles>
        <div className="grid grid-cols-2 gap-2">
          <Tuile
            libelle="Postes non clôturés"
            valeur={String(j.nonClotures)}
            etat={aucunPoste ? "neutre" : j.nonClotures === 0 ? "bon" : "alerte"}
            detail={aucunPoste ? undefined : j.nonClotures === 0 ? "tout est clôturé" : "à clôturer ce soir"}
          />
          <Tuile
            libelle="Alertes (au-delà du seuil)"
            valeur={String(j.alertes)}
            etat={aucunPoste ? "neutre" : j.alertes === 0 ? "bon" : "alerte"}
            detail={aucunPoste ? undefined : j.alertes === 0 ? "aucune alerte" : "écart au-delà du seuil"}
          />
        </div>
        <Carte titre="Ventes du jour par produit">
          <PartsProduits parts={j.produits} format="litres" />
        </Carte>
      </Section>

      <Section titre="Les 7 derniers jours">
        <GrilleTuiles>
          <Tuile libelle="Litres vendus" valeur={litres(d.semaine.litres)} detail={nombreDe(d.semaine.postes, "poste")} />
          <Tuile libelle="Encaissé" valeur={francs(d.semaine.encaisse)} detail={`attendu ${francs(d.semaine.attendu)}`} />
          <Tuile
            libelle="Écart de caisse cumulé"
            valeur={ecartTexte(d.semaine.ecartCaisse, francs)}
            etat={d.semaine.postes === 0 ? "neutre" : d.semaine.ecartCaisse === 0 ? "bon" : "alerte"}
            detail={d.semaine.postes === 0 ? undefined : d.semaine.ecartCaisse === 0 ? "caisses justes" : "voir les vendeurs"}
          />
          <Tuile
            libelle="Écart de cuve cumulé"
            valeur={ecartTexte(d.semaine.ecartCuve, litres)}
            etat={d.semaine.postes === 0 ? "neutre" : d.semaine.ecartCuve === 0 ? "bon" : "alerte"}
            detail={nombreDe(d.semaine.alertes, "alerte")}
          />
        </GrilleTuiles>

        <div className="grid gap-3 sm:grid-cols-2">
          <Carte titre="Litres vendus par jour" sousTitre="Touchez une colonne pour le détail">
            <Colonnes titre="Litres vendus par jour" points={points("litres")} format="litres" />
          </Carte>
          <Carte titre="Encaissé par jour">
            <Colonnes titre="Encaissé par jour" points={points("encaisse")} format="francs" />
          </Carte>
          <Carte titre="Écart de caisse par jour" sousTitre="En rouge vers le haut : il manque. En bleu vers le bas : surplus.">
            <Colonnes titre="Écart de caisse par jour" points={points("ecartCaisse")} format="ecartFrancs" polarite />
          </Carte>
          <Carte titre="Écart de cuve par jour" sousTitre="Litres sortis des cuves moins litres vendus. Vide : jauge manquante.">
            <Colonnes
              titre="Écart de cuve par jour"
              points={d.parJour.map((p) => ({ cle: p.date, libelle: p.libelle, court: p.court, valeur: p.ecartCuve }))}
              format="ecartLitres"
              polarite
            />
          </Carte>
        </div>

        {direction && (
          <Carte titre="Écart de caisse par station" sousTitre="Cumul des 7 derniers jours">
            <BarresEcart
              vide="Aucun poste sur les 7 derniers jours."
              format="ecartFrancs"
              lignes={d.stations.map((s) => ({
                cle: s.id,
                nom: s.nom,
                detail: `${litres(s.litres)} · cuve ${ecartTexte(s.ecartCuve, litres)}${s.alertes ? ` · ${nombreDe(s.alertes, "alerte")}` : ""}`,
                valeur: s.ecartCaisse,
              }))}
            />
          </Carte>
        )}

        <Carte titre="Écart de caisse par vendeur" sousTitre="Cumul des 7 derniers jours, le plus gros manque en premier">
          <BarresEcart
            vide="Aucun service sur les 7 derniers jours."
            format="ecartFrancs"
            lignes={d.vendeurs.map((v) => ({
              cle: v.id,
              nom: v.nom,
              detail: `${direction && v.station ? `${v.station} · ` : ""}${v.servicesAvecEcart}/${v.services} ${accord(v.services, "service")} avec écart`,
              valeur: v.ecartCaisse,
            }))}
          />
        </Carte>
      </Section>
    </>
  );
}
