import "server-only";

// Envoi d'e-mails par Resend. La clé reste côté serveur (RESEND_API_KEY),
// jamais dans le navigateur, le code ou la conversation.
// L'expéditeur (EMAIL_EXPEDITEUR) doit appartenir à un domaine vérifié dans Resend.

export function emailConfigure(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_EXPEDITEUR);
}

// Expéditeur de test de Resend : sans domaine vérifié, il ne peut écrire
// qu'à l'adresse du compte Resend lui-même (suffisant pour les alertes au
// propriétaire, pas pour écrire aux clients).
export const EXPEDITEUR_TEST = "Ecarto <onboarding@resend.dev>";

export async function envoyerEmail(message: {
  a: string[];
  sujet: string;
  html: string;
  texte: string;
  de?: string;
}): Promise<void> {
  const cle = process.env.RESEND_API_KEY;
  const expediteur = message.de ?? process.env.EMAIL_EXPEDITEUR;
  if (!cle || !expediteur) throw new Error("RESEND_API_KEY ou EMAIL_EXPEDITEUR manque.");

  const reponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${cle}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: expediteur,
      to: message.a,
      subject: message.sujet,
      html: message.html,
      text: message.texte,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!reponse.ok) {
    // Le corps de l'erreur Resend ne contient pas la clé.
    throw new Error(`Resend a refusé l’envoi (${reponse.status}) : ${(await reponse.text()).slice(0, 300)}`);
  }
}
