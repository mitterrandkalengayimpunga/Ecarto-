"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type EtatMotDePasse = { erreur?: string };

export async function changerMotDePasse(
  _etat: EtatMotDePasse,
  formData: FormData,
): Promise<EtatMotDePasse> {
  const nouveau = String(formData.get("nouveau") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  if (nouveau.length < 10) return { erreur: "Au moins 10 caractères." };
  if (nouveau !== confirmation) return { erreur: "Les deux saisies ne sont pas identiques." };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/connexion");

  const { error } = await supabase.auth.updateUser({ password: nouveau });
  if (error) {
    return {
      erreur:
        error.code === "same_password"
          ? "Choisissez un mot de passe différent du provisoire."
          : "Le mot de passe n'a pas pu être changé.",
    };
  }

  // Lever le drapeau : seul le serveur (clé secrète) peut modifier app_metadata.
  const admin = createAdminClient();
  await admin.auth.admin.updateUserById(userId, {
    app_metadata: { mot_de_passe_provisoire: false },
  });
  // Nouveau jeton, sans le drapeau.
  await supabase.auth.refreshSession();

  redirect("/tableau-de-bord");
}
