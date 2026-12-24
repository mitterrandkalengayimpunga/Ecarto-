"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as clientJetable } from "@supabase/supabase-js";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";
import { essaiIpAutorise } from "@/lib/limites";
import { interfaceDuRole, lireSession } from "@/lib/membre";
import { ancienMotDePassePompiste, codeTropSimple, FORMAT_CODE_PERSONNEL, motDePassePompiste } from "@/lib/pompiste";
import { motDePasseFort } from "@/lib/inscription";

export type EtatMotDePasse = { erreur?: string };

// Vérifie un mot de passe sans toucher à la session en cours : client
// jetable, sans cookie, déconnecté aussitôt (portée locale).
async function motDePasseCorrect(email: string, candidats: string[]): Promise<boolean> {
  for (const motDePasse of candidats) {
    const client = clientJetable(supabaseUrl(), supabasePublishableKey(), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { error } = await client.auth.signInWithPassword({ email, password: motDePasse });
    if (!error) {
      await client.auth.signOut({ scope: "local" });
      return true;
    }
  }
  return false;
}

export async function changerMotDePasse(
  _etat: EtatMotDePasse,
  formData: FormData,
): Promise<EtatMotDePasse> {
  const nouveau = String(formData.get("nouveau") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");

  const session = await lireSession();
  if (!session) redirect("/connexion");
  const supabase = await createClient();
  const pompiste = session.membre?.role === "vendeur";

  // Hors mot de passe provisoire, l'ancien est exigé : une session laissée
  // ouverte ne suffit pas pour s'approprier le compte.
  if (!session.provisoire) {
    const actuel = String(formData.get("actuel") ?? "");
    if (!actuel || actuel.length > 72) return { erreur: pompiste ? "Saisissez votre code actuel." : "Saisissez votre mot de passe actuel." };
    if (!(await essaiIpAutorise("mot-de-passe", 10, 15))) return { erreur: "Trop d’essais. Réessayez dans un quart d’heure." };
    let candidats = [actuel];
    if (pompiste && session.membre) {
      const { data: e } = await supabase.from("entreprises").select("code_connexion").eq("id", session.membre.entreprise_id).single();
      candidats = e ? [motDePassePompiste(e.code_connexion, session.membre.matricule, actuel), ancienMotDePassePompiste(e.code_connexion, actuel)] : [];
    }
    if (!(await motDePasseCorrect(session.email, candidats))) {
      return { erreur: pompiste ? "Code actuel incorrect." : "Mot de passe actuel incorrect." };
    }
  }

  // Le pompiste choisit un code à 6 chiffres ; les autres un mot de passe.
  let motDePasse = nouveau;
  if (pompiste && session.membre) {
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
  // Nouveau jeton, sans le drapeau ; les autres appareils sont déconnectés.
  await supabase.auth.refreshSession();
  await supabase.auth.signOut({ scope: "others" });

  redirect(session.membre ? interfaceDuRole(session.membre.role) : "/tableau-de-bord");
}
