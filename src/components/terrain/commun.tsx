"use client";

import { useEffect, useMemo, useState } from "react";
import { Camera, Check } from "lucide-react";
import { compresserPhoto } from "@/lib/terrain/photo";
import { lirePhoto } from "@/lib/terrain/idb";
import { NOMS_PERIODES } from "@/lib/terrain/libelles";
import type { PosteTerrain } from "@/lib/terrain/modele";

export const nombreFr = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const jourCourt = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/** « 125 430,5 » → 125430.5 ; null si vide ou illisible. */
export function lireNombre(texte: string): number | null {
  const propre = texte.replace(/[\s\u00a0\u202f]/g, "").replace(",", ".");
  if (!propre) return null;
  const n = Number(propre);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function titrePoste(p: PosteTerrain): string {
  const jour = jourCourt.format(new Date(`${p.date_poste}T12:00:00Z`));
  return `${jour.charAt(0).toUpperCase()}${jour.slice(1)} · ${NOMS_PERIODES[p.periode]}`;
}

export function Bloc({ titre, sousTitre, children, action }: { titre: string; sousTitre?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div className="min-w-0">
          <h2 className="font-semibold text-slate-950">{titre}</h2>
          {sousTitre && <p className="text-xs text-slate-500">{sousTitre}</p>}
        </div>
        {action}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Pastille({ ton, children }: { ton: "vert" | "ambre" | "gris" | "rouge" | "bleu"; children: React.ReactNode }) {
  const tons = {
    vert: "bg-emerald-50 text-emerald-800 ring-emerald-200/80",
    ambre: "bg-amber-50 text-amber-800 ring-amber-200/80",
    gris: "bg-slate-100 text-slate-700 ring-slate-200/80",
    rouge: "bg-red-50 text-red-800 ring-red-200/80",
    bleu: "bg-sky-50 text-sky-800 ring-sky-200/80",
  };
  return <span className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${tons[ton]}`}>{children}</span>;
}

/** Aperçu d'une photo gardée sur le téléphone (ou mention « envoyée »). */
export function ApercuPhoto({ chemin }: { chemin: string | null }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!chemin) return;
    let actif = true;
    let lien: string | null = null;
    lirePhoto(chemin).then((b) => {
      if (b && actif) {
        lien = URL.createObjectURL(b);
        setUrl(lien);
      }
    });
    return () => {
      actif = false;
      if (lien) URL.revokeObjectURL(lien);
    };
  }, [chemin]);
  if (!chemin) return null;
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="Photo de l’index" className="size-12 rounded-lg object-cover ring-1 ring-slate-200" />;
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
      <Check size={14} strokeWidth={2} aria-hidden />
      photo
    </span>
  );
}

/** Bouton « Photo » : ouvre l'appareil photo, compresse, renvoie l'image. */
export function BoutonPhoto({ photo, onPhoto }: { photo: Blob | null; onPhoto: (b: Blob | null) => void }) {
  const url = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [travail, setTravail] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <label
        className={`inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-medium ${photo ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"}`}
      >
        <Camera size={17} strokeWidth={1.75} aria-hidden />
        {travail ? "Préparation…" : photo ? "Reprendre" : "Photo"}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setErreur(null);
            setTravail(true);
            try {
              onPhoto(await compresserPhoto(f));
            } catch {
              setErreur("Photo illisible, reprenez-la.");
            } finally {
              setTravail(false);
            }
          }}
        />
      </label>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url && <img src={url} alt="Aperçu de la photo" className="size-11 rounded-lg object-cover ring-1 ring-slate-200" />}
      {erreur && <p className="text-xs text-ecart">{erreur}</p>}
    </div>
  );
}
