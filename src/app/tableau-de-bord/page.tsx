import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { seDeconnecter } from "@/app/actions/auth";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Tableau de bord" };

export default async function TableauDeBord() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/connexion");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{siteConfig.nom}</h1>
        <form action={seDeconnecter}>
          <button className="text-sm text-slate-600 underline">Se déconnecter</button>
        </form>
      </header>
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <p className="text-slate-600">
          Connecté : <span className="font-medium text-slate-900">{String(data.claims.email ?? "")}</span>
        </p>
        <p className="mt-2 text-sm text-slate-500">La liste métier arrive avec la migration 0002.</p>
      </section>
    </main>
  );
}
