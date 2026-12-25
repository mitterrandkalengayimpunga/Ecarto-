// Sujets du formulaire de contact (navigateur et serveur).
export const SUJETS = [
  { valeur: "demo", libelle: "Demander une démonstration" },
  { valeur: "tarifs", libelle: "Tarifs et abonnement" },
  { valeur: "assistance", libelle: "Assistance (client Ecarto)" },
  { valeur: "partenariat", libelle: "Partenariat" },
  { valeur: "autre", libelle: "Autre question" },
] as const;

// Coordonnées publiques de l'équipe (facultatives, variables Vercel
// NEXT_PUBLIC_CONTACT_TELEPHONE et NEXT_PUBLIC_CONTACT_EMAIL).
export const CONTACT = {
  telephone: process.env.NEXT_PUBLIC_CONTACT_TELEPHONE ?? "",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
};
