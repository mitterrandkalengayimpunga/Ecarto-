import type { Metadata } from "next";
import { exigerRole } from "@/lib/membre";
import { donneesStation } from "@/lib/tableau";
import { createClient } from "@/lib/supabase/server";
import { EnTete } from "@/components/tableau";
import { TableauStation } from "@/components/tableau-station";
import { EnDirect } from "@/components/en-direct";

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
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6">
      <EnTete
        titre={`Ma station · ${station?.nom ?? ""}`}
        sousTitre={`${membre.nom_complet} · chef de site`}
      />
      <EnDirect />
      <TableauStation d={d} />
    </main>
  );
}
