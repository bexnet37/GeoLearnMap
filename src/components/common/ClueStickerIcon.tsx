import type { ClueIconVariant } from '../../types/clue';

interface ClueStickerIconProps {
  variant: ClueIconVariant;
  accent: string;
  size?: number;
}

/**
 * Freestanding stylized SVG map illustrations inspired by the user's sketch:
 * clean vector motifs with subtle dark outer outline/drop-shadow so they read
 * effortlessly over both Standard maps and Satellite imagery.
 */
export function ClueStickerIcon({ variant, accent, size = 40 }: ClueStickerIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="overflow-visible"
      style={{
        filter: 'drop-shadow(0 2px 4px rgba(2, 6, 23, 0.85)) drop-shadow(0 0 1px rgba(2, 6, 23, 0.95))',
      }}
    >
      {renderMotif(variant, accent)}
    </svg>
  );
}

function renderMotif(variant: ClueIconVariant, accent: string) {
  switch (variant) {
    case 'oil-palm':
      return (
        <g>
          {/* Three freestanding palms inspired directly by the hand sketch */}
          <g stroke="#020617" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 42 L13.5 22" stroke="#b45309" strokeWidth="2.8" />
            <path d="M24 43 L24 16" stroke="#d97706" strokeWidth="3.2" />
            <path d="M36 42 L34.5 23" stroke="#b45309" strokeWidth="2.8" />
            {/* Left palm fronds */}
            <path d="M13.5 22 Q5 18 3 23 M13.5 22 Q7 14 5 15 M13.5 22 Q16 14 21 18" stroke="#10b981" strokeWidth="2.4" />
            {/* Center tall palm fronds */}
            <path d="M24 16 Q14 11 10 17 M24 16 Q16 7 13 9 M24 16 Q24 5 29 7 M24 16 Q33 10 38 16 M24 16 Q32 16 36 22" stroke="#34d399" strokeWidth="2.6" />
            {/* Right palm fronds */}
            <path d="M34.5 23 Q28 18 26 21 M34.5 23 Q39 15 44 18 M34.5 23 Q42 21 45 26" stroke="#10b981" strokeWidth="2.4" />
          </g>
        </g>
      );

    case 'lontar-palm':
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 42 L18 19" stroke="#a16207" strokeWidth="3" />
          <path d="M31 43 L30 14" stroke="#ca8a04" strokeWidth="3.2" />
          <circle cx="18" cy="17" r="6" fill="#22c55e" stroke="#064e3b" strokeWidth="1.6" />
          <circle cx="30" cy="12" r="7.5" fill="#4ade80" stroke="#064e3b" strokeWidth="1.6" />
          <path d="M10 42 Q24 38 38 42" stroke="#d97706" strokeWidth="2.4" />
        </g>
      );

    case 'savanna':
      return (
        <g>
          <circle cx="35" cy="13" r="5" fill="#fde047" stroke="#854d0e" strokeWidth="1.4" />
          <path d="M4 35 Q15 21 26 28 Q35 20 44 30 L44 41 L4 41 Z" fill="#ca8a04" stroke="#422006" strokeWidth="1.6" />
          <path d="M4 38 Q18 29 31 35 Q38 31 44 35 L44 42 L4 42 Z" fill="#eab308" stroke="#422006" strokeWidth="1.4" />
          <path d="M13 31 L13 24 M11 26 L13 24 L15 26" stroke="#166534" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'red-soil':
      return (
        <g>
          <path d="M5 36 Q18 22 43 32 L43 42 L5 42 Z" fill="#c2410c" stroke="#431407" strokeWidth="1.8" />
          <path d="M10 42 L20 26 L28 26 L38 42 Z" fill="#475569" stroke="#0f172a" strokeWidth="1.4" />
          <path d="M24 27 L24 41" stroke="#f8fafc" strokeWidth="1.4" strokeDasharray="3 3" />
          <circle cx="11" cy="35" r="2.2" fill="#fb923c" />
          <circle cx="37" cy="36" r="2.2" fill="#ea580c" />
        </g>
      );

    case 'rice-terraces':
      return (
        <g>
          <path d="M5 24 Q24 14 43 24 L43 41 L5 41 Z" fill="#15803d" stroke="#052e16" strokeWidth="1.6" />
          <path d="M7 29 Q24 21 41 29" stroke="#86efac" strokeWidth="2.2" fill="none" />
          <path d="M6 34 Q24 27 42 34" stroke="#4ade80" strokeWidth="2.2" fill="none" />
          <path d="M6 39 Q24 33 42 39" stroke="#bbf7d0" strokeWidth="2" fill="none" />
        </g>
      );

    case 'volcano':
      return (
        <g>
          <path d="M6 40 L20 13 L28 13 L42 40 Z" fill="#475569" stroke="#0f172a" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M17 19 L20 13 L28 13 L31 19 L26 17 L22 19 Z" fill="#f97316" />
          <path d="M22 10 Q24 5 29 7 Q33 4 36 8" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <path d="M8 40 Q24 35 40 40" stroke="#10b981" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    case 'minangkabau':
      return (
        <g>
          {/* Classic Rumah Gadang Buffalo-Horn Roof */}
          <path
            d="M4 24 Q13 24 16 9 Q19 21 24 22 Q29 21 32 9 Q35 24 44 24 L39 30 L9 30 Z"
            fill="#e2e8f0"
            stroke="#581c87"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M12 24 Q19 22 24 12 Q29 22 36 24 Z" fill="#c084fc" stroke="#3b0764" strokeWidth="1.4" />
          <rect x="12" y="30" width="24" height="10" rx="1" fill="#78350f" stroke="#292524" strokeWidth="1.6" />
          <line x1="16" y1="40" x2="16" y2="44" stroke="#92400e" strokeWidth="2.2" />
          <line x1="32" y1="40" x2="32" y2="44" stroke="#92400e" strokeWidth="2.2" />
        </g>
      );

    case 'toraja':
      return (
        <g>
          {/* Boat-shaped Tongkonan roof */}
          <path
            d="M4 13 Q24 26 44 13 L37 28 Q24 34 11 28 Z"
            fill="#64748b"
            stroke="#0f172a"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M7 15 Q24 26 41 15" stroke="#c084fc" strokeWidth="2" fill="none" />
          <rect x="15" y="29" width="18" height="10" fill="#9a3412" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="17" y1="39" x2="17" y2="44" stroke="#b45309" strokeWidth="2.4" />
          <line x1="24" y1="26" x2="24" y2="44" stroke="#d97706" strokeWidth="2.2" />
          <line x1="31" y1="39" x2="31" y2="44" stroke="#b45309" strokeWidth="2.4" />
        </g>
      );

    case 'bali-temple':
      return (
        <g>
          {/* Candi Bentar split gate */}
          <polygon points="7,42 13,11 21,11 21,42" fill="#c2410c" stroke="#0f172a" strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="41,42 35,11 27,11 27,42" fill="#c2410c" stroke="#0f172a" strokeWidth="1.6" strokeLinejoin="round" />
          <line x1="12" y1="19" x2="21" y2="19" stroke="#fed7aa" strokeWidth="1.4" />
          <line x1="10" y1="28" x2="21" y2="28" stroke="#fed7aa" strokeWidth="1.4" />
          <line x1="27" y1="19" x2="36" y2="19" stroke="#fed7aa" strokeWidth="1.4" />
          <line x1="27" y1="28" x2="38" y2="28" stroke="#fed7aa" strokeWidth="1.4" />
        </g>
      );

    case 'clay-roof':
      return (
        <g>
          <polygon points="5,28 24,12 43,28" fill="#ea580c" stroke="#431407" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 22 L36 22 M9 26 L39 26" stroke="#fdba74" strokeWidth="1.2" opacity="0.85" />
          <rect x="11" y="28" width="26" height="14" fill="#f1f5f9" stroke="#0f172a" strokeWidth="1.6" />
          <rect x="20" y="33" width="8" height="9" fill="#475569" />
        </g>
      );

    case 'stilt-house':
      return (
        <g>
          <polygon points="7,23 24,10 41,23" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="11" y="23" width="26" height="11" fill="#92400e" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="14" y1="34" x2="14" y2="43" stroke="#d97706" strokeWidth="2.6" />
          <line x1="24" y1="34" x2="24" y2="43" stroke="#d97706" strokeWidth="2.6" />
          <line x1="34" y1="34" x2="34" y2="43" stroke="#d97706" strokeWidth="2.6" />
          <path d="M6 42 Q24 39 42 42" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'sulawesi-house':
      return (
        <g>
          <polygon points="8,21 24,8 40,21" fill="#a855f7" stroke="#0f172a" strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="15,18 24,11 33,18" fill="#e9d5ff" />
          <rect x="12" y="21" width="24" height="10" fill="#78350f" stroke="#0f172a" strokeWidth="1.5" />
          <line x1="14" y1="31" x2="14" y2="44" stroke="#cbd5e1" strokeWidth="2.4" />
          <line x1="21" y1="31" x2="21" y2="44" stroke="#cbd5e1" strokeWidth="2.4" />
          <line x1="27" y1="31" x2="27" y2="44" stroke="#cbd5e1" strokeWidth="2.4" />
          <line x1="34" y1="31" x2="34" y2="44" stroke="#cbd5e1" strokeWidth="2.4" />
        </g>
      );

    case 'bollard':
      return (
        <g>
          <rect x="16" y="8" width="16" height="34" rx="3" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
          <rect x="16" y="8" width="16" height="9" rx="2" fill="#0f172a" />
          <rect x="19" y="21" width="10" height="5" rx="1" fill="#ef4444" />
          <rect x="16" y="31" width="16" height="5" fill="#0f172a" />
        </g>
      );

    case 'bollard-yellow':
      return (
        <g>
          <rect x="16" y="9" width="16" height="33" rx="3" fill="#facc15" stroke="#0f172a" strokeWidth="2" />
          <rect x="16" y="9" width="16" height="8" rx="2" fill="#0f172a" />
          <rect x="16" y="22" width="16" height="6" fill="#0f172a" />
          <rect x="16" y="34" width="16" height="5" fill="#0f172a" />
        </g>
      );

    case 'pln-concrete':
      return (
        <g>
          <rect x="21" y="7" width="6" height="36" rx="2" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.6" />
          <rect x="9" y="13" width="30" height="4" rx="1" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.4" />
          <circle cx="12" cy="11.5" r="2.6" fill="#06b6d4" stroke="#0f172a" strokeWidth="1.2" />
          <circle cx="24" cy="11.5" r="2.6" fill="#06b6d4" stroke="#0f172a" strokeWidth="1.2" />
          <circle cx="36" cy="11.5" r="2.6" fill="#06b6d4" stroke="#0f172a" strokeWidth="1.2" />
        </g>
      );

    case 'pln-metal':
      return (
        <g>
          <rect x="22" y="7" width="4" height="11" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.3" />
          <rect x="20.5" y="18" width="7" height="10" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.3" />
          <rect x="19" y="28" width="10" height="15" fill="#facc15" stroke="#0f172a" strokeWidth="1.5" />
          <rect x="19" y="31" width="10" height="3.5" fill="#0f172a" />
          <rect x="19" y="37" width="10" height="3.5" fill="#0f172a" />
          <line x1="12" y1="12" x2="36" y2="12" stroke="#22d3ee" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'road-markings':
      return (
        <g>
          <polygon points="8,42 18,9 30,9 40,42" fill="#334155" stroke="#0f172a" strokeWidth="1.8" strokeLinejoin="round" />
          <line x1="12" y1="40" x2="19.5" y2="11" stroke="#f8fafc" strokeWidth="1.8" />
          <line x1="36" y1="40" x2="28.5" y2="11" stroke="#f8fafc" strokeWidth="1.8" />
          <line x1="24" y1="40" x2="24" y2="11" stroke="#facc15" strokeWidth="2.6" strokeDasharray="5 4" />
        </g>
      );

    case 'kab-sign':
      return (
        <g>
          <rect x="6" y="10" width="36" height="24" rx="4" fill="#047857" stroke="#f8fafc" strokeWidth="2" />
          <text x="24" y="21" textAnchor="middle" fill="#a7f3d0" fontSize="6.5" fontWeight="700" fontFamily="monospace">
            KEC. / DESA
          </text>
          <rect x="11" y="23.5" width="26" height="7" rx="2" fill="#facc15" />
          <text x="24" y="29" textAnchor="middle" fill="#020617" fontSize="6.5" fontWeight="800" fontFamily="sans-serif">
            KAB.
          </text>
          <line x1="24" y1="34" x2="24" y2="43" stroke="#cbd5e1" strokeWidth="2.5" />
        </g>
      );

    case 'banner':
      return (
        <g>
          <rect x="9" y="9" width="30" height="27" rx="3" fill="#0284c7" stroke="#f8fafc" strokeWidth="1.8" />
          <rect x="9" y="9" width="30" height="8" rx="2" fill="#facc15" />
          <text x="24" y="15.2" textAnchor="middle" fill="#020617" fontSize="6.5" fontWeight="800">
            DPRD
          </text>
          <circle cx="24" cy="24" r="4" fill="#fef08a" />
          <rect x="15" y="29" width="18" height="4" rx="1" fill="#ffffff" />
          <line x1="12" y1="36" x2="12" y2="43" stroke="#cbd5e1" strokeWidth="2" />
          <line x1="36" y1="36" x2="36" y2="43" stroke="#cbd5e1" strokeWidth="2" />
        </g>
      );

    case 'pertamina':
      return (
        <g>
          <rect x="11" y="7" width="26" height="34" rx="4" fill="#dc2626" stroke="#f8fafc" strokeWidth="1.8" />
          <rect x="11" y="16" width="26" height="5" fill="#2563eb" />
          <rect x="14" y="24" width="20" height="11" rx="2" fill="#0f172a" />
          <text x="24" y="32" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="800" fontFamily="monospace">
            34.1
          </text>
        </g>
      );

    case 'license-plate':
      return (
        <g>
          <rect x="4" y="14" width="40" height="20" rx="4" fill="#020617" stroke="#f8fafc" strokeWidth="2.2" />
          <text x="24" y="26" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="800" fontFamily="monospace">
            DK 19
          </text>
          <line x1="15" y1="29.5" x2="33" y2="29.5" stroke="#94a3b8" strokeWidth="1.6" />
        </g>
      );

    case 'warung':
      return (
        <g>
          <rect x="7" y="13" width="34" height="26" rx="3" fill="#1e293b" stroke="#f8fafc" strokeWidth="1.6" />
          <rect x="7" y="13" width="34" height="7" rx="2" fill="#ef4444" />
          <rect x="7" y="20" width="34" height="3.5" fill="#2563eb" />
          <rect x="7" y="23.5" width="34" height="3" fill="#facc15" />
          <rect x="16" y="29" width="16" height="10" fill="#cbd5e1" />
        </g>
      );

    case 'aksara-script':
      return (
        <g>
          <rect x="6" y="12" width="36" height="24" rx="5" fill="#0f766e" stroke="#f8fafc" strokeWidth="1.8" />
          <path d="M12 22 Q15 16 18 22 T24 22 T30 22 T36 22" stroke="#fef08a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <line x1="13" y1="29" x2="35" y2="29" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'google-car':
      return (
        <g>
          <circle cx="24" cy="12" r="4.5" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="24" y1="16.5" x2="24" y2="22" stroke="#cbd5e1" strokeWidth="2.4" />
          <path d="M9 32 L13 23 L35 23 L39 32 Z" fill="#facc15" stroke="#0f172a" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="7" y="30" width="34" height="8" rx="3" fill="#eab308" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="15" cy="39" r="3.5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.4" />
          <circle cx="33" cy="39" r="3.5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.4" />
        </g>
      );

    case 'papua-cluster':
      return (
        <g>
          <circle cx="15" cy="28" r="5" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="31" cy="18" r="6" fill="#0ea5e9" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="34" cy="34" r="5" fill="#facc15" stroke="#0f172a" strokeWidth="1.6" />
          <path d="M19 25 L26 21 M32 24 L33 29" stroke="#f8fafc" strokeWidth="1.6" strokeDasharray="2 2" />
        </g>
      );

    default:
      return (
        <g>
          <circle cx="24" cy="24" r="14" fill={accent} stroke="#0f172a" strokeWidth="2" />
          <circle cx="24" cy="24" r="5" fill="#ffffff" />
        </g>
      );
  }
}
