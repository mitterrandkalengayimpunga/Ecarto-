"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { estDirection, lireSessionActive } from "@/lib/membre";

export type EtatFormulaire = { erreur?: string; ok?: string };

// Ces contrôles évitent un aller-retour inutile. La vraie barrière reste
// la RLS : un vendeur qui appellerait cette action directement serait
// refusé par la base.
async function directionOuErreur() {
  const session = await lireSessionActive();
  if (!session?.membre || !estDirection(session.membre)) {
    return { erreur: "Accès réservé à la direction." } as const;
  }
  return { membre: session.membre } as const;
}

export async function ajouterStation(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const acces = await directionOuErreur();
  if ("erreur" in acces) return { erreur: acces.erreur };

  const nom = String(formData.get("nom") ?? "").trim().slice(0, 80);
  const ville = String(formData.get("ville") ?? "").trim().slice(0, 80) || null;
  const adresse = String(formData.get("adresse") ?? "").trim().slice(0, 200) || null;
  if (!nom) return { erreur: "Le nom de la station est obligatoire." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("stations")
    .insert({ entreprise_id: acces.membre.entreprise_id, nom, ville, adresse });
  if (error) return { erreur: "La station n’a pas pu être ajoutée." };

  revalidatePath("/stations");
  return { ok: `Station « ${nom} » ajoutée.` };
}

export async function supprimerStation(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const acces = await directionOuErreur();
  if ("erreur" in acces) return { erreur: acces.erreur };

  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("stations")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) {
    // 23503 : des cuves, des pistolets, des postes ou des membres y sont rattachés.
    if (error.code === "23503") {
      return {
        erreur:
          "Cette station a des cuves, des pistolets, des membres ou un historique : elle ne peut pas être supprimée.",
      };
    }
    return { erreur: "La station n’a pas pu être supprimée." };
  }
  if (!count) return { erreur: "Station introuvable." };

  revalidatePath("/stations");
  return { ok: "Station supprimée." };
}

// ---------------------------------------------------------------------
// Réglages d'une station : cuves (avec barème), pistolets, prix du litre.
// La RLS ne laisse écrire que la direction de l'entreprise ; les triggers
// imposent l'entreprise de la station et la cuve d'un pistolet dans sa station.
// ---------------------------------------------------------------------

const PRODUITS = ["essence", "gasoil", "petrole"] as const;
type ProduitSaisi = (typeof PRODUITS)[number];

function nombre(v: FormDataEntryValue | null): number | null {
  const texte = String(v ?? "").replace(/\s/g, "").replace(",", ".");
  if (!texte) return null;
  const n = Number(texte);
  return Number.isFinite(n) ? n : null;
}

// « 0 0 », « 50 4200 »… une ligne par point : hauteur en cm, puis litres.
function lireBareme(texte: string): { points: { cm: number; litres: number }[] } | { erreur: string } {
  const points: { cm: number; litres: number }[] = [];
  for (const ligne of texte.split(/\r?\n/)) {
    const propre = ligne.trim();
    if (!propre) continue;
    const morceaux = propre.split(/[\s;:=]+/).map((m) => Number(m.replace(",", ".")));
    if (morceaux.length !== 2 || morceaux.some((n) => !Number.isFinite(n) || n < 0)) {
      return { erreur: `Ligne du barème illisible : « ${propre} ». Écrivez la hauteur en cm puis les litres, par exemple « 50 4200 ».` };
    }
    points.push({ cm: morceaux[0], litres: morceaux[1] });
  }
  points.sort((a, b) => a.cm - b.cm);
  if (points.length < 2) return { erreur: "Le barème doit avoir au moins 2 lignes." };
  for (let i = 1; i < points.length; i++) {
    if (points[i].cm === points[i - 1].cm) return { erreur: `La hauteur ${points[i].cm} cm apparaît deux fois dans le barème.` };
    if (points[i].litres < points[i - 1].litres) return { erreur: "Dans le barème, les litres doivent augmenter avec la hauteur." };
  }
  return { points };
}

export async function ajouterCuve(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await directionOuErreur();
  if ("erreur" in acces) return { erreur: acces.erreur };

  const stationId = String(formData.get("station_id") ?? "");
  const nom = String(formData.get("nom") ?? "").trim().slice(0, 60) || null;
  const produit = String(formData.get("produit") ?? "") as ProduitSaisi;
  const capacite = nombre(formData.get("capacite"));
  if (!PRODUITS.includes(produit)) return { erreur: "Choisissez le produit de la cuve." };
  if (!capacite || capacite <= 0) return { erreur: "La capacité doit être un nombre de litres positif." };
  const bareme = lireBareme(String(formData.get("bareme") ?? ""));
  if ("erreur" in bareme) return { erreur: bareme.erreur };
  if (bareme.points[bareme.points.length - 1].litres > capacite) {
    return { erreur: "Le barème dépasse la capacité de la cuve." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("cuves").insert({
    entreprise_id: acces.membre.entreprise_id,
    station_id: stationId,
    nom,
    produit,
    capacite_litres: capacite,
    bareme: bareme.points,
  });
  if (error) return { erreur: "La cuve n’a pas pu être ajoutée." };
  revalidatePath(`/stations/${stationId}`);
  return { ok: "Cuve ajoutée." };
}

export async function modifierBareme(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await directionOuErreur();
  if ("erreur" in acces) return { erreur: acces.erreur };

  const id = String(formData.get("id") ?? "");
  const stationId = String(formData.get("station_id") ?? "");
  const bareme = lireBareme(String(formData.get("bareme") ?? ""));
  if ("erreur" in bareme) return { erreur: bareme.erreur };

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("cuves")
    .update({ bareme: bareme.points }, { count: "exact" })
    .eq("id", id);
  if (error || !count) return { erreur: "Le barème n’a pas pu être enregistré." };
  revalidatePath(`/stations/${stationId}`);
  return { ok: "Barème enregistré." };
}

export async function ajouterPistolet(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await directionOuErreur();
  if ("erreur" in acces) return { erreur: acces.erreur };

  const stationId = String(formData.get("station_id") ?? "");
  const cuveId = String(formData.get("cuve_id") ?? "");
  const numero = String(formData.get("numero") ?? "").trim().slice(0, 20);
  const index = nombre(formData.get("index")) ?? 0;
  const indexMax = nombre(formData.get("index_max"));
  if (!numero) return { erreur: "Donnez le numéro du pistolet (ex. P1)." };
  if (!cuveId) return { erreur: "Choisissez la cuve où tire ce pistolet." };
  if (index < 0) return { erreur: "L’index ne peut pas être négatif." };
  if (indexMax !== null && indexMax <= index) return { erreur: "La valeur maximale du compteur doit dépasser l’index actuel." };

  const supabase = await createClient();
  const { error } = await supabase.from("pistolets").insert({
    entreprise_id: acces.membre.entreprise_id,
    station_id: stationId,
    cuve_id: cuveId,
    numero,
    dernier_index: index,
    index_max: indexMax,
  });
  if (error) {
    if (error.code === "23505") return { erreur: `Le pistolet « ${numero} » existe déjà dans cette station.` };
    return { erreur: "Le pistolet n’a pas pu être ajouté." };
  }
  revalidatePath(`/stations/${stationId}`);
  return { ok: `Pistolet « ${numero} » ajouté.` };
}

export async function basculerPistolet(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await directionOuErreur();
  if ("erreur" in acces) return { erreur: acces.erreur };

  const id = String(formData.get("id") ?? "");
  const stationId = String(formData.get("station_id") ?? "");
  const actif = formData.get("actif") === "1";
  const supabase = await createClient();
  const { error, count } = await supabase.from("pistolets").update({ actif }, { count: "exact" }).eq("id", id);
  if (error || !count) return { erreur: "Le pistolet n’a pas pu être modifié." };
  revalidatePath(`/stations/${stationId}`);
  return { ok: actif ? "Pistolet remis en service." : "Pistolet mis hors service." };
}

export async function fixerPrix(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await directionOuErreur();
  if ("erreur" in acces) return { erreur: acces.erreur };

  const produit = String(formData.get("produit") ?? "") as ProduitSaisi;
  const prix = nombre(formData.get("prix"));
  const depuis = String(formData.get("depuis") ?? "");
  if (!PRODUITS.includes(produit)) return { erreur: "Choisissez le produit." };
  if (!prix || prix <= 0 || !Number.isInteger(prix)) return { erreur: "Le prix du litre est un nombre entier de francs." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(depuis)) return { erreur: "Donnez la date à partir de laquelle ce prix s’applique." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("prix_produits")
    .upsert(
      { entreprise_id: acces.membre.entreprise_id, produit, prix_litre: prix, depuis },
      { onConflict: "entreprise_id,produit,depuis" },
    );
  if (error) return { erreur: "Le prix n’a pas pu être enregistré." };
  revalidatePath("/stations");
  return { ok: "Prix enregistré." };
}
