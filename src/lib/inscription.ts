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

// ---- E-mail professionnel ------------------------------------------------
// Les messageries gratuites (Gmail, Yahoo, Outlook…) sont refusées pour
// l'entreprise et pour son directeur : l'adresse doit être au nom de
// domaine de l'entreprise (ex. direction@petrolekasai.cd).
const MESSAGERIES_GRATUITES = new Set([
  "gmail.com", "googlemail.com", "ymail.com", "rocketmail.com", "msn.com",
  "icloud.com", "me.com", "mac.com", "aol.com", "aol.fr",
  "protonmail.com", "protonmail.ch", "proton.me", "pm.me", "tutanota.com", "tuta.io",
  "gmx.com", "gmx.fr", "gmx.net", "gmx.de", "mail.com", "email.com", "zoho.com", "zohomail.com",
  "yandex.com", "yandex.ru", "mail.ru", "inbox.ru", "bk.ru", "list.ru",
  "laposte.net", "orange.fr", "wanadoo.fr", "free.fr", "sfr.fr", "neuf.fr", "bbox.fr",
  "skynet.be", "telenet.be", "qq.com", "163.com", "126.com", "hushmail.com", "fastmail.com",
]);
// Familles déclinées par pays : yahoo.fr, hotmail.be, outlook.cd, live.ca…
const FAMILLES_GRATUITES = /^(yahoo|hotmail|outlook|live|windowslive)\.[a-z.]+$/;

export function domaineEmail(email: string): string {
  return email.slice(email.lastIndexOf("@") + 1).toLowerCase();
}

export function estEmailProfessionnel(email: string): boolean {
  const domaine = domaineEmail(email);
  return !!domaine && !MESSAGERIES_GRATUITES.has(domaine) && !FAMILLES_GRATUITES.test(domaine);
}

// ---- Mot de passe fort -----------------------------------------------------
export const LONGUEUR_MINIMALE = 12;

export type CritereMotDePasse = { cle: string; texte: string; ok: boolean };

// Liste des critères, pour la jauge affichée pendant la saisie et pour le
// contrôle côté serveur (même règle des deux côtés).
export function criteresMotDePasse(motDePasse: string, email = ""): CritereMotDePasse[] {
  const local = email.split("@")[0]?.toLowerCase() ?? "";
  return [
    { cle: "longueur", texte: `${LONGUEUR_MINIMALE} caractères ou plus`, ok: motDePasse.length >= LONGUEUR_MINIMALE },
    { cle: "majuscule", texte: "une majuscule", ok: /[A-ZÀ-Ý]/.test(motDePasse) },
    { cle: "minuscule", texte: "une minuscule", ok: /[a-zà-ÿ]/.test(motDePasse) },
    { cle: "chiffre", texte: "un chiffre", ok: /[0-9]/.test(motDePasse) },
    { cle: "symbole", texte: "un symbole (! ? @ # …)", ok: /[^A-Za-zÀ-ÿ0-9]/.test(motDePasse) },
    {
      cle: "personnel",
      texte: "sans l’e-mail ni « ecarto »",
      ok:
        motDePasse.length > 0 &&
        !/ecarto/i.test(motDePasse) &&
        !(local.length >= 3 && motDePasse.toLowerCase().includes(local)),
    },
  ];
}

export function motDePasseFort(motDePasse: string, email = ""): boolean {
  return motDePasse.length <= 72 && criteresMotDePasse(motDePasse, email).every((c) => c.ok);
}
