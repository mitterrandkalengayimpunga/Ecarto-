import type { Metadata } from "next";
import { exigerRole, LIBELLES_ROLES, liensNavigation } from "@/lib/membre";
import { createClient } from "@/lib/supabase/server";
import { ROLES_DIRECTION } from "@/lib/types";
import { EnTete } from "@/components/tableau";
import { FormulaireStation, ListeStations } from "./stations";
import { carte } from "@/components/styles";
import { nombreDe } from "@/lib/formats";

export const metadata: Metadata = { title: "Stations" };

// Gestion des stations, réservée à la direction.
export default async function Stations() {
  const { membre } = await exigerRole(ROLES_DIRECTION, "/stations");
  const supabase = await createClient();
  // La RLS ne rend que les stations de l'entreprise du membre.
  const { data: stations, error } = await supabase.from("stations").select("*").order("nom");

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-5 sm:px-6 sm:py-6">
      <EnTete titre="Stations" sousTitre={`${membre.nom_complet} · ${LIBELLES_ROLES[membre.role]}`} liens={liensNavigation(membre, "/stations")} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-8">
        <section className="flex min-w-0 flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-950">Vos stations</h2>
            {stations && <p className="text-sm text-slate-500 tabular-nums">{nombreDe(stations.length, "station")}</p>}
          </div>
          <div className={carte}>
            {error ? (
              <p className="p-4 text-sm text-ecart">Les stations n’ont pas pu être chargées.</p>
            ) : (
              <ListeStations stations={stations ?? []} />
            )}
          </div>
        </section>
        <aside className={`${carte} p-4 sm:p-5 lg:sticky lg:top-6`}>
          <FormulaireStation />
        </aside>
      </div>
    </main>
  );
}
