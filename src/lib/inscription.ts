// Listes et formats de la demande d'inscription d'une entreprise (RDC).

export const FORMES_JURIDIQUES = [
  "SARL",
  "SARLU",
  "SA",
  "SAS",
  "SASU",
  "SNC",
  "SCS",
  "GIE",
  "Établissement",
  "Autre",
] as const;

// Les 26 provinces de la République démocratique du Congo.
export const PROVINCES = [
  "Kinshasa",
  "Kongo-Central",
  "Kwango",
  "Kwilu",
  "Mai-Ndombe",
  "Kasaï",
  "Kasaï-Central",
  "Kasaï-Oriental",
  "Lomami",
  "Sankuru",
  "Maniema",
  "Sud-Kivu",
  "Nord-Kivu",
  "Ituri",
  "Haut-Uele",
  "Tshopo",
  "Bas-Uele",
  "Nord-Ubangi",
  "Mongala",
  "Sud-Ubangi",
  "Équateur",
  "Tshuapa",
  "Tanganyika",
  "Haut-Lomami",
  "Lualaba",
  "Haut-Katanga",
] as const;

// RCCM (OHADA) : ex. CD/KNG/RCCM/23-B-01234. Format souple : les greffes
// n'écrivent pas tous pareil ; l'équipe Ecarto le vérifie avant d'accepter.
export const FORMAT_RCCM = /^[A-Z0-9/. -]{6,40}$/;
export const FORMAT_TELEPHONE = /^\+?[0-9 ]{6,20}$/;
export const FORMAT_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
