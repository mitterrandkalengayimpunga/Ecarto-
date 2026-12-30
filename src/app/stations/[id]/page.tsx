import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { exigerRole, LIBELLES_ROLES, liensNavigation } from "@/lib/membre";
import { createClient } from "@/lib/supabase/server";
import { ROLES_DIRECTION } from "@/lib/types";
import { EnTete } from "@/components/tableau";
import { carte } from "@/components/styles";
import { nombreDe } from "@/lib/formats";
import { FormulaireCuve, FormulairePistolet, LigneCuve, LignePistolet } from "./reglages";

export const metadata: Metadata = { title: "Réglages de la station" };

// Réglages d'une station (direction) : cuves avec leur barème, pistolets.
// Sans eux, ni le pompiste ni le chef de site ne peuvent saisir.
export default async function ReglagesStation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { membre } = await exigerRole(ROLES_DIRECTION, "/stations");
  const supabase = await createClient();

  // La RLS ne rend que les stations de l'entreprise du membre.
  const { data: station } = await supabase.from("stations").select("*").eq("id", id).maybeSingle();
  if (!station) notFound();
  const [{ data: cuves }, { data: pistolets }] = await Promise.all([
    supabase.from("cuves").select("*").eq("station_id", id).order("cree_le"),
    supabase.from("pistolets").select("*").eq("station_id", id).order("numero"),
  ]);
  const listeCuves = cuves ?? [];
  const listePistolets = pistolets ?? [];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-5 sm:px-6 sm:py-6">
      <EnTete titre={station.nom} sousTitre={`${membre.nom_complet} · ${LIBELLES_ROLES[membre.role]}`} liens={liensNavigation(membre, "/stations")} />
      <Link href="/stations" className="-mt-4 inline-flex w-fit items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-950">
        <ArrowLeft size={16} strokeWidth={1.75} aria-hidden />
        Toutes les stations
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-8">
        <section className="flex min-w-0 flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-950">Cuves</h2>
            <p className="text-sm text-slate-500 tabular-nums">{nombreDe(listeCuves.length, "cuve")}</p>
          </div>
          <div className={carte}>
            {listeCuves.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">Aucune cuve : ajoutez-la avec son barème de jaugeage.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {listeCuves.map((c) => (
                  <LigneCuve key={c.id} cuve={c} />
                ))}
              </ul>
            )}
          </div>
        </section>
        <aside className={`${carte} p-4 sm:p-5`}>
          <FormulaireCuve stationId={id} />
        </aside>

        <section className="flex min-w-0 flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-950">Pistolets</h2>
            <p className="text-sm text-slate-500 tabular-nums">{nombreDe(listePistolets.length, "pistolet")}</p>
          </div>
          <div className={carte}>
            {listePistolets.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">Aucun pistolet pour l’instant.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {listePistolets.map((p) => (
                  <LignePistolet key={p.id} pistolet={p} cuve={listeCuves.find((c) => c.id === p.cuve_id)} />
                ))}
              </ul>
            )}
          </div>
        </section>
        <aside className={`${carte} p-4 sm:p-5`}>
          <FormulairePistolet stationId={id} cuves={listeCuves} />
        </aside>
      </div>
    </main>
  );
}
