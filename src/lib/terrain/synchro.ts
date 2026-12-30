"use client";

// Envoi de la file d'attente, dans l'ordre, une opération après l'autre.
// - Réseau absent : on s'arrête et on réessaiera plus tard (rien n'est perdu).
// - Session expirée : on s'arrête, le pompiste doit se reconnecter.
// - Refus de la base (règle métier, droits) : l'opération est marquée
//   « refusée » avec le message, et reste visible jusqu'à ce qu'on la retire.
// Chaque opération est rejouable : un envoi interrompu puis recommencé
// n'écrit jamais deux fois (identifiants du téléphone + upsert).
import { createClient } from "@/lib/supabase/client";
import { lirePhoto, retirerPhoto } from "./idb";
import type { OperationEnFile } from "./modele";

export type Issue = "envoyee" | "reseau" | "session" | { refus: string };

type ErreurBrute = { message?: string; code?: string; status?: number; statusCode?: string | number } | null;

function classer(e: ErreurBrute, status?: number): Issue {
  if (!e) return "envoyee";
  const message = e.message ?? "";
  if (typeof navigator !== "undefined" && !navigator.onLine) return "reseau";
  if (/failed to fetch|networkerror|load failed|network request failed|timeout|fetch/i.test(message) && !e.code) return "reseau";
  if (status === 401 || e.code === "PGRST301" || e.code === "PGRST303" || /jwt/i.test(message)) return "session";
  return { refus: lisible(message) };
}

// Les messages des règles de la base sont déjà en français ; les autres
// sont remplacés par une phrase simple.
function lisible(message: string): string {
  if (/row-level security|permission denied/i.test(message)) return "Refusé : ce compte n’a pas le droit de faire cette saisie.";
  if (/duplicate key|unique/i.test(message)) return "Cette saisie existe déjà (faite par quelqu’un d’autre ?).";
  return message.length > 220 ? `${message.slice(0, 220)}…` : message;
}

export async function envoyerOperation(op: OperationEnFile): Promise<Issue> {
  const supabase = createClient();
  switch (op.type) {
    case "poste": {
      const r = await supabase.from("postes").upsert(op.ligne, { onConflict: "client_uuid", ignoreDuplicates: true });
      return classer(r.error, r.status);
    }
    case "affectation": {
      const r = await supabase.from("affectations").upsert(op.ligne, { onConflict: "poste_id,pistolet_id" });
      return classer(r.error, r.status);
    }
    case "retrait_affectation": {
      const r = await supabase.from("affectations").delete().eq("poste_id", op.ligne.poste_id).eq("pistolet_id", op.ligne.pistolet_id);
      return classer(r.error, r.status);
    }
    case "service": {
      const r = await supabase.from("services_vendeur").upsert(op.ligne, { onConflict: "client_uuid", ignoreDuplicates: true });
      return classer(r.error, r.status);
    }
    case "releve": {
      // D'abord les photos (une photo déjà arrivée n'est pas renvoyée).
      for (const chemin of op.photos) {
        const photo = await lirePhoto(chemin);
        if (!photo) continue;
        const envoi = await supabase.storage.from("photos").upload(chemin, photo, { contentType: "image/jpeg", upsert: false });
        const err = envoi.error as ErreurBrute;
        const dejaLa = err && (String(err.statusCode) === "409" || /exists|duplicate/i.test(err.message ?? ""));
        if (err && !dejaLa) return classer(err);
      }
      // D'abord une mise à jour du relevé s'il existe déjà : un « upsert »
      // ferait contrôler par la base la ligne proposée AVANT de voir qu'elle
      // existe, et refuserait un index de fin plus petit même quand le chef
      // a signalé le passage à zéro sur la ligne existante.
      const l = op.ligne;
      const champs = { index_debut: l.index_debut, photo_debut: l.photo_debut, index_fin: l.index_fin, photo_fin: l.photo_fin, saisi_le: l.saisi_le };
      const maj = await supabase.from("releves_index").update(champs, { count: "exact" }).eq("client_uuid", l.client_uuid);
      let issue = classer(maj.error, maj.status);
      if (issue === "envoyee" && !maj.count) {
        const r = await supabase.from("releves_index").upsert(op.ligne, { onConflict: "client_uuid" });
        issue = classer(r.error, r.status);
      }
      if (issue === "envoyee") for (const chemin of op.photos) await retirerPhoto(chemin);
      return issue;
    }
    case "encaissement": {
      const r = await supabase.from("encaissements").upsert(op.ligne, { onConflict: "client_uuid" });
      return classer(r.error, r.status);
    }
    case "remise": {
      const r = await supabase
        .from("services_vendeur")
        .update({ statut: "caisse_rendue" }, { count: "exact" })
        .eq("id", op.ligne.service_id)
        .eq("statut", "en_cours");
      if (r.error) return classer(r.error, r.status);
      if (r.count) return "envoyee";
      // Rien de modifié : déjà rendue (envoi précédent arrivé) ou introuvable.
      const v = await supabase.from("services_vendeur").select("statut").eq("id", op.ligne.service_id).maybeSingle();
      if (v.error) return classer(v.error, v.status);
      return v.data?.statut === "caisse_rendue" ? "envoyee" : { refus: "Le service est introuvable : la caisse n’a pas pu être rendue." };
    }
    case "remise_zero": {
      // Le chef de site ne modifie qu'une chose sur un relevé : ce signal.
      const r = await supabase
        .from("releves_index")
        .update({ remise_zero: true }, { count: "exact" })
        .eq("id", op.ligne.releve_id);
      if (r.error) return classer(r.error, r.status);
      return r.count ? "envoyee" : { refus: "Le relevé est introuvable : le passage à zéro n’a pas pu être signalé." };
    }
    case "jauge": {
      const r = await supabase.from("jauges").upsert({ ...op.ligne, litres: 0 }, { onConflict: "client_uuid" });
      return classer(r.error, r.status);
    }
    case "livraison": {
      const r = await supabase.from("livraisons").upsert(op.ligne, { onConflict: "client_uuid", ignoreDuplicates: true });
      return classer(r.error, r.status);
    }
    case "cloture": {
      const r = await supabase
        .from("postes")
        .update({ statut: "cloture" }, { count: "exact" })
        .eq("id", op.ligne.poste_id)
        .eq("statut", "ouvert");
      if (r.error) return classer(r.error, r.status);
      if (r.count) return "envoyee";
      const v = await supabase.from("postes").select("statut").eq("id", op.ligne.poste_id).maybeSingle();
      if (v.error) return classer(v.error, v.status);
      return v.data?.statut === "cloture" ? "envoyee" : { refus: "Le poste est introuvable : il n’a pas pu être clôturé." };
    }
  }
}
