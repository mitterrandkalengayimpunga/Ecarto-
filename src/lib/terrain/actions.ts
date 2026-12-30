"use client";

// Les gestes du terrain. Chacun écrit la copie locale et met en file les
// opérations à envoyer. Les identifiants sont créés ici, sur le téléphone :
// c'est ce qui rend un renvoi sans danger (pas de doublon).
import { agir } from "./magasin";
import { dateKinshasa } from "./dates";
import { garderPhoto } from "./idb";
import type { DonneesTerrain, Operation } from "./modele";
import type { MomentJauge, MoyenPaiement, PeriodePoste } from "@/lib/types";
import { NOMS_MOYENS, NOMS_PERIODES } from "./libelles";

const uuid = () => crypto.randomUUID();
const maintenant = () => new Date().toISOString();

function base(d: DonneesTerrain) {
  return { entreprise_id: d.membre.entreprise_id, station_id: d.membre.station_id ?? "" };
}

// ---------------------------------------------------------------- pompiste

/** Index de début ou de fin d'un pistolet, avec sa photo. Ouvre le service au besoin. */
export async function enregistrerIndex(
  d: DonneesTerrain,
  posteId: string,
  pistoletId: string,
  moment: "debut" | "fin",
  valeur: number,
  photo: Blob | null,
) {
  const saisies: { libelle: string; operation: Operation }[] = [];
  const numero = d.pistolets.find((p) => p.id === pistoletId)?.numero ?? "";

  let service = d.services.find((s) => s.poste_id === posteId && s.vendeur_id === d.membre.id);
  const nouveauService = !service;
  if (!service) {
    service = { id: uuid(), poste_id: posteId, vendeur_id: d.membre.id, statut: "en_cours" };
    saisies.push({
      libelle: "Début du service",
      operation: { type: "service", ligne: { ...base(d), id: service.id, client_uuid: service.id, poste_id: posteId, vendeur_id: d.membre.id, saisi_le: maintenant() } },
    });
  }
  const serviceId = service.id;
  const existant = d.releves.find((r) => r.service_id === serviceId && r.pistolet_id === pistoletId);
  const id = existant?.id ?? uuid();
  const photos: string[] = [];
  let chemin: string | null = null;
  if (photo) {
    chemin = `${d.membre.entreprise_id}/${d.membre.station_id}/${posteId}/${id}-${moment}-${Date.now()}.jpg`;
    await garderPhoto(chemin, photo);
    photos.push(chemin);
  }
  const releve = {
    id,
    client_uuid: existant?.client_uuid ?? id,
    service_id: serviceId,
    pistolet_id: pistoletId,
    index_debut: moment === "debut" ? valeur : (existant?.index_debut ?? valeur),
    index_fin: moment === "fin" ? valeur : (existant?.index_fin ?? null),
    photo_debut: moment === "debut" ? (chemin ?? existant?.photo_debut ?? null) : (existant?.photo_debut ?? null),
    photo_fin: moment === "fin" ? (chemin ?? existant?.photo_fin ?? null) : (existant?.photo_fin ?? null),
  };
  // Le signal de passage à zéro appartient au chef : jamais envoyé par le pompiste.
  const remiseZero = existant?.remise_zero ?? false;
  saisies.push({
    libelle: `Index de ${moment === "debut" ? "début" : "fin"} · ${numero}`,
    operation: { type: "releve", ligne: { ...base(d), ...releve, saisi_le: maintenant() }, photos },
  });

  await agir(saisies, (copie) => {
    if (nouveauService) copie.services.push(service);
    copie.releves = copie.releves.filter((r) => r.id !== id).concat({ ...releve, remise_zero: remiseZero });
  });
}

/** Montants encaissés par moyen de paiement (le dernier envoi remplace le précédent). */
export async function enregistrerEncaissements(d: DonneesTerrain, serviceId: string, montants: Partial<Record<MoyenPaiement, number>>) {
  const saisies: { libelle: string; operation: Operation }[] = [];
  const lignes = (Object.entries(montants) as [MoyenPaiement, number][]).map(([moyen, montant]) => {
    const existant = d.encaissements.find((e) => e.service_id === serviceId && e.moyen === moyen);
    const id = existant?.id ?? uuid();
    const ligne = { id, client_uuid: existant?.client_uuid ?? id, service_id: serviceId, moyen, montant };
    saisies.push({
      libelle: `Encaissé · ${NOMS_MOYENS[moyen]}`,
      operation: { type: "encaissement", ligne: { ...base(d), ...ligne, saisi_le: maintenant() } },
    });
    return ligne;
  });
  await agir(saisies, (copie) => {
    const ids = new Set(lignes.map((l) => l.id));
    copie.encaissements = copie.encaissements.filter((e) => !ids.has(e.id)).concat(lignes);
  });
}

export async function rendreCaisse(serviceId: string) {
  await agir([{ libelle: "Caisse rendue", operation: { type: "remise", ligne: { service_id: serviceId } } }], (copie) => {
    const s = copie.services.find((x) => x.id === serviceId);
    if (s) s.statut = "caisse_rendue";
  });
}

// ----------------------------------------------------------- chef de site

/** Le compteur d'un pistolet est repassé à zéro pendant le service (chef de site seulement). */
export async function signalerRemiseZero(d: DonneesTerrain, releveId: string) {
  const releve = d.releves.find((r) => r.id === releveId);
  const numero = d.pistolets.find((p) => p.id === releve?.pistolet_id)?.numero ?? "";
  await agir([{ libelle: `Passage à zéro · ${numero}`, operation: { type: "remise_zero", ligne: { releve_id: releveId } } }], (copie) => {
    const r = copie.releves.find((x) => x.id === releveId);
    if (r) r.remise_zero = true;
  });
}

export async function ouvrirPoste(d: DonneesTerrain, date: string, periode: PeriodePoste) {
  const id = uuid();
  await agir(
    [
      {
        libelle: `Ouverture du poste · ${NOMS_PERIODES[periode]}`,
        operation: { type: "poste", ligne: { ...base(d), id, client_uuid: id, date_poste: date, periode, saisi_le: maintenant() } },
      },
    ],
    (copie) => {
      copie.postes.unshift({ id, date_poste: date, periode, statut: "ouvert" });
    },
  );
}

export async function affecter(d: DonneesTerrain, posteId: string, pistoletId: string, vendeurId: string | null) {
  const numero = d.pistolets.find((p) => p.id === pistoletId)?.numero ?? "";
  const operation: Operation = vendeurId
    ? { type: "affectation", ligne: { ...base(d), poste_id: posteId, pistolet_id: pistoletId, vendeur_id: vendeurId } }
    : { type: "retrait_affectation", ligne: { poste_id: posteId, pistolet_id: pistoletId } };
  await agir([{ libelle: `Affectation · ${numero}`, operation }], (copie) => {
    copie.affectations = copie.affectations.filter((a) => !(a.poste_id === posteId && a.pistolet_id === pistoletId));
    if (vendeurId) copie.affectations.push({ poste_id: posteId, pistolet_id: pistoletId, vendeur_id: vendeurId });
  });
}

export async function saisirJauge(d: DonneesTerrain, posteId: string, cuveId: string, moment: MomentJauge, mesureCm: number, litres: number) {
  const existant = d.jauges.find((j) => j.poste_id === posteId && j.cuve_id === cuveId && j.moment === moment);
  const id = existant?.id ?? uuid();
  const ligne = { id, client_uuid: existant?.client_uuid ?? id, poste_id: posteId, cuve_id: cuveId, moment, mesure_cm: mesureCm };
  const cuve = d.cuves.find((c) => c.id === cuveId);
  await agir(
    [
      {
        libelle: `Jauge ${moment === "ouverture" ? "d’ouverture" : "de fermeture"} · ${cuve?.nom || "cuve"}`,
        operation: { type: "jauge", ligne: { ...base(d), ...ligne, saisi_le: maintenant() } },
      },
    ],
    (copie) => {
      copie.jauges = copie.jauges.filter((j) => j.id !== id).concat({ ...ligne, litres });
    },
  );
}

export async function ajouterLivraison(d: DonneesTerrain, posteId: string, cuveId: string, litres: number, numeroBon: string) {
  const id = uuid();
  const ligne = { id, client_uuid: id, poste_id: posteId, cuve_id: cuveId, litres, numero_bon: numeroBon };
  await agir(
    [{ libelle: `Livraison · bon ${numeroBon}`, operation: { type: "livraison", ligne: { ...base(d), ...ligne, saisi_le: maintenant() } } }],
    (copie) => {
      copie.livraisons.push(ligne);
    },
  );
}

export async function cloturer(posteId: string) {
  await agir([{ libelle: "Clôture du poste", operation: { type: "cloture", ligne: { poste_id: posteId } } }], (copie) => {
    const p = copie.postes.find((x) => x.id === posteId);
    if (p) p.statut = "cloture";
  });
}

export const aujourdhui = () => dateKinshasa();
