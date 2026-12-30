// Petite base IndexedDB du téléphone (sans bibliothèque).
// - donnees : copie locale par compte (clé : userId) ;
// - operations : file d'attente des saisies, dans l'ordre ;
// - photos : photos compressées en attente d'envoi (clé : chemin de stockage).
import type { DonneesTerrain, OperationEnFile } from "./modele";

const NOM = "ecarto-terrain";
let ouverture: Promise<IDBDatabase> | null = null;

function ouvrir(): Promise<IDBDatabase> {
  ouverture ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(NOM, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      db.createObjectStore("donnees", { keyPath: "userId" });
      db.createObjectStore("operations", { keyPath: "cle", autoIncrement: true });
      db.createObjectStore("photos");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      ouverture = null;
      reject(req.error);
    };
  });
  return ouverture;
}

function attendre<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function magasin(nom: "donnees" | "operations" | "photos", mode: IDBTransactionMode) {
  return (await ouvrir()).transaction(nom, mode).objectStore(nom);
}

export async function lireDonnees(userId: string): Promise<DonneesTerrain | undefined> {
  return attendre((await magasin("donnees", "readonly")).get(userId));
}
export async function ecrireDonnees(d: DonneesTerrain): Promise<void> {
  await attendre((await magasin("donnees", "readwrite")).put(d));
}
export async function effacerDonnees(userId: string): Promise<void> {
  await attendre((await magasin("donnees", "readwrite")).delete(userId));
}

export async function lireOperations(userId: string): Promise<OperationEnFile[]> {
  const toutes = (await attendre((await magasin("operations", "readonly")).getAll())) as OperationEnFile[];
  return toutes.filter((o) => o.userId === userId).sort((a, b) => (a.cle ?? 0) - (b.cle ?? 0));
}
/** Nombre de saisies en attente d'autres comptes (téléphone partagé). */
export async function compterAutres(userId: string): Promise<number> {
  const toutes = (await attendre((await magasin("operations", "readonly")).getAll())) as OperationEnFile[];
  return toutes.filter((o) => o.userId !== userId).length;
}
export async function ajouterOperation(op: OperationEnFile): Promise<number> {
  return Number(await attendre((await magasin("operations", "readwrite")).add(op)));
}
export async function remplacerOperation(op: OperationEnFile): Promise<void> {
  await attendre((await magasin("operations", "readwrite")).put(op));
}
export async function retirerOperation(cle: number): Promise<void> {
  await attendre((await magasin("operations", "readwrite")).delete(cle));
}

export async function garderPhoto(chemin: string, photo: Blob): Promise<void> {
  await attendre((await magasin("photos", "readwrite")).put(photo, chemin));
}
export async function lirePhoto(chemin: string): Promise<Blob | undefined> {
  return attendre((await magasin("photos", "readonly")).get(chemin));
}
export async function retirerPhoto(chemin: string): Promise<void> {
  await attendre((await magasin("photos", "readwrite")).delete(chemin));
}
