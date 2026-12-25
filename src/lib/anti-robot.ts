import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

// Frein aux robots sur les formulaires publics (inscription, contact), sans
// captcha (en plus du champ piège « site_web » contrôlé dans l'action) : un jeton
// signé à l'affichage du formulaire, refusé s'il est faux, s'il a plus de
// 24 heures ou s'il revient en moins de 5 secondes. Un robot qui poste
// directement sans charger la page n'en a pas.
// Signature : POMPISTE_SECRET avec un contexte propre ; sans cette
// variable, le contrôle est sauté.

type Formulaire = "inscription" | "contact";

function signer(formulaire: Formulaire, horodatage: string, secret: string): string {
  return createHmac("sha256", secret).update(`ecarto:formulaire-${formulaire}:${horodatage}`).digest("base64url");
}

export function jetonFormulaire(formulaire: Formulaire = "inscription"): string {
  const secret = process.env.POMPISTE_SECRET;
  const maintenant = String(Date.now());
  return secret ? `${maintenant}.${signer(formulaire, maintenant, secret)}` : "";
}

export function jetonValide(formData: FormData, formulaire: Formulaire = "inscription"): boolean {
  const secret = process.env.POMPISTE_SECRET;
  if (!secret) return true;
  const [horodatage = "", signature = ""] = String(formData.get("jeton") ?? "").split(".");
  const attendu = Buffer.from(signer(formulaire, horodatage, secret));
  const recu = Buffer.from(signature);
  if (attendu.length !== recu.length || !timingSafeEqual(attendu, recu)) return false;
  const age = Date.now() - Number(horodatage);
  return age >= 5_000 && age <= 24 * 3600_000;
}
