import { CATEGORY_MAP } from '../../data/categories';
import { INDONESIA_PROVINCE_SVG_PATHS } from '../../data/countries/id/outlinePaths';
import type { Clue } from '../../types/clue';

const SVG_W = 420;
const SVG_H = 165;
const MIN_LNG = 94.5;
const MAX_LNG = 141.5;
const MAX_LAT = 6.8;
const MIN_LAT = -11.5;

function project([lng, lat]: [number, number]): [number, number] {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * SVG_W;
  const y = ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * SVG_H;
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
}

interface IndonesiaMiniMapProps {
  clue: Clue;
  heightClass?: string;
}

/**
 * Zero-WebGL-context archipelago mini-map highlighting the clue's EXACT real
 * administrative province boundaries (never coarse rectangles or triangles).
 */
export function IndonesiaMiniMap({ clue, heightClass = 'h-32' }: IndonesiaMiniMapProps) {
  const cat = CATEGORY_MAP[clue.category];
  const highlightedProvinces = new Set(clue.provinceIds || []);
  const isNational = clue.scope === 'national';
  const [fx, fy] = project(clue.focusPoint);

  return (
    <div
      className={`relative ${heightClass} w-full overflow-hidden rounded-xl border border-white/10 bg-[#07101f]`}
    >
      <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="h-full w-full">
        {/* Subtle equator line */}
        <line
          x1="0"
          y1="61"
          x2={SVG_W}
          y2="61"
          stroke="#1e293b"
          strokeWidth="0.7"
          strokeDasharray="3 3"
        />

        {/* Real 38 Indonesian provinces — exact geographic boundaries */}
        {INDONESIA_PROVINCE_SVG_PATHS.map((prov) => {
          const isMatch = isNational || highlightedProvinces.has(prov.id);
          return (
            <path
              key={prov.id}
              d={prov.d}
              fill={isMatch ? cat.fillColor : '#1e293b'}
              fillOpacity={isMatch ? (isNational ? 0.35 : 0.72) : 0.9}
              stroke={isMatch ? cat.color : '#475569'}
              strokeWidth={isMatch ? 0.9 : 0.5}
            />
          );
        })}

        {/* Anchor point marker */}
        <circle cx={fx} cy={fy} r="9" fill={cat.color} opacity="0.28" />
        <circle cx={fx} cy={fy} r="3.8" fill={cat.color} stroke="#ffffff" strokeWidth="1.4" />
      </svg>

      <div className="pointer-events-none absolute left-2 top-2 max-w-[calc(100%-1rem)] truncate rounded-md border border-white/10 bg-slate-950/80 px-2 py-0.5 text-[10px] font-medium text-slate-200 backdrop-blur-sm">
        {isNational ? 'Landesweit · ' : 'Verbreitung: '}
        {clue.regionLabel}
      </div>
    </div>
  );
}
