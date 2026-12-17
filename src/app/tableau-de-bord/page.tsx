import type { Metadata } from "next";
import { exigerRole, LIBELLES_ROLES } from "@/lib/membre";
import { donneesStation } from "@/lib/tableau";
import { ROLES_DIRECTION } from "@/lib/types";
import { EnTete } from "@/components/tableau";
import { TableauStation } from "@/components/tableau-station";

export const metadata: Metadata = { title: "Tableau général" };

// Interface de la direction : toute l'entreprise, jour et semaine.
// Les autres rôles sont renvoyés vers leur interface (exigerRole).
export default async function TableauGeneral() {
  const { membre } = await exigerRole(ROLES_DIRECTION, "/tableau-de-bord");
  const d = await donneesStation();

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6">
      <EnTete
        titre="Tableau général"
        sousTitre={`${membre.nom_complet} · ${LIBELLES_ROLES[membre.role]}`}
        liens={[
          { href: "/tableau-de-bord", libelle: "Tableau général", actif: true },
          { href: "/stations", libelle: "Stations" },
        ]}
      />
      <TableauStation d={d} direction />
    </main>
  );
}
