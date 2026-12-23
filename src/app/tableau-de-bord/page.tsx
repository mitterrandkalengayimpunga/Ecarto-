import type { Metadata } from "next";
import {
  estDirection,
  exigerRole,
  LIBELLES_ROLES,
  liensNavigation,
} from "@/lib/membre";
import { donneesStation } from "@/lib/tableau";
import { activiteRecente } from "@/lib/activite";
import { createClient } from "@/lib/supabase/server";
import { ROLES_SUIVI } from "@/lib/types";
import { MapPin } from "lucide-react";
import { EnTete, Section } from "@/components/tableau";
import { TableauStation } from "@/components/tableau-station";
import { EnDirect } from "@/components/en-direct";

export const metadata: Metadata = { title: "Tableau général" };

// Interface de la direction (toute l'entreprise) et des agents comptables
// (seulement les stations que la direction leur a affectées : la base ne
// leur rend rien d'autre). Jour et semaine, mis à jour en direct.
export default async function TableauGeneral() {
  const { membre } = await exigerRole(ROLES_SUIVI, "/tableau-de-bord");
  const direction = estDirection(membre);
  const supabase = await createClient();

  const [d, activite, suivies] = await Promise.all([
    donneesStation(),
    direction ? activiteRecente() : Promise.resolve([]),
    direction
      ? Promise.resolve(null)
      : supabase
          .from("stations")
          .select("nom")
          .order("nom")
          .then((r) => r.data ?? []),
  ]);

  const perimetre = suivies
    ? suivies.length > 0
      ? `Stations suivies : ${suivies.map((s) => s.nom).join(", ")}`
      : null
    : "Toutes les stations";

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-5 sm:px-6 sm:py-6">
      <div className="flex flex-col gap-3">
        <EnTete
          titre="Tableau général"
          sousTitre={`${membre.nom_complet} · ${LIBELLES_ROLES[membre.role]}`}
          liens={liensNavigation(membre, "/tableau-de-bord")}
          action={<EnDirect />}
        />
        {perimetre && (
          <p className="flex items-center gap-2 text-sm text-slate-600">
            <MapPin
              size={16}
              strokeWidth={1.75}
              className="shrink-0 text-slate-400"
              aria-hidden
            />
            {perimetre}
          </p>
        )}
      </div>

      {perimetre === null ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
          Aucune station ne vous est encore affectée. Demandez au comptable
          général ou au directeur de vous en attribuer.
        </p>
      ) : (
        <TableauStation d={d} direction />
      )}

      {direction && (
        <Section
          titre="Activité des stations"
          description="Dernières saisies des chefs de site et des pompistes, en direct"
        >
          <div className="rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            {activite.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">
                Aucune activité pour l’instant.
              </p>
            ) : (
              <ol className="divide-y divide-slate-100">
                {activite.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-center gap-3 px-4 py-3 text-sm sm:px-5"
                  >
                    <span
                      className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700"
                      aria-hidden
                    >
                      {a.qui.trim().charAt(0).toUpperCase()}
                    </span>
                    <p className="min-w-0 flex-1 text-slate-700">
                      <span className="font-medium text-slate-950">
                        {a.qui}
                      </span>{" "}
                      {a.quoi}
                      {a.station && (
                        <span className="text-slate-500"> · {a.station}</span>
                      )}
                    </p>
                    <time className="shrink-0 text-xs text-slate-500 tabular-nums">
                      {a.heure}
                    </time>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </Section>
      )}
    </main>
  );
}
