import type { Metadata } from "next";
import { estDirection, exigerRole, LIBELLES_ROLES, liensNavigation } from "@/lib/membre";
import { donneesStation } from "@/lib/tableau";
import { activiteRecente } from "@/lib/activite";
import { createClient } from "@/lib/supabase/server";
import { ROLES_SUIVI } from "@/lib/types";
import { Carte, EnTete, Section } from "@/components/tableau";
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
      : supabase.from("stations").select("nom").order("nom").then((r) => r.data ?? []),
  ]);

  const perimetre = suivies
    ? suivies.length > 0
      ? `Stations suivies : ${suivies.map((s) => s.nom).join(", ")}`
      : null
    : "Toutes les stations";

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6">
      <div className="flex flex-col gap-1">
        <EnTete
          titre="Tableau général"
          sousTitre={`${membre.nom_complet} · ${LIBELLES_ROLES[membre.role]}`}
          liens={liensNavigation(membre, "/tableau-de-bord")}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          {perimetre && <p className="text-sm text-slate-600">{perimetre}</p>}
          <EnDirect />
        </div>
      </div>

      {perimetre === null ? (
        <p className="rounded-xl border border-slate-200 bg-white p-4 text-slate-600">
          Aucune station ne vous est encore affectée. Demandez au comptable général ou au
          directeur de vous en attribuer.
        </p>
      ) : (
        <TableauStation d={d} direction />
      )}

      {direction && (
        <Section titre="Activité des stations">
          <Carte titre="Dernières saisies" sousTitre="Chefs de site et pompistes, en direct">
            {activite.length === 0 ? (
              <p className="text-sm text-slate-500">Aucune activité pour l&apos;instant.</p>
            ) : (
              <ol className="divide-y divide-slate-100">
                {activite.map((a) => (
                  <li key={a.id} className="flex gap-3 py-2 text-sm">
                    <time className="w-24 shrink-0 tabular-nums text-slate-500">{a.heure}</time>
                    <p>
                      <span className="font-medium">{a.qui}</span> {a.quoi}
                      {a.station && <span className="text-slate-500"> · {a.station}</span>}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Carte>
        </Section>
      )}
    </main>
  );
}
