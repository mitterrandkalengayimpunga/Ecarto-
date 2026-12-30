import type { Metadata } from "next";
import { exigerRole } from "@/lib/membre";
import { donneesStation } from "@/lib/tableau";
import { createClient } from "@/lib/supabase/server";
import { EnTete } from "@/components/tableau";
import { TableauStation } from "@/components/tableau-station";
import { EnDirect } from "@/components/en-direct";
import { LienSaisie } from "@/components/terrain/lien-saisie";

export const metadata: Metadata = { title: "Ma station" };

// Interface du chef de site : SA station seulement (la RLS ne rend qu'elle).
export default async function MaStation() {
  const { membre } = await exigerRole(["chef_site"], "/ma-station");
  const supabase = await createClient();
  const [{ data: station }, d] = await Promise.all([
    supabase.from("stations").select("nom").eq("id", membre.station_id ?? "").maybeSingle(),
    donneesStation(),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-5 sm:px-6 sm:py-6">
      <EnTete
        titre={`Ma station · ${station?.nom ?? ""}`}
        sousTitre={`${membre.nom_complet} · Chef de site`}
        action={<EnDirect />}
      />
      <LienSaisie texte="Ouvrir le poste, affecter, jauges, livraisons, clôture. Marche sans réseau." />
      <TableauStation d={d} />
    </main>
  );
}
