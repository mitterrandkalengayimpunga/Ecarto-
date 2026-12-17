import "server-only";

import { randomInt } from "node:crypto";

// Sans 0/O, 1/l/I : le mot de passe se dicte au téléphone sans erreur.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";

// Mot de passe provisoire (12 caractères), affiché une seule fois à la
// personne qui crée le compte. Il est changé à la première connexion.
export function motDePasseProvisoire(): string {
  let s = "";
  for (let i = 0; i < 12; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
}
