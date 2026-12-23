import type { Client } from "@/lib/admin/donnees";
import type { EtatAbonnement } from "@/lib/admin/abonnement";

// Recherche, filtres et tri de la liste des entreprises, partagés par la page
// et par l'export CSV (mêmes lignes à l'écran et dans le fichier).

export const TRIS = {
  recent: "Inscription récente",
  ancien: "Inscription ancienne",
  nom: "Nom (A → Z)",
  fin: "Fin d’abonnement proche",
  activite: "Dernière activité",
} as const;
export type Tri = keyof typeof TRIS;

export type Filtres = { q: string; etat: EtatAbonnement | ""; plan: string; tri: Tri; page: number };

const premier = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const ETATS: EtatAbonnement[] = ["essai", "actif", "expire_bientot", "expire", "suspendu", "sans"];

export function lireFiltres(sp: Record<string, string | string[] | undefined>): Filtres {
  const etat = premier(sp.etat) as EtatAbonnement;
  const tri = premier(sp.tri) as Tri;
  const page = Number.parseInt(premier(sp.page), 10);
  return {
    q: premier(sp.q).trim().slice(0, 100),
    etat: ETATS.includes(etat) ? etat : "",
    plan: ["station", "reseau"].includes(premier(sp.plan)) ? premier(sp.plan) : "",
    tri: tri in TRIS ? tri : "recent",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

const sansAccents = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function filtrer(clients: Client[], f: Filtres): Client[] {
  const q = sansAccents(f.q);
  const chiffres = f.q.replace(/\D/g, "");
  const garde = clients.filter((c) => {
    if (f.etat && c.etat !== f.etat) return false;
    if (f.plan && c.plan !== f.plan) return false;
    if (!q) return true;
    const texte = sansAccents([c.nom, c.sigle, c.email, c.rccm, c.ville, c.directeur?.nom].filter(Boolean).join(" "));
    if (texte.includes(q)) return true;
    return chiffres.length >= 4 && [c.telephone, c.directeur?.telephone].some((t) => (t ?? "").replace(/\D/g, "").includes(chiffres));
  });
  const cle = (c: Client) => c.derniereActivite ?? c.derniereConnexion ?? "";
  return garde.sort((a, b) => {
    switch (f.tri) {
      case "ancien":
        return a.inscritLe.localeCompare(b.inscritLe);
      case "nom":
        return a.nom.localeCompare(b.nom, "fr");
      case "fin":
        return (a.fin ?? "9999").localeCompare(b.fin ?? "9999");
      case "activite":
        return cle(b).localeCompare(cle(a));
      default:
        return b.inscritLe.localeCompare(a.inscritLe);
    }
  });
}

// Lien vers la liste en gardant les autres filtres.
export function lienListe(f: Filtres, change: Partial<Filtres>, base = "/admin/entreprises"): string {
  const n = { ...f, ...change };
  const p = new URLSearchParams();
  if (n.q) p.set("q", n.q);
  if (n.etat) p.set("etat", n.etat);
  if (n.plan) p.set("plan", n.plan);
  if (n.tri !== "recent") p.set("tri", n.tri);
  if (n.page > 1) p.set("page", String(n.page));
  const s = p.toString();
  return s ? `${base}?${s}` : base;
}
