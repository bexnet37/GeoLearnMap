import { X } from 'lucide-react';
import { useUiStore } from '../../store/useUiStore';
import { ClueImageCard } from '../common/ClueVisualFallback';

export function ImageLightbox() {
  const lightbox = useUiStore((s) => s.lightbox);
  const openLightbox = useUiStore((s) => s.openLightbox);

  if (!lightbox) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 p-6 backdrop-blur-md"
      onClick={() => openLightbox(null)}
    >
      <div
        className="glass-panel-strong animate-fade-scale relative w-full max-w-3xl overflow-hidden rounded-2xl p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-bold text-white">
              {lightbox.title}
            </h3>
            <p className="text-xs text-slate-400">{lightbox.regionLabel}</p>
          </div>
          <button
            type="button"
            onClick={() => openLightbox(null)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ClueImageCard
          image={lightbox.image}
          category="vegetation"
          title={lightbox.title}
          heightClass="h-[58vh]"
        />
      </div>
    </div>
  );
}
