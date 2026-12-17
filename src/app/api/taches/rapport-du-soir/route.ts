import { timingSafeEqual } from "node:crypto";
import { createAdminClient, cleSecreteConfiguree } from "@/lib/supabase/admin";
import { emailConfigure, envoyerEmail } from "@/lib/email";
import {
  aujourdhuiAKinshasa,
  construireRapport,
  rapportHtml,
  rapportTexte,
  sujetRapport,
} from "@/lib/rapport";

// Tâche planifiée Vercel (vercel.json → crons) : chaque soir, envoie par
// e-mail à la direction de chaque entreprise le rapport de la journée.
// Vercel appelle cette adresse avec « Authorization: Bearer <CRON_SECRET> ».
// Sans ce secret, la route refuse tout : personne ne peut déclencher un envoi.

export const maxDuration = 60;

// Qui reçoit le rapport (rôles de la direction).
const ROLES_DESTINATAIRES = ["directeur_general", "directeur_financier"] as const;

function autorise(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const recu = Buffer.from(request.headers.get("authorization") ?? "");
  const attendu = Buffer.from(`Bearer ${secret}`);
  return recu.length === attendu.length && timingSafeEqual(recu, attendu);
}

type Resultat = { entreprise: string; statut: "envoye" | "deja_traite" | "echec"; detail?: string };

export async function GET(request: Request) {
  if (!autorise(request)) return new Response("Non autorisé", { status: 401 });
  if (!cleSecreteConfiguree() || !emailConfigure()) {
    return Response.json({ erreur: "Serveur non configuré (clé Supabase ou Resend absente)." }, { status: 500 });
  }

  // Date du rapport : aujourd'hui à Kinshasa, ou ?date=AAAA-MM-JJ pour un rattrapage.
  const demande = new URL(request.url).searchParams.get("date");
  const date = demande && /^\d{4}-\d{2}-\d{2}$/.test(demande) ? demande : aujourdhuiAKinshasa();
  const lien = `${process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin}/tableau-de-bord`;

  const admin = createAdminClient();
  const { data: entreprises, error } = await admin
    .from("entreprises")
    .select("id, nom, seuil_caisse")
    .order("nom");
  if (error) return Response.json({ erreur: "Lecture des entreprises impossible." }, { status: 500 });

  const resultats: Resultat[] = [];
  for (const entreprise of entreprises ?? []) {
    // Réservation : un rapport déjà envoyé (ou en cours) ne repart pas.
    const { data: reservation } = await admin.rpc("reserver_rapport", {
      p_entreprise: entreprise.id,
      p_date: date,
    });
    if (!reservation) {
      resultats.push({ entreprise: entreprise.nom, statut: "deja_traite" });
      continue;
    }

    try {
      const { data: direction, error: errDir } = await admin
        .from("membres")
        .select("user_id")
        .eq("entreprise_id", entreprise.id)
        .eq("actif", true)
        .in("role", [...ROLES_DESTINATAIRES]);
      if (errDir) throw new Error("Lecture de la direction impossible.");

      const emails = (
        await Promise.all(
          (direction ?? []).map(async (m) => (await admin.auth.admin.getUserById(m.user_id)).data.user?.email),
        )
      ).filter((e): e is string => Boolean(e));
      if (emails.length === 0) throw new Error("Aucun directeur avec une adresse e-mail.");

      const rapport = await construireRapport(admin, entreprise, date);
      await envoyerEmail({
        a: emails,
        sujet: sujetRapport(rapport),
        html: rapportHtml(rapport, lien),
        texte: rapportTexte(rapport, lien),
      });

      await admin
        .from("rapports_envoyes")
        .update({ statut: "envoye", envoye_le: new Date().toISOString(), destinataires: emails })
        .eq("id", reservation);
      resultats.push({ entreprise: entreprise.nom, statut: "envoye" });
    } catch (e) {
      const detail = e instanceof Error ? e.message : "Erreur inconnue";
      await admin
        .from("rapports_envoyes")
        .update({ statut: "echec", erreur: detail.slice(0, 500) })
        .eq("id", reservation);
      resultats.push({ entreprise: entreprise.nom, statut: "echec", detail });
    }
  }

  return Response.json({ date, resultats });
}
