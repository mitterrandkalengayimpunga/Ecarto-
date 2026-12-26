import "server-only";

import { createHmac, randomInt } from "node:crypto";

// Comptes des pompistes (migration 0007). Ils n'ont pas d'e-mail : Supabase
// Auth reçoit une adresse technique, construite à partir du code de
// l'entreprise et du matricule, qui ne reçoit jamais de courrier (aucun
// envoi n'est fait vers elle : compte confirmé à la création).

// Ne jamais changer, même avec le domaine ecartotec.com : les comptes existants en dépendent.
const DOMAINE_TECHNIQUE = "pompistes.ecarto.vercel.app";

export const FORMAT_CODE_ENTREPRISE = /^[0-9A-F]{6}$/;
export const FORMAT_MATRICULE = /^[A-Z0-9-]{2,20}$/;
export const FORMAT_CODE_PERSONNEL = /^[0-9]{6}$/;

export function emailPompiste(codeEntreprise: string, matricule: string): string {
  return `${codeEntreprise}.${matricule}@${DOMAINE_TECHNIQUE}`.toLowerCase();
}

// Clé du compteur d'échecs de connexion.
export function identifiantPompiste(codeEntreprise: string, matricule: string): string {
  return `${codeEntreprise}:${matricule}`;
}

// Mot de passe Supabase d'un pompiste, dérivé de son code à 6 chiffres.
// Avec POMPISTE_SECRET (variable serveur, jamais dans le navigateur) :
// HMAC-SHA256 du code entreprise, du matricule et du code. Sans ce secret,
// essayer le million de codes directement contre Supabase Auth (en
// contournant le blocage d'Ecarto) ne donne plus rien.
// Sans la variable, on retombe sur l'ancienne forme (fonctionne, moins sûr).
export function motDePassePompiste(codeEntreprise: string, matricule: string, code: string): string {
  const secret = process.env.POMPISTE_SECRET;
  if (!secret) return ancienMotDePassePompiste(codeEntreprise, code);
  const empreinte = createHmac("sha256", secret)
    .update(`${codeEntreprise.toUpperCase()}:${matricule.toUpperCase()}:${code}`)
    .digest("base64url");
  return `Ecarto2-${empreinte}`;
}

// Forme d'avant la revue de sécurité : sert seulement à faire migrer un
// compte vers la nouvelle forme à sa prochaine connexion réussie.
export function ancienMotDePassePompiste(codeEntreprise: string, code: string): string {
  return `Ecarto-${codeEntreprise}-${code}`;
}

export const secretPompisteConfigure = (): boolean => Boolean(process.env.POMPISTE_SECRET);

// Code provisoire, remis une fois par la direction ; changé à la première connexion.
export function codeProvisoire(): string {
  let code: string;
  do code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  while (codeTropSimple(code));
  return code;
}

// 000000, 111111, 123456, 654321… se devinent en premier.
export function codeTropSimple(code: string): boolean {
  if (/^(\d)\1{5}$/.test(code)) return true;
  const suites = "0123456789012345 9876543210987654";
  return suites.includes(code);
}
