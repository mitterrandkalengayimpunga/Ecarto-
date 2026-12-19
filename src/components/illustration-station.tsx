// Illustration d'une station-service au crépuscule (SVG, aucune image à
// télécharger : utile sur un réseau faible). Remplit son conteneur.
// cadrage « bandeau » : auvent et pompes seulement, pour un bandeau large.
export function IllustrationStation({
  className = "",
  cadrage = "complet",
}: {
  className?: string;
  cadrage?: "complet" | "bandeau";
}) {
  return (
    <svg
      viewBox={cadrage === "bandeau" ? "0 150 480 300" : "0 0 480 560"}
      preserveAspectRatio={cadrage === "bandeau" ? "xMidYMid slice" : "xMidYMax slice"}
      className={className}
      role="img"
      aria-label="Station-service Ecarto au crépuscule"
    >
      <defs>
        <linearGradient id="is-ciel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#081a33" />
          <stop offset="0.55" stopColor="#123a6b" />
          <stop offset="0.82" stopColor="#c2701a" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id="is-sol" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b2b44" />
          <stop offset="1" stopColor="#0b1628" />
        </linearGradient>
        <radialGradient id="is-halo" cx="0.5" cy="0" r="0.8">
          <stop offset="0" stopColor="#fff7e0" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff7e0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="is-pompe" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dbe3ee" />
        </linearGradient>
      </defs>

      {/* Ciel et soleil couchant */}
      <rect width="480" height="560" fill="url(#is-ciel)" />
      <circle cx="380" cy="330" r="46" fill="#fbbf24" opacity="0.9" />
      <g fill="#fff" opacity="0.7">
        <circle cx="40" cy="40" r="1.4" />
        <circle cx="110" cy="80" r="1" />
        <circle cx="190" cy="30" r="1.2" />
        <circle cx="300" cy="60" r="1" />
        <circle cx="430" cy="35" r="1.4" />
        <circle cx="350" cy="120" r="1" />
        <circle cx="70" cy="150" r="1" />
      </g>

      {/* Ville au loin */}
      <path
        d="M0 352h22v-30h18v-18h14v22h20v-40h26v28h16v-14h22v32h30v-22h18v34h24v-48h20v20h18v-12h26v30h22v-26h30v38h18v-20h24v24h28v-34h22v40h24v-18h20v52H0Z"
        fill="#0d2240"
        opacity="0.85"
      />
      {/* Palmiers */}
      <g fill="#0a1a30">
        <path d="M30 370c4-40 6-70 4-100l5 1c2 30 0 60-4 99Z" />
        <path d="M36 272c-18-6-34-2-44 8 14-4 28-4 42 0-14 6-24 16-28 28 10-10 22-18 32-22-4 12-4 24 0 34 2-12 6-24 12-32 6 8 10 20 10 30 4-12 2-26-4-36 14 0 26 6 34 14-6-12-20-22-38-22 10-8 24-12 36-10-14-6-30-4-42 4Z" />
        <path d="M452 380c-3-36-2-62 2-88l5 1c-4 26-5 52-2 87Z" />
        <path d="M456 294c-14-8-30-8-42 0 12-2 24 0 36 6-12 4-22 14-26 24 10-8 20-14 30-16-2 10 0 20 4 28 0-10 2-20 8-28 6 6 10 16 10 26 4-10 2-22-4-30 12 0 22 4 30 10-6-10-18-18-34-18 8-6 20-8 30-6-12-6-26-4-38 4Z" />
      </g>

      {/* Sol et piste */}
      <rect y="370" width="480" height="190" fill="url(#is-sol)" />
      <path d="M0 370h480" stroke="#f59e0b" strokeOpacity="0.35" strokeWidth="2" />
      <g stroke="#ffffff" strokeOpacity="0.25" strokeWidth="4" strokeDasharray="26 22">
        <path d="M-20 520h520" />
      </g>

      {/* Totem des prix */}
      <g>
        <rect x="26" y="214" width="8" height="160" fill="#334155" />
        <rect x="8" y="150" width="70" height="92" rx="8" fill="#0b2545" stroke="#f59e0b" strokeWidth="2" />
        <path d="M43 160c-8 10-12 17-12 22a12 12 0 0 0 24 0c0-5-4-12-12-22Z" fill="#f59e0b" />
        <rect x="16" y="200" width="54" height="16" rx="3" fill="#081a33" />
        <rect x="16" y="220" width="54" height="16" rx="3" fill="#081a33" />
        <g fontFamily="ui-monospace, monospace" fontSize="10" fontWeight="700">
          <text x="20" y="212" fill="#fbbf24">ESS</text>
          <text x="20" y="232" fill="#fbbf24">GAS</text>
          <text x="66" y="212" fill="#e2e8f0" textAnchor="end">2950</text>
          <text x="66" y="232" fill="#e2e8f0" textAnchor="end">2900</text>
        </g>
      </g>

      {/* Lumière sous l'auvent */}
      <path d="M118 236h330l40 200H78Z" fill="url(#is-halo)" />

      {/* Piliers */}
      <rect x="150" y="234" width="12" height="150" fill="#cbd5e1" />
      <rect x="402" y="234" width="12" height="150" fill="#cbd5e1" />

      {/* Auvent */}
      <rect x="104" y="196" width="358" height="40" rx="4" fill="#ffffff" />
      <rect x="104" y="226" width="358" height="10" fill="#f59e0b" />
      <rect x="104" y="236" width="358" height="4" fill="#94a3b8" />
      <g fill="#fffbeb">
        <rect x="140" y="240" width="40" height="3" rx="1.5" />
        <rect x="230" y="240" width="40" height="3" rx="1.5" />
        <rect x="320" y="240" width="40" height="3" rx="1.5" />
        <rect x="400" y="240" width="40" height="3" rx="1.5" />
      </g>
      <path d="M271 202c-6 7-9 12-9 16a9 9 0 0 0 18 0c0-4-3-9-9-16Z" fill="#f59e0b" />
      <text x="288" y="222" fontFamily="system-ui, sans-serif" fontSize="20" fontWeight="800" fill="#0b2545" letterSpacing="1">
        ECARTO
      </text>

      {/* Îlot et pompes */}
      <rect x="186" y="372" width="196" height="14" rx="4" fill="#94a3b8" />
      {[206, 296].map((x) => (
        <g key={x}>
          <rect x={x} y="282" width="66" height="92" rx="8" fill="url(#is-pompe)" />
          <rect x={x} y="282" width="66" height="16" rx="8" fill="#0b2545" />
          <rect x={x} y="290" width="66" height="8" fill="#0b2545" />
          <rect x={x + 10} y="306" width="46" height="22" rx="3" fill="#081a33" />
          <text
            x={x + 52}
            y="322"
            fontFamily="ui-monospace, monospace"
            fontSize="11"
            fontWeight="700"
            fill="#34d399"
            textAnchor="end"
          >
            {x === 206 ? "38.50" : "112.0"}
          </text>
          <rect x={x + 12} y="336" width="18" height="10" rx="2" fill="#f59e0b" />
          <rect x={x + 36} y="336" width="18" height="10" rx="2" fill="#16a34a" />
          <path
            d={`M${x + 66} 312h8v40a7 7 0 0 0 14 0v-30l-8-8`}
            fill="none"
            stroke="#1e293b"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
      ))}

      {/* Voiture en train de faire le plein */}
      <g transform="translate(268 418)">
        <ellipse cx="80" cy="62" rx="96" ry="8" fill="#000" opacity="0.35" />
        <path
          d="M6 44c0-10 6-18 16-20l26-6 22-22c6-6 12-8 20-8h46c8 0 14 3 19 9l20 22 14 3c10 2 17 10 17 20v12c0 4-3 6-6 6H12c-4 0-6-2-6-6Z"
          fill="#e2e8f0"
        />
        <path d="M58 16l18-18c4-4 8-5 13-5h22v23Z" fill="#1e3a5f" />
        <path d="M120 16V-7h20c5 0 9 2 12 6l16 17Z" fill="#1e3a5f" />
        <rect x="170" y="32" width="18" height="6" rx="3" fill="#fbbf24" />
        <rect x="4" y="34" width="12" height="6" rx="3" fill="#ef4444" />
        <circle cx="48" cy="58" r="15" fill="#0f172a" />
        <circle cx="48" cy="58" r="6" fill="#94a3b8" />
        <circle cx="152" cy="58" r="15" fill="#0f172a" />
        <circle cx="152" cy="58" r="6" fill="#94a3b8" />
      </g>
    </svg>
  );
}
