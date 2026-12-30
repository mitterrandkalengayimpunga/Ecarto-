// Date du jour à Kinshasa (AAAA-MM-JJ), sur le serveur comme sur le téléphone.
export function dateKinshasa(instant: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kinshasa" }).format(instant);
}
