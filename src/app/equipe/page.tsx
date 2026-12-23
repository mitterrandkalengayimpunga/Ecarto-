import type { Metadata } from "next";
import { exigerRole, LIBELLES_ROLES, liensNavigation } from "@/lib/membre";
import { createClient } from "@/lib/supabase/server";
import { ROLES_DIRECTION, type Membre, type RoleMembre } from "@/lib/types";
import { EnTete } from "@/components/tableau";
import { ActionsTerrain, BoutonActif, FormulaireMembre, StationsAgent } from "./formulaires";

export const metadata: Metadata = { title: "Équipe" };

const GROUPES: { titre: string; roles: RoleMembre[] }[] = [
  { titre: "Direction", roles: ["directeur_general", "directeur_financier", "comptable"] },
  { titre: "Agents comptables", roles: ["agent_comptable"] },
  { titre: "Chefs de site", roles: ["chef_site"] },
  { titre: "Pompistes", roles: ["vendeur"] },
];

// Gestion de l'équipe, réservée à la direction : comptable général, agents
// comptables (et leurs stations), chefs de site, directeurs.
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

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-5 sm:px-6 sm:py-6">
      <EnTete
        titre="Équipe"
        sousTitre={`${moi.nom_complet} · ${LIBELLES_ROLES[moi.role]}`}
        liens={liensNavigation(moi, "/equipe")}
      />

      {code && (
        <section className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
          <h2 className="font-semibold">Connexion des pompistes</h2>
          <p className="mt-1 text-slate-600">
            Code entreprise : <span className="font-mono text-base font-bold tracking-widest">{code}</span>
          </p>
          <p className="mt-1 text-slate-600">
            Lien à ouvrir sur le téléphone de la station :{" "}
            <span className="font-mono break-all">/connexion?entreprise={code}</span>
          </p>
        </section>
      )}

      {erreur ? (
        <p className="text-sm text-ecart">L’équipe n’a pas pu être chargée.</p>
      ) : (
        GROUPES.map((g) => {
          const liste = (membres.data ?? []).filter((m) => g.roles.includes(m.role));
          return (
            <section key={g.titre} className="rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="mb-1 font-semibold">
                {g.titre} <span className="font-normal text-slate-500">({liste.length})</span>
              </h2>
              {liste.length === 0 ? (
                <p className="text-sm text-slate-500">Personne pour l’instant.</p>
              ) : (
                <ul className="divide-y divide-slate-200">
                  {liste.map((m) => (
                    <LigneMembre
                      key={m.id}
                      m={m}
                      moi={m.id === moi.id}
                      station={m.station_id ? nomStation.get(m.station_id) : undefined}
                      suivies={(suivies.data ?? [])
                        .filter((s) => s.membre_id === m.id)
                        .map((s) => ({
                          id: s.id,
                          stationId: s.station_id,
                          station: nomStation.get(s.station_id) ?? "?",
                        }))}
                      stations={listeStations}
                    />
                  ))}
                </ul>
              )}
            </section>
          );
        })
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <FormulaireMembre stations={listeStations} />
      </section>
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
    <li className={`py-3 ${m.actif ? "" : "opacity-60"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium">
            {m.nom_complet}
            {moi && <span className="ml-2 text-xs text-slate-500">(vous)</span>}
            {!m.actif && <span className="ml-2 text-xs text-ecart">désactivé</span>}
          </p>
          <p className="text-sm text-slate-500">
            {[LIBELLES_ROLES[m.role], m.matricule, station, m.telephone].filter(Boolean).join(" · ")}
          </p>
        </div>
        {!moi && <BoutonActif id={m.id} nom={m.nom_complet} actif={m.actif} />}
      </div>
      {(m.role === "vendeur" || m.role === "chef_site") && m.actif && (
        <ActionsTerrain id={m.id} pompiste={m.role === "vendeur"} stationId={m.station_id} stations={stations} />
      )}
      {m.role === "agent_comptable" && m.actif && (
        <StationsAgent membreId={m.id} suivies={suivies} stations={stations} />
      )}
    </li>
  );
}
