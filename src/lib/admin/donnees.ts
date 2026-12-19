import "server-only";

import { cache } from "react";
import { exigerAdmin } from "@/lib/admin/porte";
import {
  etatAbonnement,
  finAbonnement,
  montantMensuelUsd,
  type AbonnementBrut,
  type EtatAbonnement,
} from "@/lib/admin/abonnement";
import { cleSecreteConfiguree, createAdminClient } from "@/lib/supabase/admin";

// Lectures « toutes les entreprises » de l'espace admin. Elles passent par
// le client à clé secrète (qui ignore la RLS), et SEULEMENT après
// exigerAdmin() : chaque fonction revérifie, même si le layout l'a fait.

export class CleManquante extends Error {
  constructor() {
    super("La clé secrète Supabase (SUPABASE_SECRET_KEY) n'est pas configurée sur le serveur.");
  }
}

async function clientAdmin() {
  await exigerAdmin();
  if (!cleSecreteConfiguree()) throw new CleManquante();
  return createAdminClient();
}

type Compte = { email: string | null; derniereConnexion: string | null };

// Comptes Auth (e-mail, dernière connexion), par pages de 1 000.
const comptes = cache(async (): Promise<Map<string, Compte>> => {
  const admin = await clientAdmin();
  const carte = new Map<string, Compte>();
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    for (const u of data.users) carte.set(u.id, { email: u.email ?? null, derniereConnexion: u.last_sign_in_at ?? null });
    if (data.users.length < 1000) break;
  }
  return carte;
});

export type Client = {
  id: string;
  nom: string;
  sigle: string | null;
  rccm: string | null;
  ville: string | null;
  province: string | null;
  adresse: string | null;
  telephone: string | null;
  email: string | null;
  inscritLe: string;
  plan: string;
  statut: string | null;
  etat: EtatAbonnement;
  fin: string | null;
  motifSuspension: string | null;
  stations: number;
  membresActifs: number;
  directeur: { nom: string; telephone: string | null } | null;
  derniereConnexion: string | null;
  derniereActivite: string | null;
  montantMensuelUsd: number;
};

const plusRecent = (a: string | null, b: string | null) => (!a ? b : !b ? a : a > b ? a : b);

export const chargerClients = cache(async (): Promise<Client[]> => {
  const admin = await clientAdmin();
  const [entreprises, abonnements, stations, membres, carteComptes] = await Promise.all([
    admin
      .from("entreprises")
      .select("id, nom, sigle, rccm, ville, province, adresse, telephone, email, cree_le")
      .order("cree_le", { ascending: false }),
    admin.from("abonnements").select("entreprise_id, plan, statut, essai_fin, fin_periode, motif_suspension"),
    admin.from("stations").select("entreprise_id"),
    admin.from("membres").select("entreprise_id, user_id, role, nom_complet, telephone, actif, derniere_activite"),
    comptes(),
  ]);
  for (const r of [entreprises, abonnements, stations, membres]) if (r.error) throw r.error;

  const maintenant = Date.now();
  const abonnementDe = new Map((abonnements.data ?? []).map((a) => [a.entreprise_id, a]));
  const nbStations = new Map<string, number>();
  for (const s of stations.data ?? []) nbStations.set(s.entreprise_id, (nbStations.get(s.entreprise_id) ?? 0) + 1);

  return (entreprises.data ?? []).map((e) => {
    const a = abonnementDe.get(e.id) ?? null;
    const siens = (membres.data ?? []).filter((m) => m.entreprise_id === e.id);
    const dg = siens.find((m) => m.role === "directeur_general" && m.actif) ?? null;
    let derniereConnexion: string | null = null;
    let derniereActivite: string | null = null;
    for (const m of siens) {
      derniereConnexion = plusRecent(derniereConnexion, carteComptes.get(m.user_id)?.derniereConnexion ?? null);
      derniereActivite = plusRecent(derniereActivite, m.derniere_activite);
    }
    const plan = a?.plan ?? "station";
    const n = nbStations.get(e.id) ?? 0;
    return {
      id: e.id,
      nom: e.nom,
      sigle: e.sigle,
      rccm: e.rccm,
      ville: e.ville,
      province: e.province,
      adresse: e.adresse,
      telephone: e.telephone,
      email: e.email,
      inscritLe: e.cree_le,
      plan,
      statut: a?.statut ?? null,
      etat: etatAbonnement(a as AbonnementBrut | null, maintenant),
      fin: finAbonnement(a as AbonnementBrut | null),
      motifSuspension: a?.motif_suspension ?? null,
      stations: n,
      membresActifs: siens.filter((m) => m.actif).length,
      directeur: dg ? { nom: dg.nom_complet, telephone: dg.telephone } : null,
      derniereConnexion,
      derniereActivite,
      montantMensuelUsd: montantMensuelUsd(plan, n),
    };
  });
});

export type Paiement = {
  id: string;
  entrepriseId: string;
  entreprise: string;
  montantCentimes: number;
  devise: string;
  fournisseur: string;
  reference: string;
  statut: string;
  jours: number | null;
  recuLe: string;
};

export const chargerPaiements = cache(async (entrepriseId?: string): Promise<Paiement[]> => {
  const admin = await clientAdmin();
  let q = admin
    .from("paiements")
    .select("id, entreprise_id, montant_centimes, devise, fournisseur, reference, statut, jours, recu_le, entreprises(nom)")
    .order("recu_le", { ascending: false })
    .limit(500);
  if (entrepriseId) q = q.eq("entreprise_id", entrepriseId);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map((p) => ({
    id: p.id,
    entrepriseId: p.entreprise_id,
    entreprise: p.entreprises?.nom ?? "—",
    montantCentimes: p.montant_centimes,
    devise: p.devise,
    fournisseur: p.fournisseur,
    reference: p.reference,
    statut: p.statut,
    jours: p.jours,
    recuLe: p.recu_le,
  }));
});

export type LigneJournal = {
  id: number;
  action: string;
  entrepriseId: string | null;
  entreprise: string | null;
  admin: string;
  details: Record<string, unknown>;
  le: string;
};

export const chargerJournal = cache(async (entrepriseId?: string): Promise<LigneJournal[]> => {
  const admin = await clientAdmin();
  let q = admin
    .from("journal_admin")
    .select("id, action, entreprise_id, admin_id, details, cree_le, entreprises(nom)")
    .order("cree_le", { ascending: false })
    .limit(500);
  if (entrepriseId) q = q.eq("entreprise_id", entrepriseId);
  const [{ data, error }, carte] = await Promise.all([q, comptes()]);
  if (error) throw error;
  return (data ?? []).map((l) => ({
    id: l.id,
    action: l.action,
    entrepriseId: l.entreprise_id,
    entreprise: l.entreprises?.nom ?? null,
    admin: carte.get(l.admin_id)?.email ?? "admin",
    details: (l.details ?? {}) as Record<string, unknown>,
    le: l.cree_le,
  }));
});

export const compterDemandesEnAttente = cache(async (): Promise<number> => {
  const admin = await clientAdmin();
  const { count } = await admin
    .from("demandes_inscription")
    .select("id", { count: "exact", head: true })
    .eq("statut", "en_attente");
  return count ?? 0;
});

// Chiffres d'usage d'une entreprise dans Ecarto (fiche client).
export async function chargerUsage(entrepriseId: string) {
  const admin = await clientAdmin();
  const il30 = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const [stations, membres, postes, postes30] = await Promise.all([
    admin.from("stations").select("id, nom, ville").eq("entreprise_id", entrepriseId).order("nom"),
    admin.from("membres").select("role, actif").eq("entreprise_id", entrepriseId),
    admin.from("postes").select("id", { count: "exact", head: true }).eq("entreprise_id", entrepriseId),
    admin
      .from("postes")
      .select("id", { count: "exact", head: true })
      .eq("entreprise_id", entrepriseId)
      .gte("cree_le", il30),
  ]);
  const roles = new Map<string, number>();
  for (const m of membres.data ?? []) if (m.actif) roles.set(m.role, (roles.get(m.role) ?? 0) + 1);
  return {
    stations: stations.data ?? [],
    roles: [...roles.entries()],
    postes: postes.count ?? 0,
    postes30: postes30.count ?? 0,
  };
}
