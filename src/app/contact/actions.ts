"use server";

import { after } from "next/server";
import { cleSecreteConfiguree, createAdminClient } from "@/lib/supabase/admin";
import { essaiIpAutorise } from "@/lib/limites";
import { jetonValide } from "@/lib/anti-robot";
import { alerterMessageContact } from "@/lib/notifications";
import { SUJETS } from "@/lib/contact";

export type EtatContact = {
  envoye?: boolean;
  erreur?: string;
  champ?: string;
  valeurs?: Record<string, string>;
};


const FORMAT_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FORMAT_TELEPHONE = /^\+?[\d\s.-]{9,20}$/;

const texte = (f: FormData, cle: string, max: number) => String(f.get(cle) ?? "").trim().slice(0, max);

// Message du formulaire public : enregistré par le serveur seul, puis
// l'équipe Ecarto est alertée (après la réponse).
export async function envoyerMessage(_etat: EtatContact, formData: FormData): Promise<EtatContact> {
  const m = {
    nom: texte(formData, "nom", 120),
    entreprise: texte(formData, "entreprise", 160) || null,
    telephone: texte(formData, "telephone", 30) || null,
    email: texte(formData, "email", 254) || null,
    sujet: texte(formData, "sujet", 20),
    message: texte(formData, "message", 2000),
  };
  const valeurs = {
    nom: m.nom,
    entreprise: m.entreprise ?? "",
    telephone: m.telephone ?? "",
    email: m.email ?? "",
    sujet: m.sujet,
    message: m.message,
  };
  const faute = (champ: string, erreur: string): EtatContact => ({ champ, erreur, valeurs });

  // Champ piège rempli : un robot. Même réponse qu'une réussite.
  if (texte(formData, "site_web", 200)) return { envoye: true };

  if (m.nom.length < 2) return faute("nom", "Indiquez votre nom.");
  if (!m.telephone && !m.email) return faute("telephone", "Laissez un téléphone ou un e-mail pour que nous puissions vous répondre.");
  if (m.telephone && !FORMAT_TELEPHONE.test(m.telephone)) return faute("telephone", "Téléphone invalide (ex. +243 81 234 5678).");
  if (m.email && !FORMAT_EMAIL.test(m.email)) return faute("email", "E-mail invalide.");
  const sujet = SUJETS.find((s) => s.valeur === m.sujet);
  if (!sujet) return faute("sujet", "Choisissez un sujet.");
  if (m.message.length < 10) return faute("message", "Votre message est trop court (10 caractères au moins).");

  if (!jetonValide(formData, "contact")) {
    return { erreur: "Le formulaire a expiré ou a été envoyé trop vite. Rechargez la page et réessayez.", valeurs };
  }
  if (!cleSecreteConfiguree()) return { erreur: "Le formulaire n’est pas encore ouvert. Réessayez plus tard.", valeurs };
  if (!(await essaiIpAutorise("contact", 5, 60))) {
    return { erreur: "Trop de messages depuis cette connexion. Réessayez dans une heure.", valeurs };
  }

  const { error } = await createAdminClient().from("messages_contact").insert(m);
  if (error) return { erreur: "Le message n’a pas pu être envoyé. Réessayez dans un instant.", valeurs };

  after(() => alerterMessageContact({ ...m, sujet: sujet.libelle }));
  return { envoye: true };
}
