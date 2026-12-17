// Logo Ecarto : une goutte de carburant traversée par une balance —
// l'index, la cuve et la caisse qui doivent tomber juste.
export function MarqueLogo({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#0b2545" />
      <path d="M16 5c3.8 5 7 8.6 7 12.5a7 7 0 0 1-14 0C9 13.6 12.2 10 16 5Z" fill="#f59e0b" />
      <path d="M11.5 18.5h9" stroke="#0b2545" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M13.5 22h5" stroke="#0b2545" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ taille = "normale" }: { taille?: "normale" | "grande" }) {
  const grande = taille === "grande";
  return (
    <span className="inline-flex items-center gap-2">
      <MarqueLogo className={grande ? "size-10" : "size-8"} />
      <span className={`font-bold tracking-tight text-marque ${grande ? "text-2xl" : "text-lg"}`}>Ecarto</span>
    </span>
  );
}
