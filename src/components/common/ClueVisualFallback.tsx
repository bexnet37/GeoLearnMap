import { useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { CATEGORY_MAP } from '../../data/categories';
import type { ClueCategory, ClueImage } from '../../types/clue';

interface ClueImageCardProps {
  image: ClueImage;
  category: ClueCategory;
  title: string;
  onZoom?: () => void;
  heightClass?: string;
  compact?: boolean;
}

// Detect locally dropped-in screenshots at build/dev time without firing 404/403 requests
const AVAILABLE_LOCAL_IMAGES = new Set(
  Object.keys(import.meta.glob('/public/images/**/*')).map((p) => p.replace(/^\/public/, '')),
);

function TacticalSvgIllustration({
  variant,
  accent,
}: {
  variant?: ClueImage['fallbackVariant'];
  accent: string;
}) {
  switch (variant) {
    case 'savanna':
      return (
        <svg viewBox="0 0 400 210" className="h-full w-full">
          <defs>
            <linearGradient id="savSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f2942" />
              <stop offset="62%" stopColor="#26547c" />
              <stop offset="100%" stopColor="#d9b26f" />
            </linearGradient>
          </defs>
          <rect width="400" height="210" fill="url(#savSky)" />
          <circle cx="322" cy="54" r="18" fill="#fde68a" opacity="0.85" />
          <path d="M0 132 Q80 96 172 122 T340 108 L400 116 L400 210 L0 210 Z" fill="#a68949" />
          <path d="M0 152 Q115 118 235 144 T400 132 L400 210 L0 210 Z" fill="#8c6d32" />
          <path d="M0 176 Q160 154 310 178 L400 170 L400 210 L0 210 Z" fill="#5c4923" />
          <path d="M168 210 L194 148 L212 148 L252 210 Z" fill="#64748b" opacity="0.88" />
          <path d="M203 152 L209 208" stroke="#f8fafc" strokeWidth="1.5" strokeDasharray="6 6" opacity="0.7" />
          {/* Lontar palm silhouette */}
          <line x1="78" y1="158" x2="78" y2="108" stroke="#2d2614" strokeWidth="3.5" />
          <circle cx="78" cy="105" r="10" fill="#2d2614" />
        </svg>
      );
    case 'oil-palm':
      return (
        <svg viewBox="0 0 400 210" className="h-full w-full">
          <rect width="400" height="210" fill="#0d2233" />
          <rect y="112" width="400" height="98" fill="#183828" />
          <path d="M148 210 L192 120 L208 120 L252 210 Z" fill="#52525b" />
          {[55, 108, 154, 246, 292, 345].map((x, idx) => {
            const scale = idx === 2 || idx === 3 ? 0.72 : idx === 1 || idx === 4 ? 0.88 : 1.05;
            const y = 132 + (scale - 0.72) * 35;
            return (
              <g key={x} transform={`translate(${x}, ${y}) scale(${scale})`}>
                <rect x="-4" y="-36" width="8" height="44" fill="#3f2e21" />
                <path d="M0 -36 Q-26 -54 -38 -32" stroke="#10b981" strokeWidth="4" fill="none" />
                <path d="M0 -36 Q26 -54 38 -32" stroke="#10b981" strokeWidth="4" fill="none" />
                <path d="M0 -36 Q-18 -64 -26 -52" stroke="#34d399" strokeWidth="3.5" fill="none" />
                <path d="M0 -36 Q18 -64 26 -52" stroke="#34d399" strokeWidth="3.5" fill="none" />
                <path d="M0 -36 Q-28 -36 -34 -18" stroke="#059669" strokeWidth="3.5" fill="none" />
                <path d="M0 -36 Q28 -36 34 -18" stroke="#059669" strokeWidth="3.5" fill="none" />
              </g>
            );
          })}
        </svg>
      );
    case 'minangkabau':
      return (
        <svg viewBox="0 0 400 210" className="h-full w-full">
          <rect width="400" height="210" fill="#0f172a" />
          <path d="M0 150 Q120 118 240 134 T400 128 L400 210 L0 210 Z" fill="#14332a" />
          {/* Rumah Gadang Buffalo Horn Roof */}
          <path
            d="M84 116 Q128 112 146 66 Q162 108 200 112 Q238 108 254 66 Q272 112 316 116 L296 136 L104 136 Z"
            fill="#cbd5e1"
            stroke="#38bdf8"
            strokeWidth="2"
          />
          <path
            d="M126 116 Q160 110 176 52 Q192 98 200 102 Q208 98 224 52 Q240 110 274 116 Z"
            fill="#94a3b8"
            stroke="#e2e8f0"
            strokeWidth="1.5"
          />
          <rect x="116" y="136" width="168" height="44" fill="#451a03" stroke="#d97706" strokeWidth="1.5" />
          <line x1="132" y1="180" x2="132" y2="200" stroke="#78350f" strokeWidth="5" />
          <line x1="200" y1="180" x2="200" y2="200" stroke="#78350f" strokeWidth="5" />
          <line x1="268" y1="180" x2="268" y2="200" stroke="#78350f" strokeWidth="5" />
        </svg>
      );
    case 'toraja':
      return (
        <svg viewBox="0 0 400 210" className="h-full w-full">
          <rect width="400" height="210" fill="#0f172a" />
          <path d="M0 156 Q200 126 400 156 L400 210 L0 210 Z" fill="#173026" />
          {/* Boat-shaped Tongkonan roof */}
          <path
            d="M66 64 Q200 128 334 64 L302 126 Q200 152 98 126 Z"
            fill="#475569"
            stroke="#e2e8f0"
            strokeWidth="2"
          />
          <rect x="140" y="128" width="120" height="40" fill="#7c2d12" stroke="#f59e0b" strokeWidth="1.5" />
          <line x1="154" y1="168" x2="154" y2="198" stroke="#92400e" strokeWidth="5" />
          <line x1="246" y1="168" x2="246" y2="198" stroke="#92400e" strokeWidth="5" />
          <line x1="200" y1="114" x2="200" y2="198" stroke="#b45309" strokeWidth="4" />
        </svg>
      );
    case 'bali-temple':
      return (
        <svg viewBox="0 0 400 210" className="h-full w-full">
          <rect width="400" height="210" fill="#13192c" />
          <rect y="166" width="400" height="44" fill="#1f2937" />
          {/* Candi Bentar Split Gate */}
          <polygon points="108,166 132,56 176,56 176,166" fill="#9a3412" stroke="#fdba74" strokeWidth="1.5" />
          <polygon points="224,166 224,56 268,56 292,166" fill="#9a3412" stroke="#fdba74" strokeWidth="1.5" />
          {[76, 98, 120, 142].map((y) => (
            <g key={y}>
              <line x1="126" y1={y} x2="176" y2={y} stroke="#431407" strokeWidth="2.5" />
              <line x1="224" y1={y} x2="274" y2={y} stroke="#431407" strokeWidth="2.5" />
            </g>
          ))}
          <rect x="184" y="124" width="32" height="42" fill="#334155" opacity="0.55" />
        </svg>
      );
    case 'clay-roof':
      return (
        <svg viewBox="0 0 400 210" className="h-full w-full">
          <rect width="400" height="210" fill="#111827" />
          <polygon points="40,126 140,74 240,126" fill="#c2410c" stroke="#fb923c" strokeWidth="1.5" />
          <polygon points="150,142 260,82 365,142" fill="#b45309" stroke="#fdba74" strokeWidth="1.5" />
          <polygon points="88,166 200,108 312,166" fill="#9a3412" stroke="#f97316" strokeWidth="2" />
          <rect x="114" y="166" width="172" height="36" fill="#e2e8f0" opacity="0.85" />
          <rect x="182" y="176" width="36" height="26" fill="#475569" />
        </svg>
      );
    case 'bollard':
      return (
        <svg viewBox="0 0 400 210" className="h-full w-full">
          <rect width="400" height="210" fill="#0f172a" />
          <rect y="148" width="400" height="62" fill="#1e293b" />
          {/* Standard Indonesian Concrete Bollard */}
          <g transform="translate(132, 58)">
            <rect x="0" y="0" width="46" height="106" rx="4" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
            <rect x="0" y="0" width="46" height="26" rx="3" fill="#0f172a" />
            <rect x="10" y="40" width="26" height="14" rx="2" fill="#ef4444" />
            <rect x="0" y="74" width="46" height="14" fill="#0f172a" />
          </g>
          {/* Yellow-black mountain variant */}
          <g transform="translate(224, 68)">
            <rect x="0" y="0" width="46" height="96" rx="4" fill="#facc15" stroke="#eab308" strokeWidth="2" />
            <rect x="0" y="0" width="46" height="22" rx="3" fill="#0f172a" />
            <rect x="0" y="42" width="46" height="18" fill="#0f172a" />
            <rect x="0" y="76" width="46" height="14" fill="#0f172a" />
          </g>
        </svg>
      );
    case 'pln-pole':
      return (
        <svg viewBox="0 0 400 210" className="h-full w-full">
          <rect width="400" height="210" fill="#0b1526" />
          <rect y="168" width="400" height="42" fill="#1e293b" />
          {/* Concrete PLN pole */}
          <rect x="134" y="28" width="14" height="150" fill="#cbd5e1" />
          <rect x="98" y="46" width="86" height="6" fill="#94a3b8" />
          <circle cx="106" cy="43" r="5" fill="#06b6d4" />
          <circle cx="141" cy="43" r="5" fill="#06b6d4" />
          <circle cx="176" cy="43" r="5" fill="#06b6d4" />
          <path d="M0 54 Q141 72 400 48" stroke="#64748b" strokeWidth="1.5" fill="none" />
          {/* Stepped Metal Striped Pole */}
          <rect x="260" y="34" width="9" height="42" fill="#94a3b8" />
          <rect x="258" y="76" width="13" height="44" fill="#cbd5e1" />
          <rect x="256" y="120" width="17" height="58" fill="#facc15" />
          <rect x="256" y="130" width="17" height="10" fill="#0f172a" />
          <rect x="256" y="150" width="17" height="10" fill="#0f172a" />
        </svg>
      );
    case 'license-plate':
      return (
        <svg viewBox="0 0 400 210" className="h-full w-full">
          <rect width="400" height="210" fill="#0f172a" />
          {/* Classic Black Plate */}
          <g transform="translate(76, 36)">
            <rect width="248" height="64" rx="8" fill="#020617" stroke="#f8fafc" strokeWidth="3" />
            <text x="124" y="36" textAnchor="middle" fill="#f8fafc" fontSize="24" fontFamily="monospace" fontWeight="700">
              DK 1945 AB
            </text>
            <text x="124" y="54" textAnchor="middle" fill="#94a3b8" fontSize="11" fontFamily="monospace">
              08 · 27
            </text>
          </g>
          {/* New White Plate (2022+) */}
          <g transform="translate(76, 114)">
            <rect width="248" height="64" rx="8" fill="#f8fafc" stroke="#0f172a" strokeWidth="3" />
            <text x="124" y="36" textAnchor="middle" fill="#020617" fontSize="24" fontFamily="monospace" fontWeight="700">
              B 2025 KLM
            </text>
            <text x="124" y="54" textAnchor="middle" fill="#475569" fontSize="11" fontFamily="monospace">
              11 · 29
            </text>
          </g>
        </svg>
      );
    case 'pertamina':
      return (
        <svg viewBox="0 0 400 210" className="h-full w-full">
          <rect width="400" height="210" fill="#0f172a" />
          <rect x="52" y="42" width="296" height="32" rx="4" fill="#dc2626" />
          <rect x="52" y="74" width="296" height="8" fill="#2563eb" />
          <text x="200" y="64" textAnchor="middle" fill="#ffffff" fontSize="17" fontWeight="700" letterSpacing="2">
            PERTAMINA · SPBU
          </text>
          <rect x="112" y="102" width="176" height="62" rx="8" fill="#1e293b" stroke="#f43f5e" strokeWidth="2" />
          <text x="200" y="128" textAnchor="middle" fill="#fca5a5" fontSize="11" fontFamily="monospace">
            REGIONS-CODE (1–8)
          </text>
          <text x="200" y="152" textAnchor="middle" fill="#ffffff" fontSize="22" fontFamily="monospace" fontWeight="700">
            34.123.04
          </text>
        </svg>
      );
    case 'kab-sign':
      return (
        <svg viewBox="0 0 400 210" className="h-full w-full">
          <rect width="400" height="210" fill="#0c1524" />
          <rect x="56" y="36" width="288" height="128" rx="10" fill="#065f46" stroke="#f8fafc" strokeWidth="3" />
          <text x="200" y="70" textAnchor="middle" fill="#a7f3d0" fontSize="13" fontWeight="700" letterSpacing="1">
            SD NEGERI 02 SUKAMAJU
          </text>
          <text x="200" y="102" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="700">
            KEC. CIPANAS
          </text>
          <rect x="96" y="116" width="208" height="30" rx="6" fill="#facc15" />
          <text x="200" y="136" textAnchor="middle" fill="#020617" fontSize="15" fontWeight="800">
            KAB. CIANJUR · JABAR
          </text>
        </svg>
      );
    case 'road-markings':
      return (
        <svg viewBox="0 0 400 210" className="h-full w-full">
          <rect width="400" height="210" fill="#0f172a" />
          <polygon points="72,210 166,46 234,46 328,210" fill="#334155" />
          <line x1="94" y1="210" x2="174" y2="48" stroke="#f8fafc" strokeWidth="4" />
          <line x1="306" y1="210" x2="226" y2="48" stroke="#f8fafc" strokeWidth="4" />
          <line x1="200" y1="210" x2="200" y2="48" stroke="#facc15" strokeWidth="5" strokeDasharray="16 10" />
          <rect x="54" y="192" width="38" height="10" fill="#f8fafc" />
          <rect x="308" y="192" width="38" height="10" fill="#020617" stroke="#f8fafc" strokeWidth="1" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 400 210" className="h-full w-full">
          <defs>
            <linearGradient id="defGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
          </defs>
          <rect width="400" height="210" fill="url(#defGrad)" />
          <circle cx="200" cy="105" r="56" fill={accent} opacity="0.12" />
          <circle cx="200" cy="105" r="34" fill="none" stroke={accent} strokeWidth="2" strokeDasharray="5 5" opacity="0.7" />
          <circle cx="200" cy="105" r="10" fill={accent} opacity="0.9" />
          <path d="M40 164 Q130 118 220 146 T360 124" stroke={accent} strokeWidth="2" fill="none" opacity="0.55" />
        </svg>
      );
  }
}

export function ClueImageCard({
  image,
  category,
  title,
  onZoom,
  heightClass = 'h-44',
  compact = false,
  fit = 'cover',
}: ClueImageCardProps & { fit?: 'cover' | 'contain' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const cat = CATEGORY_MAP[category];
  const canLoadImage =
    !imgFailed &&
    Boolean(image.url) &&
    (/^https?:\/\//.test(image.url) || AVAILABLE_LOCAL_IMAGES.has(image.url));

  return (
    <div
      className={`group relative ${heightClass} w-full overflow-hidden rounded-xl border border-white/10 bg-slate-950/90`}
    >
      {canLoadImage ? (
        <img
          src={image.url}
          alt={image.caption || title}
          loading="lazy"
          onClick={onZoom}
          onError={() => setImgFailed(true)}
          className={`h-full w-full ${
            fit === 'contain'
              ? 'object-contain bg-slate-950 p-1'
              : 'object-cover transition-transform duration-300 group-hover:scale-105'
          } ${onZoom ? 'cursor-zoom-in' : ''}`}
        />
      ) : (
        <div className="relative h-full w-full" onClick={onZoom}>
          <TacticalSvgIllustration variant={image.fallbackVariant} accent={cat.color} />
          {!compact && (
            <div className="absolute left-2.5 top-2.5 max-w-[calc(100%-3.5rem)] truncate rounded-md border border-white/10 bg-slate-950/75 px-2 py-0.5 text-[10px] font-medium text-slate-300 backdrop-blur-sm">
              Tactical Schema
            </div>
          )}
        </div>
      )}

      {onZoom && !compact && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onZoom();
          }}
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-slate-950/75 text-slate-200 opacity-85 backdrop-blur-md transition hover:bg-slate-900 hover:opacity-100 hover:text-white cursor-pointer"
          title="Bild vergrößern"
          aria-label="Bild vergrößern"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      )}

      {image.caption && !compact && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/75 to-transparent px-3 pb-2 pt-5 text-[11px] leading-snug text-slate-200">
          {image.caption}
        </div>
      )}
    </div>
  );
}

export function ClueImageGallery({
  images,
  category,
  title,
  heightClass = 'h-44',
  onOpenLightbox,
}: {
  images: ClueImage[];
  category: ClueCategory;
  title: string;
  heightClass?: string;
  onOpenLightbox?: (index: number) => void;
}) {
  const [idx, setIdx] = useState(0);
  if (!images.length) return null;
  const safeIdx = idx < images.length ? idx : 0;
  const active = images[safeIdx];

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <ClueImageCard
          key={active.url + safeIdx}
          image={active}
          category={category}
          title={title}
          heightClass={heightClass}
          onZoom={onOpenLightbox ? () => onOpenLightbox(safeIdx) : undefined}
        />
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIdx((prev) => (prev - 1 + images.length) % images.length);
              }}
              className="absolute left-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-slate-950/80 text-xs font-bold text-white backdrop-blur-md transition hover:bg-slate-900 cursor-pointer"
              aria-label="Vorheriges Bild"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIdx((prev) => (prev + 1) % images.length);
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-slate-950/80 text-xs font-bold text-white backdrop-blur-md transition hover:bg-slate-900 cursor-pointer"
              aria-label="Nächstes Bild"
            >
              ›
            </button>
            <div className="pointer-events-none absolute left-2.5 top-2.5 rounded-md border border-white/15 bg-slate-950/80 px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-slate-200 backdrop-blur-md">
              {safeIdx + 1} / {images.length}
            </div>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {images.map((img, i) => (
            <button
              key={img.url + i}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIdx(i);
              }}
              className={`h-1.5 flex-1 min-w-[16px] max-w-[36px] rounded-full transition cursor-pointer ${
                i === safeIdx ? 'bg-emerald-400' : 'bg-white/15 hover:bg-white/30'
              }`}
              title={img.caption || `Bild ${i + 1}`}
              aria-label={`Bild ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

