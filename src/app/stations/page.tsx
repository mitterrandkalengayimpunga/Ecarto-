import type { Metadata } from "next";
import { exigerRole, LIBELLES_ROLES } from "@/lib/membre";
import { createClient } from "@/lib/supabase/server";
import { ROLES_DIRECTION } from "@/lib/types";
import { EnTete } from "@/components/tableau";
import { FormulaireStation, ListeStations } from "./stations";

export const metadata: Metadata = { title: "Stations" };

// Gestion des stations, réservée à la direction.
export default async function Stations() {
  const { membre } = await exigerRole(ROLES_DIRECTION, "/stations");
  const supabase = await createClient();
  // La RLS ne rend que les stations de l'entreprise du membre.
  const { data: stations, error } = await supabase.from("stations").select("*").order("nom");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6">
      <EnTete
        titre="Stations"
        sousTitre={`${membre.nom_complet} · ${LIBELLES_ROLES[membre.role]}`}
        liens={[
          { href: "/tableau-de-bord", libelle: "Tableau général" },
          { href: "/stations", libelle: "Stations", actif: true },
        ]}
      />
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="mb-2 font-semibold">Stations</h2>
        {error ? (
          <p className="text-sm text-ecart">Les stations n&apos;ont pas pu être chargées.</p>
        ) : (
          <ListeStations stations={stations ?? []} />
        )}
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <FormulaireStation />
      </section>
    </main>
  );
}
