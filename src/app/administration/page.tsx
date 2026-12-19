import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { seDeconnecter } from "@/app/actions/auth";
import { estOperateur, lireSession } from "@/lib/membre";
import { cleSecreteConfiguree, createAdminClient } from "@/lib/supabase/admin";
import { siteConfig } from "@/config/site";
import { FormulaireInscription } from "./formulaire";
import { CarteDemande } from "./demandes";

export const metadata: Metadata = { title: "Espace Ecarto" };

// Espace de l'équipe Ecarto : inscrire les entreprises qui prennent l'abonnement.
// Aucune donnée de vente ici : seulement le nom, le directeur et le nombre de stations.
export default async function Administration() {
  const session = await lireSession();
  if (!session) redirect("/connexion?suite=/administration");
  // Une page interdite ne reçoit aucune donnée : on vérifie AVANT toute lecture.
  if (!(await estOperateur(session.userId))) redirect("/tableau-de-bord");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">{siteConfig.nom} · Espace équipe</h1>
          <p className="text-sm text-slate-500">{session.email}</p>
        </div>
        <form action={seDeconnecter}>
          <button className="text-sm text-slate-600 underline">Se déconnecter</button>
        </form>
      </header>

      {cleSecreteConfiguree() ? (
        <>
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">Demandes d&apos;inscription en attente</h2>
            <ListeDemandes />
          </section>
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <FormulaireInscription />
          </section>
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-2 font-semibold">Entreprises clientes</h2>
            <ListeClients />
          </section>
        </>
      ) : (
        <section className="rounded-xl border border-ecart bg-red-50 p-4 text-sm">
          La clé secrète Supabase n&apos;est pas configurée sur ce serveur
          (variable <code>SUPABASE_SECRET_KEY</code>). L&apos;inscription est impossible.
        </section>
      )}
    </main>
  );
}

async function ListeClients() {
  const admin = createAdminClient();
  const [{ data: entreprises, error }, { data: comptes }] = await Promise.all([
    admin
      .from("entreprises")
      .select("id, nom, cree_le, membres(nom_complet, matricule, telephone, role, user_id), stations(count)")
      .eq("membres.role", "directeur_general")
      .order("cree_le", { ascending: false }),
    admin.auth.admin.listUsers({ perPage: 1000 }),
  ]);

  if (error) return <p className="text-sm text-ecart">La liste n&apos;a pas pu être chargée.</p>;
  if (!entreprises?.length) return <p className="text-slate-500">Aucune entreprise inscrite.</p>;

  const emails = new Map((comptes?.users ?? []).map((u) => [u.id, u.email ?? ""]));
  const date = new Intl.DateTimeFormat(siteConfig.locale, {
    dateStyle: "medium",
    timeZone: siteConfig.fuseau,
  });

  return (
    <ul className="divide-y divide-slate-200">
      {entreprises.map((e) => {
        const dg = e.membres[0];
        const nbStations = e.stations[0]?.count ?? 0;
        return (
          <li key={e.id} className="py-3">
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-medium">{e.nom}</p>
              <p className="text-xs text-slate-500">inscrite le {date.format(new Date(e.cree_le))}</p>
            </div>
            <p className="text-sm text-slate-600">
              {dg
                ? [dg.nom_complet, dg.matricule, dg.telephone, emails.get(dg.user_id)]
                    .filter(Boolean)
                    .join(" · ")
                : "Pas de directeur général"}
            </p>
            <p className="text-xs text-slate-500">
              {nbStations} station{nbStations > 1 ? "s" : ""}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

// Demandes déposées depuis le site, à vérifier (RCCM, abonnement) puis accepter.
async function ListeDemandes() {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("demandes_inscription")
    .select("*")
    .eq("statut", "en_attente")
    .order("cree_le", { ascending: true });
  if (error) return <p className="text-sm text-ecart">Les demandes n&apos;ont pas pu être chargées.</p>;
  if (!data.length) return <p className="text-sm text-slate-500">Aucune demande en attente.</p>;
  const date = new Intl.DateTimeFormat(siteConfig.locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: siteConfig.fuseau,
  });
  return (
    <ul className="flex flex-col gap-3">
      {data.map((d) => (
        <CarteDemande key={d.id} d={{ ...d, recue: date.format(new Date(d.cree_le)) }} />
      ))}
    </ul>
  );
}
