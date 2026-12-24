import type { Metadata } from "next";
import { Briefcase, Fuel, KeyRound, UserCog, Users } from "lucide-react";
import { exigerRole, LIBELLES_ROLES, liensNavigation } from "@/lib/membre";
import { createClient } from "@/lib/supabase/server";
import { ROLES_DIRECTION, type Membre, type RoleMembre } from "@/lib/types";
import { EnTete } from "@/components/tableau";
import { Initiales } from "@/components/admin/ui";
import { carte } from "@/components/styles";
import { nombreDe } from "@/lib/formats";
import { ActionsTerrain, BoutonActif, CopierLien, FormulaireMembre, StationsAgent } from "./formulaires";

export const metadata: Metadata = { title: "Équipe" };

const GROUPES: { titre: string; roles: RoleMembre[]; Icone: typeof Users; vide: string }[] = [
  { titre: "Direction", roles: ["directeur_general", "directeur_financier", "comptable"], Icone: Briefcase, vide: "Personne pour l’instant." },
  { titre: "Agents comptables", roles: ["agent_comptable"], Icone: UserCog, vide: "Aucun agent comptable." },
  { titre: "Chefs de site", roles: ["chef_site"], Icone: Users, vide: "Aucun chef de site : ajoutez-en un par station." },
  { titre: "Pompistes", roles: ["vendeur"], Icone: Fuel, vide: "Aucun pompiste : ajoutez-les avec le formulaire." },
];

// Gestion de l'équipe, réservée à la direction : comptable général, agents
// comptables (et leurs stations), chefs de site, pompistes, directeurs.
export default async function Equipe() {
  const { membre: moi } = await exigerRole(ROLES_DIRECTION, "/equipe");
  const supabase = await createClient();

  const [membres, stations, suivies, entreprise] = await Promise.all([
    supabase.from("membres").select("*").order("nom_complet"),
    supabase.from("stations").select("id, nom").order("nom"),
    supabase.from("stations_suivies").select("id, membre_id, station_id"),
    supabase.from("entreprises").select("code_connexion").eq("id", moi.entreprise_id).single(),
  ]);
  const code = entreprise.data?.code_connexion;
  const erreur = membres.error || stations.error || suivies.error;
  const listeStations = stations.data ?? [];
  const nomStation = new Map(listeStations.map((s) => [s.id, s.nom]));
  const tous = membres.data ?? [];
  const actifs = tous.filter((m) => m.actif).length;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-5 sm:px-6 sm:py-6">
      <EnTete titre="Équipe" sousTitre={`${moi.nom_complet} · ${LIBELLES_ROLES[moi.role]}`} liens={liensNavigation(moi, "/equipe")} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-8">
        <div className="flex min-w-0 flex-col gap-6">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:gap-3">
            {GROUPES.map((g) => {
              const n = tous.filter((m) => m.actif && g.roles.includes(m.role)).length;
              return (
                <div key={g.titre} className={`${carte} p-3.5 sm:p-4`}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[13px] font-medium text-slate-600">{g.titre}</p>
                    <g.Icone size={15} strokeWidth={1.75} className="mt-0.5 shrink-0 text-slate-400" aria-hidden />
                  </div>
                  <p className="mt-2 text-xl font-semibold tracking-tight text-slate-950 tabular-nums">{n}</p>
                </div>
              );
            })}
          </div>

          {erreur ? (
            <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">L’équipe n’a pas pu être chargée.</p>
          ) : (
            GROUPES.map((g) => {
              const liste = tous.filter((m) => g.roles.includes(m.role));
              return (
                <section key={g.titre} className="flex flex-col gap-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="text-base font-semibold text-slate-950">{g.titre}</h2>
                    <p className="text-sm text-slate-500 tabular-nums">{nombreDe(liste.length, "membre")}</p>
                  </div>
                  <div className={carte}>
                    {liste.length === 0 ? (
                      <p className="p-6 text-center text-sm text-slate-500">{g.vide}</p>
                    ) : (
                      <ul className="divide-y divide-slate-100">
                        {liste.map((m) => (
                          <LigneMembre
                            key={m.id}
                            m={m}
                            moi={m.id === moi.id}
                            station={m.station_id ? nomStation.get(m.station_id) : undefined}
                            suivies={(suivies.data ?? [])
                              .filter((s) => s.membre_id === m.id)
                              .map((s) => ({ id: s.id, stationId: s.station_id, station: nomStation.get(s.station_id) ?? "?" }))}
                            stations={listeStations}
                          />
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              );
            })
          )}
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-6">
          <section className={`${carte} p-4 sm:p-5`}>
            <FormulaireMembre stations={listeStations} />
          </section>

          {code && (
            <section className={`${carte} p-4 sm:p-5`}>
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-lg bg-amber-50 text-amber-700" aria-hidden>
                  <KeyRound size={16} strokeWidth={1.75} />
                </span>
                <h2 className="font-semibold text-slate-950">Connexion des pompistes</h2>
              </div>
              <p className="mt-3 text-[13px] text-slate-500">Code entreprise</p>
              <p className="font-mono text-2xl font-semibold tracking-[0.25em] text-slate-950">{code}</p>
              <p className="mt-3 text-[13px] text-slate-500">Lien à ouvrir sur le téléphone de la station</p>
              <CopierLien chemin={`/connexion?entreprise=${code}`} />
              <p className="mt-3 text-xs text-slate-500">
                {nombreDe(actifs, "membre actif", "membres actifs")} · chaque pompiste se connecte avec son matricule et son code à 6 chiffres.
              </p>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}

function LigneMembre({
  m,
  moi,
  station,
  suivies,
  stations,
}: {
  m: Membre;
  moi: boolean;
  station?: string;
  suivies: { id: string; stationId: string; station: string }[];
  stations: { id: string; nom: string }[];
}) {
  return (
    <li className={`flex flex-col gap-3 px-4 py-4 sm:px-5 ${m.actif ? "" : "bg-slate-50/60"}`}>
      <div className="flex items-start gap-3">
        <span className={m.actif ? "" : "opacity-50"}>
          <Initiales nom={m.nom_complet} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className={`font-medium ${m.actif ? "text-slate-950" : "text-slate-500"}`}>{m.nom_complet}</p>
            {moi && <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-800 ring-1 ring-sky-200/80 ring-inset">Vous</span>}
            {!m.actif && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200 ring-inset">Désactivé</span>
            )}
          </div>
          <p className="mt-0.5 text-[13px] text-slate-500">
            {LIBELLES_ROLES[m.role]}
            {" · "}
            <span className="font-mono text-slate-600">{m.matricule}</span>
            {station && ` · ${station}`}
            {m.telephone && <span className="tabular-nums"> · {m.telephone}</span>}
          </p>
        </div>
        {!moi && <BoutonActif id={m.id} nom={m.nom_complet} actif={m.actif} />}
      </div>
      {(m.role === "vendeur" || m.role === "chef_site") && m.actif && (
        <div className="sm:pl-12">
          <ActionsTerrain id={m.id} pompiste={m.role === "vendeur"} stationId={m.station_id} stations={stations} />
        </div>
      )}
      {m.role === "agent_comptable" && m.actif && (
        <div className="sm:pl-12">
          <StationsAgent membreId={m.id} suivies={suivies} stations={stations} />
        </div>
      )}
    </li>
  );
}
