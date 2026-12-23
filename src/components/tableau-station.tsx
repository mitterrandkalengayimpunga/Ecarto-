import type { DonneesStation } from "@/lib/tableau";
import { BarresEcart, Colonnes, PartsProduits } from "@/components/graphiques";
import {
  AlertTriangle,
  Banknote,
  ClipboardCheck,
  Droplets,
  Fuel,
  Wallet,
} from "lucide-react";
import {
  Bilan,
  Carte,
  GrilleTuiles,
  Section,
  Tuile,
  ecartTexte,
  francs,
  litres,
} from "@/components/tableau";
import { accord, nombreDe } from "@/lib/formats";

// Tableau du jour et de la semaine pour le chef de site (sa station) et
// la direction (toutes les stations, avec la comparaison entre stations).
// Les données arrivent déjà limitées par la RLS.
export function TableauStation({
  d,
  direction = false,
}: {
  d: DonneesStation;
  direction?: boolean;
}) {
  const j = d.aujourdhui;
  const aucunPoste = j.postes === 0;
  const points = (champ: "litres" | "ecartCaisse" | "encaisse") =>
    d.parJour.map((p) => ({
      cle: p.date,
      libelle: p.libelle,
      court: p.court,
      valeur: p[champ],
    }));

  const bilan = aucunPoste
    ? null
    : [
        j.ecartCaisse !== 0 && `caisse : ${ecartTexte(j.ecartCaisse, francs)}`,
        j.ecartCuve !== null &&
          j.ecartCuve !== 0 &&
          `cuve : ${ecartTexte(j.ecartCuve, litres)}`,
        j.jaugeManquante && "jauge manquante",
        j.nonClotures > 0 &&
          nombreDe(j.nonClotures, "poste non clôturé", "postes non clôturés"),
        j.alertes > 0 && nombreDe(j.alertes, "alerte"),
      ].filter((x): x is string => Boolean(x));

  return (
    <>
      <Section
        titre="Aujourd’hui"
        description={
          aucunPoste ? "Aucun poste ouvert pour l’instant." : undefined
        }
      >
        <Bilan points={bilan} />
        <GrilleTuiles>
          <Tuile
            libelle="Litres vendus"
            valeur={litres(j.litres)}
            detail={
              aucunPoste ? "aucun poste ouvert" : nombreDe(j.postes, "poste")
            }
            principal
            Icone={Fuel}
          />
          <Tuile
            libelle="Encaissé"
            valeur={francs(j.encaisse)}
            detail={`attendu ${francs(j.attendu)}`}
            principal
            Icone={Wallet}
          />
          <Tuile
            libelle="Écart de caisse"
            valeur={ecartTexte(j.ecartCaisse, francs)}
            etat={
              aucunPoste ? "neutre" : j.ecartCaisse === 0 ? "bon" : "alerte"
            }
            detail={
              aucunPoste
                ? undefined
                : j.ecartCaisse === 0
                  ? "toutes les caisses sont justes"
                  : "voir les vendeurs"
            }
            Icone={Banknote}
          />
          <Tuile
            libelle="Écart de cuve"
            valeur={
              j.ecartCuve === null ? "—" : ecartTexte(j.ecartCuve, litres)
            }
            etat={
              j.ecartCuve === null
                ? "neutre"
                : j.jaugeManquante || j.ecartCuve !== 0
                  ? "alerte"
                  : "bon"
            }
            detail={
              j.jaugeManquante
                ? "jauge manquante sur un poste"
                : j.ecartCuve === 0
                  ? "cuves justes"
                  : undefined
            }
            Icone={Droplets}
          />
        </GrilleTuiles>
        <div className="grid gap-2.5 lg:grid-cols-2 lg:gap-3">
          <Carte titre="Ventes du jour par produit">
            <PartsProduits parts={j.produits} format="litres" />
          </Carte>
          <div className="grid grid-cols-2 gap-2.5 lg:gap-3">
            <Tuile
              libelle="Postes non clôturés"
              valeur={String(j.nonClotures)}
              etat={
                aucunPoste ? "neutre" : j.nonClotures === 0 ? "bon" : "alerte"
              }
              detail={
                aucunPoste
                  ? undefined
                  : j.nonClotures === 0
                    ? "tout est clôturé"
                    : "à clôturer ce soir"
              }
              Icone={ClipboardCheck}
            />
            <Tuile
              libelle="Alertes"
              valeur={String(j.alertes)}
              etat={aucunPoste ? "neutre" : j.alertes === 0 ? "bon" : "alerte"}
              detail={
                aucunPoste
                  ? undefined
                  : j.alertes === 0
                    ? "aucune alerte"
                    : "écart au-delà du seuil"
              }
              Icone={AlertTriangle}
            />
          </div>
        </div>
      </Section>

      <Section
        titre="Les 7 derniers jours"
        description="Aujourd’hui compris, mis à jour en direct"
      >
        <GrilleTuiles>
          <Tuile
            libelle="Litres vendus"
            valeur={litres(d.semaine.litres)}
            detail={nombreDe(d.semaine.postes, "poste")}
            Icone={Fuel}
          />
          <Tuile
            libelle="Encaissé"
            valeur={francs(d.semaine.encaisse)}
            detail={`attendu ${francs(d.semaine.attendu)}`}
            Icone={Wallet}
          />
          <Tuile
            libelle="Écart de caisse cumulé"
            valeur={ecartTexte(d.semaine.ecartCaisse, francs)}
            etat={
              d.semaine.postes === 0
                ? "neutre"
                : d.semaine.ecartCaisse === 0
                  ? "bon"
                  : "alerte"
            }
            detail={
              d.semaine.postes === 0
                ? undefined
                : d.semaine.ecartCaisse === 0
                  ? "caisses justes"
                  : "voir les vendeurs"
            }
            Icone={Banknote}
          />
          <Tuile
            libelle="Écart de cuve cumulé"
            valeur={ecartTexte(d.semaine.ecartCuve, litres)}
            etat={
              d.semaine.postes === 0
                ? "neutre"
                : d.semaine.ecartCuve === 0
                  ? "bon"
                  : "alerte"
            }
            detail={nombreDe(d.semaine.alertes, "alerte")}
            Icone={Droplets}
          />
        </GrilleTuiles>

        <div className="grid gap-2.5 md:grid-cols-2 lg:gap-3">
          <Carte
            titre="Litres vendus par jour"
            sousTitre="Touchez une colonne pour le détail"
          >
            <Colonnes
              titre="Litres vendus par jour"
              points={points("litres")}
              format="litres"
            />
          </Carte>
          <Carte titre="Encaissé par jour">
            <Colonnes
              titre="Encaissé par jour"
              points={points("encaisse")}
              format="francs"
            />
          </Carte>
          <Carte
            titre="Écart de caisse par jour"
            sousTitre="En rouge vers le haut : il manque. En bleu vers le bas : surplus."
          >
            <Colonnes
              titre="Écart de caisse par jour"
              points={points("ecartCaisse")}
              format="ecartFrancs"
              polarite
            />
          </Carte>
          <Carte
            titre="Écart de cuve par jour"
            sousTitre="Litres sortis des cuves moins litres vendus. Vide : jauge manquante."
          >
            <Colonnes
              titre="Écart de cuve par jour"
              points={d.parJour.map((p) => ({
                cle: p.date,
                libelle: p.libelle,
                court: p.court,
                valeur: p.ecartCuve,
              }))}
              format="ecartLitres"
              polarite
            />
          </Carte>
        </div>

        <div
          className={`grid gap-2.5 lg:gap-3 ${direction ? "lg:grid-cols-2" : ""}`}
        >
          {direction && (
            <Carte
              titre="Écart de caisse par station"
              sousTitre="Cumul des 7 derniers jours"
            >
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

          <Carte
            titre="Écart de caisse par vendeur"
            sousTitre="Cumul des 7 derniers jours, le plus gros manque en premier"
          >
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
        </div>
      </Section>
    </>
  );
}
