import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { seDeconnecter } from "@/app/actions/auth";
import { estOperateur, lireSessionActive } from "@/lib/membre";
import { cleSecreteConfiguree, createAdminClient } from "@/lib/supabase/admin";
import { siteConfig } from "@/config/site";
import { FormulaireInscription } from "./formulaire";
import { CarteDemande } from "./demandes";
import { marquerMessage } from "./actions";
import { lienWhatsApp } from "@/lib/admin/abonnement";
import { SUJETS } from "@/lib/contact";

export const metadata: Metadata = { title: "Espace Ecarto" };

// Espace de l'équipe Ecarto : inscrire les entreprises qui prennent l'abonnement.
// Aucune donnée de vente ici : seulement le nom, le directeur et le nombre de stations.
export default async function Administration() {
  const session = await lireSessionActive();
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
            <h2 className="font-semibold">Demandes d’inscription en attente</h2>
            <ListeDemandes />
          </section>
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">Messages de contact</h2>
            <ListeMessages />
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
          La clé secrète Supabase n’est pas configurée sur ce serveur
          (variable <code>SUPABASE_SECRET_KEY</code>). L’inscription est impossible.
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

  if (error) return <p className="text-sm text-ecart">La liste n’a pas pu être chargée.</p>;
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
  if (error) return <p className="text-sm text-ecart">Les demandes n’ont pas pu être chargées.</p>;
  if (!data.length) return <p className="text-sm text-slate-500">Aucune demande en attente.</p>;
  const date = new Intl.DateTimeFormat(siteConfig.locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: siteConfig.fuseau,
  });
  return (
    <ul className="flex flex-col gap-3">
      {data.map((d) => (
        <CarteDemande
          key={d.id}
          d={{
            ...d,
            recue: date.format(new Date(d.cree_le)),
            email_verifie: d.email_verifie_le ? date.format(new Date(d.email_verifie_le)) : undefined,
          }}
        />
      ))}
    </ul>
  );
}

// Messages du formulaire de contact : à traiter d'abord, puis les 10 derniers traités.
async function ListeMessages() {
  const admin = createAdminClient();
  const [{ data: ouverts, error }, { data: traites }] = await Promise.all([
    admin.from("messages_contact").select("*").eq("traite", false).order("recu_le", { ascending: false }),
    admin.from("messages_contact").select("*").eq("traite", true).order("recu_le", { ascending: false }).limit(10),
  ]);
  if (error) return <p className="text-sm text-ecart">Les messages n’ont pas pu être chargés.</p>;
  const tous = [...(ouverts ?? []), ...(traites ?? [])];
  if (!tous.length) return <p className="text-sm text-slate-500">Aucun message.</p>;
  const date = new Intl.DateTimeFormat(siteConfig.locale, { dateStyle: "medium", timeStyle: "short", timeZone: siteConfig.fuseau });
  const lienBouton = "rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-800 hover:bg-slate-50";
  return (
    <ul className="flex flex-col gap-3">
      {tous.map((m) => {
        const wa = m.telephone ? lienWhatsApp(m.telephone) : null;
        return (
          <li key={m.id} className={`rounded-xl border p-4 ${m.traite ? "border-slate-200 bg-slate-50 opacity-70" : "border-slate-200 bg-white"}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-semibold">
                {m.nom}
                {m.entreprise && <span className="font-normal text-slate-500"> · {m.entreprise}</span>}
              </p>
              <p className="text-xs text-slate-500">{date.format(new Date(m.recu_le))}</p>
            </div>
            <p className="mt-0.5 text-xs font-medium text-amber-800">{SUJETS.find((s) => s.valeur === m.sujet)?.libelle ?? m.sujet}</p>
            <p className="mt-2 text-sm whitespace-pre-wrap text-slate-700">{m.message}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" className={lienBouton}>
                  WhatsApp
                </a>
              )}
              {m.telephone && (
                <a href={`tel:${m.telephone.replace(/[^\d+]/g, "")}`} className={lienBouton}>
                  Appeler {m.telephone}
                </a>
              )}
              {m.email && (
                <a href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent("Ecarto : votre message")}`} className={lienBouton}>
                  {m.email}
                </a>
              )}
              <form action={marquerMessage} className="ml-auto">
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="traite" value={m.traite ? "non" : "oui"} />
                <button className="text-[13px] font-medium text-marque underline">{m.traite ? "Remettre à traiter" : "Marquer comme traité"}</button>
              </form>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
