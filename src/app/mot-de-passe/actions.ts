"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { interfaceDuRole, lireSession } from "@/lib/membre";
import { codeTropSimple, FORMAT_CODE_PERSONNEL, motDePassePompiste } from "@/lib/pompiste";
import { motDePasseFort } from "@/lib/inscription";

export type EtatMotDePasse = { erreur?: string };

export async function changerMotDePasse(
  _etat: EtatMotDePasse,
  formData: FormData,
): Promise<EtatMotDePasse> {
  const nouveau = String(formData.get("nouveau") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");

  const session = await lireSession();
  if (!session) redirect("/connexion");
  const supabase = await createClient();

  // Le pompiste choisit un code à 6 chiffres ; les autres un mot de passe.
  let motDePasse = nouveau;
  if (session.membre?.role === "vendeur") {
    if (!FORMAT_CODE_PERSONNEL.test(nouveau)) return { erreur: "Le code a exactement 6 chiffres." };
    if (codeTropSimple(nouveau)) return { erreur: "Code trop simple (ex. 123456, 000000). Choisissez-en un autre." };
    if (nouveau !== confirmation) return { erreur: "Les deux saisies ne sont pas identiques." };
    const { data: entreprise } = await supabase
      .from("entreprises")
      .select("code_connexion")
      .eq("id", session.membre.entreprise_id)
      .single();
    if (!entreprise) return { erreur: "Le code n’a pas pu être changé." };
    motDePasse = motDePassePompiste(entreprise.code_connexion, session.membre.matricule, nouveau);
  } else {
    if (!motDePasseFort(nouveau, session.email)) {
      return { erreur: "Au moins 12 caractères, avec une majuscule, une minuscule, un chiffre et un symbole." };
    }
    if (nouveau !== confirmation) return { erreur: "Les deux saisies ne sont pas identiques." };
  }

  const { error } = await supabase.auth.updateUser({ password: motDePasse });
  if (error) {
    return {
      erreur:
        error.code === "same_password"
          ? "Choisissez un code ou un mot de passe différent du provisoire."
          : "Le changement n’a pas pu être enregistré.",
    };
  }

  // Lever le drapeau : seul le serveur (clé secrète) peut modifier app_metadata.
  const admin = createAdminClient();
  await admin.auth.admin.updateUserById(session.userId, {
    app_metadata: { mot_de_passe_provisoire: false },
  });
  // Nouveau jeton, sans le drapeau.
  await supabase.auth.refreshSession();

  redirect(session.membre ? interfaceDuRole(session.membre.role) : "/tableau-de-bord");
}
