"use server";

import { redirect } from "next/navigation";
import { essaiIpAutorise } from "@/lib/limites";
import { cleSecreteConfiguree, createAdminClient } from "@/lib/supabase/admin";
import { verifierJeton } from "@/lib/verification-email";

// Confirmation de l'e-mail de l'entreprise (bouton de /verifier-email).
// Un bouton plutôt qu'un simple clic sur le lien : les antivirus de
// messagerie ouvrent les liens tout seuls, ils ne soumettent pas de formulaire.
export async function confirmerEmail(formData: FormData): Promise<void> {
  const id = String(formData.get("d") ?? "");
  const jeton = String(formData.get("t") ?? "").slice(0, 200);
  const retour = (etat: string) =>
    redirect(`/verifier-email?d=${encodeURIComponent(id)}&t=${encodeURIComponent(jeton)}&etat=${etat}`);

  if (!/^[0-9a-f-]{36}$/.test(id) || !cleSecreteConfiguree()) retour("invalide");
  if (!(await essaiIpAutorise("verification-email", 20, 15))) retour("trop");

  const admin = createAdminClient();
  const { data: demande } = await admin
    .from("demandes_inscription")
    .select("id, email, email_verifie_le")
    .eq("id", id)
    .maybeSingle();
  if (!demande) retour("invalide");
  const resultat = verifierJeton(demande!.id, demande!.email, jeton);
  if (resultat !== "valide") retour(resultat);

  if (!demande!.email_verifie_le) {
    const { error } = await admin
      .from("demandes_inscription")
      .update({ email_verifie_le: new Date().toISOString() })
      .eq("id", id)
      .is("email_verifie_le", null);
    if (error) retour("erreur");
  }
  retour("confirme");
}
