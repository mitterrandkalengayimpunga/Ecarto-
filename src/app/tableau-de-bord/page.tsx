import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { seDeconnecter } from "@/app/actions/auth";
import { estDirection, estOperateur, LIBELLES_ROLES, lireSession } from "@/lib/membre";
import { siteConfig } from "@/config/site";
import { FormulaireStation, ListeStations } from "./stations";

export const metadata: Metadata = { title: "Tableau de bord" };

export default async function TableauDeBord() {
  const session = await lireSession();
  if (!session) redirect("/connexion");
  const { membre } = session;
  // L'équipe Ecarto n'est membre d'aucune entreprise : elle a son propre espace.
  if (!membre && (await estOperateur(session.userId))) redirect("/administration");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">{siteConfig.nom}</h1>
          <p className="text-sm text-slate-500">
            {membre ? `${membre.nom_complet} · ${LIBELLES_ROLES[membre.role]}` : session.email}
          </p>
        </div>
        <form action={seDeconnecter}>
          <button className="text-sm text-slate-600 underline">Se déconnecter</button>
        </form>
      </header>

      {estDirection(membre) ? <Stations /> : <AccesReserve />}
    </main>
  );
}

function AccesReserve() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 text-center">
      <p className="text-lg font-semibold">Accès réservé à la direction</p>
      <p className="mt-2 text-sm text-slate-500">
        Cette page est réservée au comptable, au directeur financier et au directeur général.
      </p>
    </section>
  );
}

async function Stations() {
  const supabase = await createClient();
  // La RLS ne rend que les stations de l'entreprise du membre.
  const { data: stations, error } = await supabase
    .from("stations")
    .select("*")
    .order("nom");

  return (
    <>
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
    </>
  );
}
