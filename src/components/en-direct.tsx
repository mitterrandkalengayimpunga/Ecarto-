"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Tables publiées vers Supabase Realtime (migration 0006). Chaque abonné ne
// reçoit que les changements des lignes que la RLS lui permet de lire :
// la direction toute l'entreprise, l'agent comptable ses stations, le chef
// la sienne.
const TABLES = [
  "postes",
  "services_vendeur",
  "releves_index",
  "jauges",
  "livraisons",
  "encaissements",
  "corrections",
  "journal_audit",
] as const;

// Après un changement, on attend un peu : une saisie en déclenche souvent
// plusieurs à la suite, et le réseau est faible. Un seul rafraîchissement.
const DELAI_MS = 2000;

type Etat = "connexion" | "direct" | "coupe";

export function EnDirect() {
  const router = useRouter();
  const [etat, setEtat] = useState<Etat>("connexion");
  const [derniere, setDerniere] = useState<string | null>(null);
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const canal = supabase.channel("ecarto-en-direct");
    for (const table of TABLES) {
      canal.on("postgres_changes", { event: "*", schema: "public", table }, () => {
        if (minuteur.current) clearTimeout(minuteur.current);
        minuteur.current = setTimeout(() => {
          router.refresh();
          setDerniere(
            new Date().toLocaleTimeString("fr-FR", {
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "Africa/Kinshasa",
            }),
          );
        }, DELAI_MS);
      });
    }
    canal.subscribe((statut) => {
      if (statut === "SUBSCRIBED") setEtat("direct");
      else if (statut === "CHANNEL_ERROR" || statut === "TIMED_OUT" || statut === "CLOSED") setEtat("coupe");
    });

    return () => {
      if (minuteur.current) clearTimeout(minuteur.current);
      supabase.removeChannel(canal);
    };
  }, [router]);

  const texte =
    etat === "direct"
      ? `En direct${derniere ? ` · mis à jour à ${derniere}` : ""}`
      : etat === "connexion"
        ? "Connexion au direct…"
        : "Direct interrompu · rechargez la page";

  return (
    <p role="status" className="inline-flex h-8 w-fit items-center gap-2 rounded-full border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600">
      <span
        aria-hidden
        className={`inline-block size-2 rounded-full ${
          etat === "direct" ? "animate-pulse bg-juste" : etat === "connexion" ? "bg-slate-300" : "bg-ecart"
        }`}
      />
      {texte}
    </p>
  );
}
