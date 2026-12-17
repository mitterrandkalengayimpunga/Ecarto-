"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { estDirection, lireSession } from "@/lib/membre";

export type EtatFormulaire = { erreur?: string; ok?: string };

// Ces contrôles évitent un aller-retour inutile. La vraie barrière reste
// la RLS : un vendeur qui appellerait cette action directement serait
// refusé par la base.
async function directionOuErreur() {
  const session = await lireSession();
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

  const nom = String(formData.get("nom") ?? "").trim();
  const ville = String(formData.get("ville") ?? "").trim() || null;
  const adresse = String(formData.get("adresse") ?? "").trim() || null;
  if (!nom) return { erreur: "Le nom de la station est obligatoire." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("stations")
    .insert({ entreprise_id: acces.membre.entreprise_id, nom, ville, adresse });
  if (error) return { erreur: "La station n'a pas pu être ajoutée." };

  revalidatePath("/tableau-de-bord");
  return { ok: `Station « ${nom} » ajoutée.` };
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
          "Cette station a des cuves, des pistolets, des membres ou un historique : elle ne peut pas être supprimée.",
      };
    }
    return { erreur: "La station n'a pas pu être supprimée." };
  }
  if (!count) return { erreur: "Station introuvable." };

  revalidatePath("/tableau-de-bord");
  return { ok: "Station supprimée." };
}
