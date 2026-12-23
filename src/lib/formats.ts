// Formats des nombres affichés (serveur et navigateur).

const entier = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

// Espace insécable avant l'unité : « 26 902 000 F » ne se coupe jamais avant le F.
export const litres = (v: number) => `${entier.format(v)}\u00a0L`;
export const francs = (v: number) => `${entier.format(v)}\u00a0F`;

// Écart signé lisible : « manque 5 000 F », « surplus 200 F », « juste ».
export function ecartTexte(v: number, unite: (n: number) => string): string {
  if (v === 0) return "juste";
  return v > 0 ? `manque ${unite(v)}` : `surplus ${unite(-v)}`;
}

// Un composant du navigateur ne reçoit pas de fonction d'un composant
// serveur : on lui passe le NOM du format.
export type Format = "litres" | "francs" | "ecartLitres" | "ecartFrancs";

export function formater(format: Format, v: number): string {
  switch (format) {
    case "litres":
      return litres(v);
    case "francs":
      return francs(v);
    case "ecartLitres":
      return ecartTexte(v, litres);
    case "ecartFrancs":
      return ecartTexte(v, francs);
  }
}

// Accord en nombre : « 0 poste », « 1 poste », « 3 postes » (0 et 1 au
// singulier, règle française), espace insécable entre le nombre et le mot.
export function nombreDe(n: number, singulier: string, pluriel = `${singulier}s`): string {
  return `${entier.format(n)}\u00a0${Math.abs(n) >= 2 ? pluriel : singulier}`;
}
export const accord = (n: number, singulier: string, pluriel = `${singulier}s`) => (Math.abs(n) >= 2 ? pluriel : singulier);
