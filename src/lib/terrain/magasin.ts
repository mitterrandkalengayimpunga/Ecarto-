"use client";

// État de l'écran de saisie, partagé par ses composants : copie locale,
// file d'attente, réseau. Toute saisie est d'abord écrite sur le téléphone
// (IndexedDB), affichée aussitôt, puis envoyée dès que le réseau le permet.
import { useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import * as idb from "./idb";
import type { DonneesTerrain, Operation, OperationEnFile } from "./modele";
import { chargerDepuisServeur } from "./serveur";
import { envoyerOperation } from "./synchro";

export type EtatTerrain = {
  statut: "chargement" | "deconnecte" | "aucun_membre" | "sans_copie" | "pret";
  userId: string | null;
  donnees: DonneesTerrain | null;
  file: OperationEnFile[];
  enLigne: boolean;
  envoiEnCours: boolean;
  sessionExpiree: boolean;
  dernierEnvoi: string | null;
  erreur: string | null;
  // Saisies d'un AUTRE compte gardées sur ce téléphone (téléphone partagé).
  autresComptes: number;
};

const INITIAL: EtatTerrain = {
  statut: "chargement",
  userId: null,
  donnees: null,
  file: [],
  enLigne: true,
  envoiEnCours: false,
  sessionExpiree: false,
  dernierEnvoi: null,
  erreur: null,
  autresComptes: 0,
};

let etat = INITIAL;
const abonnes = new Set<() => void>();
function changer(partiel: Partial<EtatTerrain>) {
  etat = { ...etat, ...partiel };
  abonnes.forEach((f) => f());
}

export function useTerrain(): EtatTerrain {
  return useSyncExternalStore(
    (f) => {
      abonnes.add(f);
      return () => abonnes.delete(f);
    },
    () => etat,
    () => INITIAL,
  );
}

let demarre = false;
let minuterie: ReturnType<typeof setInterval> | null = null;

export async function demarrer() {
  if (demarre) return;
  demarre = true;
  changer({ enLigne: navigator.onLine });
  window.addEventListener("online", () => {
    changer({ enLigne: true });
    void synchroniser();
  });
  window.addEventListener("offline", () => changer({ enLigne: false }));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void synchroniser();
  });
  // Toutes les 30 s : envoi de ce qui attend ; sinon, mise à jour de la
  // copie locale (nouvelle affectation, passage à zéro signalé…).
  minuterie ??= setInterval(() => {
    if (document.visibilityState !== "visible") return;
    if (etat.file.some((o) => !o.refusee)) void synchroniser();
    else void rafraichir();
  }, 30_000);

  // La session est lue sur le téléphone (cookie), sans réseau.
  const { data } = await createClient().auth.getSession();
  const userId = data.session?.user.id ?? null;
  if (!userId) {
    changer({ statut: "deconnecte" });
    return;
  }
  const [donnees, file, autresComptes] = await Promise.all([idb.lireDonnees(userId), idb.lireOperations(userId), idb.compterAutres(userId)]);
  changer({ userId, donnees: donnees ?? null, file, autresComptes, statut: donnees ? "pret" : "chargement" });
  await synchroniser();
  if (!etat.donnees && etat.statut === "chargement") changer({ statut: "sans_copie" });
}

/** Recharge la copie locale depuis le serveur, seulement si rien n'attend d'envoi. */
export async function rafraichir() {
  const userId = etat.userId;
  if (!userId || etat.file.length > 0 || !navigator.onLine) return;
  try {
    const d = await chargerDepuisServeur(userId);
    if (d === "aucun_membre") {
      changer({ statut: "aucun_membre" });
      return;
    }
    await idb.ecrireDonnees(d);
    changer({ donnees: d, statut: "pret", erreur: null, sessionExpiree: false });
  } catch {
    // Réseau coupé pendant le chargement : la copie locale reste utilisée.
    if (!etat.donnees) changer({ statut: "sans_copie" });
  }
}

let envoiEnCours = false;
export async function synchroniser() {
  if (envoiEnCours || !etat.userId) return;
  if (!navigator.onLine) {
    changer({ enLigne: false });
    return;
  }
  envoiEnCours = true;
  let interrompu = false;
  changer({ envoiEnCours: true });
  try {
    for (const op of [...etat.file]) {
      if (op.refusee || op.cle === undefined) continue;
      let issue;
      try {
        issue = await envoyerOperation(op);
      } catch {
        issue = "reseau" as const;
      }
      if (issue === "envoyee") {
        await idb.retirerOperation(op.cle);
        changer({ file: etat.file.filter((o) => o.cle !== op.cle), dernierEnvoi: new Date().toISOString(), sessionExpiree: false });
        continue;
      }
      if (issue === "reseau") {
        interrompu = true;
        break;
      }
      if (issue === "session") {
        interrompu = true;
        changer({ sessionExpiree: true });
        break;
      }
      const refusee = { ...op, refusee: issue.refus };
      await idb.remplacerOperation(refusee);
      changer({ file: etat.file.map((o) => (o.cle === op.cle ? refusee : o)) });
    }
  } finally {
    envoiEnCours = false;
    changer({ envoiEnCours: false });
  }
  // Des saisies ajoutées pendant l'envoi : on continue.
  if (!interrompu && etat.file.some((o) => !o.refusee)) return synchroniser();
  if (etat.file.length === 0) await rafraichir();
}

/**
 * Enregistre une saisie : modifie la copie locale tout de suite, puis met
 * les opérations en file (dans l'ordre) et tente l'envoi.
 */
export async function agir(
  saisies: { libelle: string; operation: Operation }[],
  modifier: (d: DonneesTerrain) => void,
) {
  const { userId, donnees } = etat;
  if (!userId || !donnees) return;
  const copie = structuredClone(donnees);
  modifier(copie);
  await idb.ecrireDonnees(copie);
  const ajoutees: OperationEnFile[] = [];
  for (const s of saisies) {
    const op = { ...s.operation, userId, libelle: s.libelle, creeLe: new Date().toISOString() } as OperationEnFile;
    op.cle = await idb.ajouterOperation(op);
    ajoutees.push(op);
  }
  changer({ donnees: copie, file: [...etat.file, ...ajoutees] });
  void synchroniser();
}

/** Abandonne une saisie refusée par le serveur ; la copie locale est rechargée. */
export async function abandonner(cle: number) {
  await idb.retirerOperation(cle);
  const op = etat.file.find((o) => o.cle === cle);
  if (op?.type === "releve") for (const chemin of op.photos) await idb.retirerPhoto(chemin);
  changer({ file: etat.file.filter((o) => o.cle !== cle) });
  await rafraichir();
}

/** Efface la copie locale (déconnexion). Les saisies en attente sont gardées. */
export async function oublierCopie() {
  if (etat.userId) await idb.effacerDonnees(etat.userId);
}
