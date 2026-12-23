"use server";

import { revalidatePath } from "next/cache";
import { adminConnecte } from "@/lib/admin/porte";
import { FOURNISSEURS, PLANS } from "@/lib/admin/abonnement";
import { cleSecreteConfiguree, createAdminClient } from "@/lib/supabase/admin";

export type EtatAction = { erreur?: string; ok?: string };

function texte(f: FormData, nom: string, max = 200): string {
  return String(f.get(nom) ?? "").trim().slice(0, max);
}

// Chaque action revérifie que l'auteur est admin (porte n° 3) ; la base le
// revérifie encore (les fonctions admin_* refusent un non-admin).
async function preparer(): Promise<{ admin: ReturnType<typeof createAdminClient>; userId: string } | EtatAction> {
  const userId = await adminConnecte();
  if (!userId) return { erreur: "Action réservée à l’admin d’Ecarto." };
  if (!cleSecreteConfiguree()) return { erreur: "Clé secrète Supabase absente sur le serveur : rien n’a été fait." };
  return { admin: createAdminClient(), userId };
}

function rafraichir(entreprise: string) {
  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/entreprises/${entreprise}`);
}

function messageErreur(message: string, defaut: string): string {
  if (message.includes("paiements_fournisseur_reference_key")) return "Cette référence de paiement a déjà été utilisée.";
  if (message.includes("Réservé à un admin")) return "Action réservée à l’admin d’Ecarto.";
  if (message.includes("suspendu se réactive")) return "Un abonnement suspendu se réactive avec un paiement (Activer 30 jours).";
  return defaut;
}

export async function activer(_e: EtatAction, f: FormData): Promise<EtatAction> {
  const p = await preparer();
  if (!("admin" in p)) return p;
  const entreprise = texte(f, "entreprise", 40);
  const reference = texte(f, "reference", 80).toUpperCase();
  const fournisseur = texte(f, "fournisseur", 20);
  const montant = Number(texte(f, "montant", 12).replace(",", "."));
  if (reference.length < 3) return { erreur: "La référence du paiement est obligatoire (3 caractères au moins)." };
  if (!(fournisseur in FOURNISSEURS)) return { erreur: "Choisissez le moyen de paiement." };
  if (!Number.isFinite(montant) || montant <= 0 || montant > 1_000_000) return { erreur: "Montant invalide." };

  const { data: fin, error } = await p.admin.rpc("admin_activer", {
    p_admin: p.userId,
    p_entreprise: entreprise,
    p_jours: 30,
    p_reference: reference,
    p_fournisseur: fournisseur,
    p_montant_centimes: Math.round(montant * 100),
    p_devise: "USD",
  });
  if (error) return { erreur: messageErreur(error.message, "L’activation a échoué. Rien n’a été enregistré.") };
  rafraichir(entreprise);
  return { ok: `Abonnement actif jusqu’au ${new Date(fin as string).toLocaleDateString("fr-FR")}.` };
}

export async function prolonger(_e: EtatAction, f: FormData): Promise<EtatAction> {
  const p = await preparer();
  if (!("admin" in p)) return p;
  const entreprise = texte(f, "entreprise", 40);
  const motif = texte(f, "motif", 300);
  if (motif.length < 3) return { erreur: "Indiquez le motif de la prolongation." };
  const { data: fin, error } = await p.admin.rpc("admin_prolonger", {
    p_admin: p.userId,
    p_entreprise: entreprise,
    p_jours: 30,
    p_motif: motif,
  });
  if (error) return { erreur: messageErreur(error.message, "La prolongation a échoué.") };
  rafraichir(entreprise);
  return { ok: `Prolongé jusqu’au ${new Date(fin as string).toLocaleDateString("fr-FR")}.` };
}

export async function changerPlan(_e: EtatAction, f: FormData): Promise<EtatAction> {
  const p = await preparer();
  if (!("admin" in p)) return p;
  const entreprise = texte(f, "entreprise", 40);
  const plan = texte(f, "plan", 20);
  if (!(plan in PLANS)) return { erreur: "Plan inconnu." };
  const { error } = await p.admin.rpc("admin_changer_plan", { p_admin: p.userId, p_entreprise: entreprise, p_plan: plan });
  if (error) return { erreur: messageErreur(error.message, "Le changement de plan a échoué.") };
  rafraichir(entreprise);
  return { ok: `Plan changé : ${PLANS[plan].nom}.` };
}

export async function suspendre(_e: EtatAction, f: FormData): Promise<EtatAction> {
  const p = await preparer();
  if (!("admin" in p)) return p;
  const entreprise = texte(f, "entreprise", 40);
  const motif = texte(f, "motif", 300);
  if (motif.length < 3) return { erreur: "Indiquez le motif de la suspension." };
  const { error } = await p.admin.rpc("admin_suspendre", { p_admin: p.userId, p_entreprise: entreprise, p_motif: motif });
  if (error) return { erreur: messageErreur(error.message, "La suspension a échoué.") };
  rafraichir(entreprise);
  return { ok: "Abonnement suspendu." };
}
