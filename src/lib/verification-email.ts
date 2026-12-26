import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { emailConfigure, envoyerEmail } from "@/lib/email";

// Vérification de l'e-mail de l'entreprise à l'inscription (migration 0014).
//
// Lien : /verifier-email?d=<id de la demande>&t=<horodatage>.<signature>
// Signature : HMAC-SHA256(POMPISTE_SECRET, contexte + id + e-mail + horodatage).
// Rien n'est stocké : le lien ne vaut que pour cette demande et cette
// adresse, et pendant 7 jours. Sans POMPISTE_SECRET ou sans Resend, aucun
// lien n'est envoyé (la vérification par appel reste possible).

const VALIDITE_MS = 7 * 24 * 3600_000;

function signer(id: string, email: string, horodatage: string, secret: string): string {
  return createHmac("sha256", secret)
    .update(`ecarto:verification-email:${id}:${email.toLowerCase()}:${horodatage}`)
    .digest("base64url");
}

export function verificationPossible(): boolean {
  return Boolean(process.env.POMPISTE_SECRET) && emailConfigure();
}

function adresseSite(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "https://ecartotec.com";
}

export function lienVerification(id: string, email: string): string | null {
  const secret = process.env.POMPISTE_SECRET;
  if (!secret) return null;
  const horodatage = String(Date.now());
  const jeton = `${horodatage}.${signer(id, email, horodatage, secret)}`;
  return `${adresseSite()}/verifier-email?d=${encodeURIComponent(id)}&t=${encodeURIComponent(jeton)}`;
}

export type ResultatJeton = "valide" | "expire" | "invalide";

export function verifierJeton(id: string, email: string, jeton: string): ResultatJeton {
  const secret = process.env.POMPISTE_SECRET;
  if (!secret) return "invalide";
  const [horodatage = "", signature = ""] = jeton.split(".");
  if (!/^\d{13}$/.test(horodatage)) return "invalide";
  const attendu = Buffer.from(signer(id, email, horodatage, secret));
  const recu = Buffer.from(signature);
  if (attendu.length !== recu.length || !timingSafeEqual(attendu, recu)) return "invalide";
  const age = Date.now() - Number(horodatage);
  if (age < 0 || age > VALIDITE_MS) return "expire";
  return "valide";
}

function echapper(t: string): string {
  return t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

// Envoie le lien à l'e-mail de l'entreprise. Ne lève pas d'erreur : un échec
// d'envoi ne doit pas faire échouer la demande (l'équipe peut renvoyer le lien).
export async function envoyerLienVerification(d: { id: string; email: string; raison_sociale: string }): Promise<boolean> {
  if (!verificationPossible()) return false;
  const lien = lienVerification(d.id, d.email);
  if (!lien) return false;
  const entreprise = echapper(d.raison_sociale);
  try {
    await envoyerEmail({
      a: [d.email],
      sujet: "Ecarto : confirmez l’e-mail de votre entreprise",
      texte: [
        `Bonjour,`,
        ``,
        `Nous avons reçu la demande d’inscription de ${d.raison_sociale} sur Ecarto avec cette adresse.`,
        `Pour confirmer qu’elle est bien la vôtre, ouvrez ce lien (valable 7 jours) :`,
        lien,
        ``,
        `L’équipe Ecarto vous appellera ensuite pour vérifier votre RCCM et activer votre compte.`,
        `Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.`,
        ``,
        `L’équipe Ecarto`,
      ].join("\n"),
      html: `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#0f172a;max-width:520px">
<p style="font-size:18px;font-weight:600;color:#0b2545">Confirmez l’e-mail de votre entreprise</p>
<p>Bonjour,</p>
<p>Nous avons reçu la demande d’inscription de <b>${entreprise}</b> sur Ecarto avec cette adresse. Pour confirmer qu’elle est bien la vôtre, cliquez sur le bouton ci-dessous.</p>
<p><a href="${echapper(lien)}" style="display:inline-block;background:#0b2545;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">Confirmer mon e-mail</a></p>
<p style="color:#64748b;font-size:13px">Le lien est valable 7 jours. L’équipe Ecarto vous appellera ensuite pour vérifier votre RCCM et activer votre compte.</p>
<p style="color:#64748b;font-size:13px">Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail : aucun compte ne sera activé.</p>
<p>L’équipe Ecarto</p>
</div>`,
    });
    return true;
  } catch (e) {
    console.error("Lien de vérification non envoyé :", e instanceof Error ? e.message : e);
    return false;
  }
}
