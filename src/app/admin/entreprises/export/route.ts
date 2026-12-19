import { notFound } from "next/navigation";
import { chargerClients } from "@/lib/admin/donnees";
import { adminConnecte } from "@/lib/admin/porte";
import { LIBELLES_ETAT, nomPlan } from "@/lib/admin/abonnement";
import { filtrer, lireFiltres } from "@/lib/admin/filtres";

// Export CSV de la liste des entreprises, avec les filtres de l'écran.
// Un non-admin reçoit une 404, comme pour les pages.
export async function GET(requete: Request) {
  if (!(await adminConnecte())) notFound();
  const parametres = Object.fromEntries(new URL(requete.url).searchParams);
  const lignes = filtrer(await chargerClients(), lireFiltres(parametres));

  // Point-virgule : Excel en français ouvre le fichier directement.
  const cellule = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    // Une cellule qui commence par = + - @ serait lue comme une formule
    // (sauf un numéro de téléphone : « +243 81… »).
    const sure = /^[=+\-@]/.test(s) && !/^\+[\d ]+$/.test(s) ? `'${s}` : s;
    return /[";\n\r]/.test(sure) ? `"${sure.replace(/"/g, '""')}"` : sure;
  };
  const entete = ["Entreprise", "Sigle", "RCCM", "E-mail", "Téléphone", "Ville", "Province", "Directeur", "État", "Plan", "Stations", "Mensuel (USD)", "Fin", "Inscrite le", "Dernière activité"];
  const corps = lignes.map((c) =>
    [
      c.nom,
      c.sigle,
      c.rccm,
      c.email,
      c.telephone,
      c.ville,
      c.province,
      c.directeur?.nom,
      LIBELLES_ETAT[c.etat],
      nomPlan(c.plan),
      c.stations,
      c.montantMensuelUsd,
      c.fin?.slice(0, 10),
      c.inscritLe.slice(0, 10),
      (c.derniereActivite ?? c.derniereConnexion)?.slice(0, 10),
    ]
      .map(cellule)
      .join(";"),
  );
  const csv = "\uFEFF" + [entete.join(";"), ...corps].join("\r\n");
  const jour = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ecarto-entreprises-${jour}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
