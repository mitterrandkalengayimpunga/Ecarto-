import "server-only";

import { randomInt } from "node:crypto";

// Comptes des pompistes (migration 0007). Ils n'ont pas d'e-mail : Supabase
// Auth reçoit une adresse technique, construite à partir du code de
// l'entreprise et du matricule, qui ne reçoit jamais de courrier (aucun
// envoi n'est fait vers elle : compte confirmé à la création).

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

// Le mot de passe Supabase dérivé du code à 6 chiffres. L'enveloppe ne rend
// pas le code plus fort (la protection vient du blocage après 5 échecs) :
// elle évite seulement qu'un réglage de longueur ou de complexité du projet
// Supabase refuse un code de 6 chiffres.
export function motDePassePompiste(codeEntreprise: string, code: string): string {
  return `Ecarto-${codeEntreprise}-${code}`;
}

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
