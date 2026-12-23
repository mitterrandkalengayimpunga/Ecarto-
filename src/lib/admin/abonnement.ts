// Calculs de l'espace admin, partagés entre serveur et navigateur.
// L'état « expiré » ou « expire bientôt » se calcule, il ne se stocke pas.

import { siteConfig } from "@/config/site";

export type StatutAbonnement = "essai" | "actif" | "suspendu";
export type EtatAbonnement = "essai" | "actif" | "expire_bientot" | "expire" | "suspendu" | "sans";

export const LIBELLES_ETAT: Record<EtatAbonnement, string> = {
  essai: "Essai",
  actif: "Actif",
  expire_bientot: "Expire bientôt",
  expire: "Expiré",
  suspendu: "Suspendu",
  sans: "Sans abonnement",
};

// Couleurs lisibles (contraste AA : texte 700-900 sur fond 50-100), et le
// point de couleur du badge. La couleur n'est jamais seule : le mot suit.
export const COULEURS_ETAT: Record<EtatAbonnement, string> = {
  essai: "bg-sky-50 text-sky-800 ring-sky-200/80",
  actif: "bg-emerald-50 text-emerald-800 ring-emerald-200/80",
  expire_bientot: "bg-amber-50 text-amber-900 ring-amber-200/80",
  expire: "bg-red-50 text-red-800 ring-red-200/80",
  suspendu: "bg-slate-100 text-slate-700 ring-slate-200",
  sans: "bg-slate-100 text-slate-700 ring-slate-200",
};
export const POINTS_ETAT: Record<EtatAbonnement, string> = {
  essai: "bg-sky-500",
  actif: "bg-emerald-500",
  expire_bientot: "bg-amber-500",
  expire: "bg-red-500",
  suspendu: "bg-slate-400",
  sans: "bg-slate-400",
};

export const JOUR = 86_400_000;

export type AbonnementBrut = {
  statut: string;
  plan: string;
  essai_fin: string | null;
  fin_periode: string | null;
};

// Date de fin qui compte : celle de l'essai, ou celle de la période payée.
export function finAbonnement(a: AbonnementBrut | null): string | null {
  if (!a) return null;
  return a.statut === "essai" ? a.essai_fin : a.statut === "actif" ? a.fin_periode : null;
}

export function etatAbonnement(a: AbonnementBrut | null, maintenant: number): EtatAbonnement {
  if (!a) return "sans";
  if (a.statut === "suspendu") return "suspendu";
  const fin = finAbonnement(a);
  if (!fin) return "expire";
  const reste = new Date(fin).getTime() - maintenant;
  if (reste <= 0) return "expire";
  if (a.statut === "essai") return "essai";
  return reste <= 7 * JOUR ? "expire_bientot" : "actif";
}

export const PLANS = Object.fromEntries(siteConfig.plans.map((p) => [p.id, p])) as Record<
  string,
  (typeof siteConfig.plans)[number]
>;

export function nomPlan(plan: string): string {
  return PLANS[plan]?.nom ?? plan;
}

// Montant mensuel en dollars : prix du plan × nombre de stations (au moins 1).
export function montantMensuelUsd(plan: string, stations: number): number {
  return (PLANS[plan]?.prixUsd ?? 0) * Math.max(1, stations);
}

export const FOURNISSEURS = {
  mpesa: "M-Pesa",
  orange_money: "Orange Money",
  airtel_money: "Airtel Money",
  virement: "Virement bancaire",
  manuel: "Manuel",
} as const;
export type Fournisseur = keyof typeof FOURNISSEURS;

export const LIBELLES_STATUT_PAIEMENT: Record<string, string> = {
  confirme: "Confirmé",
  a_verifier: "À vérifier",
  annule: "Annulé",
};

export const LIBELLES_ACTIONS: Record<string, string> = {
  activer: "Activation",
  prolonger: "Prolongation",
  changer_plan: "Changement de plan",
  suspendre: "Suspension",
};

// ---- Formats français ------------------------------------------------

const dateCourte = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Kinshasa" });
const dateHeure = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Kinshasa",
});
const nombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

export const date = (iso: string | null) => (iso ? dateCourte.format(new Date(iso)) : "—");
export const dateEtHeure = (iso: string | null) => (iso ? dateHeure.format(new Date(iso)) : "—");

// 4000 centimes USD → « 40 $ » ; CDF → « 15 000 FC ».
export function montant(centimes: number, devise = "USD"): string {
  const v = nombre.format(centimes / 100);
  return devise === "CDF" ? `${v}\u00a0FC` : `${v}\u00a0$`;
}
export const dollars = (v: number) => `${nombre.format(v)}\u00a0$`;

// « il y a 2 h », « il y a 3 j », « jamais ».
export function depuis(iso: string | null, maintenant: number): string {
  if (!iso) return "jamais";
  const s = Math.max(0, (maintenant - new Date(iso).getTime()) / 1000);
  if (s < 60) return "à l’instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)}\u00a0min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)}\u00a0h`;
  if (s < 30 * 86400) return `il y a ${Math.floor(s / 86400)}\u00a0j`;
  return `le ${date(iso)}`;
}

// Dans combien de jours (négatif : depuis combien de jours).
export function joursAvant(iso: string | null, maintenant: number): number | null {
  return iso ? Math.ceil((new Date(iso).getTime() - maintenant) / JOUR) : null;
}

// Lien WhatsApp à partir d'un numéro congolais (+243…).
export function lienWhatsApp(telephone: string | null): string | null {
  const chiffres = (telephone ?? "").replace(/\D/g, "");
  if (chiffres.length < 9) return null;
  const international = chiffres.startsWith("243") ? chiffres : chiffres.startsWith("0") ? `243${chiffres.slice(1)}` : chiffres;
  return `https://wa.me/${international}`;
}

// L'heure de la requête (une lecture par page, hors rendu des composants).
export const instant = (): number => Date.now();
