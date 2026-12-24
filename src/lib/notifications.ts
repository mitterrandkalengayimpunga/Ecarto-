import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { envoyerEmail, EXPEDITEUR_TEST } from "@/lib/email";
import { siteConfig } from "@/config/site";

// Alerte à l'équipe Ecarto quand une entreprise dépose une demande.
// - E-mail (Resend, RESEND_API_KEY) aux admins et opérateurs actifs ; sans
//   EMAIL_EXPEDITEUR, l'expéditeur de test de Resend (qui n'écrit qu'à
//   l'adresse du compte Resend).
// - WhatsApp (facultatif) par CallMeBot : WHATSAPP_ALERTE_TELEPHONE et
//   WHATSAPP_ALERTE_CLE (clé reçue de CallMeBot, serveur uniquement).
// Aucune erreur ne remonte à l'entreprise : l'alerte part après la réponse.

type Demande = {
  raison_sociale: string;
  rccm: string;
  ville: string;
  province: string;
  telephone: string;
  email: string;
  nombre_stations: number;
  dg_nom_complet: string;
  dg_telephone: string;
};

const echapper = (t: string) =>
  t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

async function destinataires(): Promise<string[]> {
  // EMAIL_ALERTES (facultatif) : adresses séparées par des virgules.
  const fixes = (process.env.EMAIL_ALERTES ?? "").split(",").map((e) => e.trim()).filter(Boolean);
  if (fixes.length) return fixes;
  const admin = createAdminClient();
  const [{ data: admins }, { data: operateurs }] = await Promise.all([
    admin.from("admins").select("user_id"),
    admin.from("operateurs").select("user_id").eq("actif", true),
  ]);
  const ids = [...new Set([...(admins ?? []), ...(operateurs ?? [])].map((l) => l.user_id))];
  const emails = await Promise.all(ids.map(async (id) => (await admin.auth.admin.getUserById(id)).data.user?.email));
  return [...new Set(emails.filter((e): e is string => Boolean(e)))];
}

export async function alerterNouvelleDemande(d: Demande, note?: string): Promise<void> {
  const lien = `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://ecarto.vercel.app"}/administration`;
  const lignes: [string, string][] = [
    ["Entreprise", d.raison_sociale],
    ["RCCM", d.rccm],
    ["Siège", `${d.ville} (${d.province})`],
    ["Téléphone", d.telephone],
    ["E-mail (compte)", d.email],
    ["Stations", String(d.nombre_stations)],
    ["Directeur général", `${d.dg_nom_complet} · ${d.dg_telephone}`],
  ];
  const texte = [
    `Nouvelle demande d’inscription sur ${siteConfig.nom}.`,
    ...(note ? ["", `⚠ ${note}`] : []),
    "",
    ...lignes.map(([k, v]) => `${k} : ${v}`),
    "",
    "Vérifiez-la (appel, WhatsApp ou e-mail) puis acceptez-la ou refusez-la :",
    lien,
  ].join("\n");

  const taches: Promise<unknown>[] = [];

  if (process.env.RESEND_API_KEY) {
    taches.push(
      destinataires().then((a) =>
        a.length
          ? envoyerEmail({
              a,
              de: process.env.EMAIL_EXPEDITEUR || EXPEDITEUR_TEST,
              sujet: `${note ? "À vérifier" : "Nouvelle inscription"} : ${d.raison_sociale}`,
              texte,
              html: `<div style="font-family:system-ui,sans-serif;font-size:15px;color:#0f172a">
<p><b>Nouvelle demande d’inscription</b> sur ${siteConfig.nom}.</p>${note ? `<p style="color:#b45309"><b>${echapper(note)}</b></p>` : ""}
<table style="border-collapse:collapse">${lignes
                .map(
                  ([k, v]) =>
                    `<tr><td style="padding:4px 12px 4px 0;color:#64748b">${echapper(k)}</td><td style="padding:4px 0">${echapper(v)}</td></tr>`,
                )
                .join("")}</table>
<p>Vérifiez-la (appel, WhatsApp ou e-mail), puis acceptez-la ou refusez-la :</p>
<p><a href="${echapper(lien)}" style="display:inline-block;background:#0b2545;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Voir la demande</a></p>
</div>`,
            })
          : null,
      ),
    );
  }

  const tel = process.env.WHATSAPP_ALERTE_TELEPHONE;
  const cle = process.env.WHATSAPP_ALERTE_CLE;
  if (tel && cle) {
    const url = new URL("https://api.callmebot.com/whatsapp.php");
    url.searchParams.set("phone", tel.replace(/[^\d+]/g, ""));
    url.searchParams.set("text", texte);
    url.searchParams.set("apikey", cle);
    taches.push(fetch(url, { signal: AbortSignal.timeout(15_000) }));
  }

  const resultats = await Promise.allSettled(taches);
  for (const r of resultats) if (r.status === "rejected") console.error("Alerte nouvelle demande :", String(r.reason).slice(0, 300));
}
