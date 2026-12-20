import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useUiStore } from '../../store/useUiStore';
import { ClueImageCard } from '../common/ClueVisualFallback';

export function ImageLightbox() {
  const lightbox = useUiStore((s) => s.lightbox);
  const openLightbox = useUiStore((s) => s.openLightbox);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (lightbox) {
      setIndex(lightbox.initialIndex ?? 0);
    }
  }, [lightbox]);

  useEffect(() => {
    if (!lightbox) return;
    const list = lightbox.images?.length ? lightbox.images : [lightbox.image];
    if (list.length <= 1) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setIndex((i) => (i + 1) % list.length);
      } else if (e.key === 'ArrowLeft') {
        setIndex((i) => (i - 1 + list.length) % list.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  if (!lightbox) return null;

  const images = lightbox.images?.length ? lightbox.images : [lightbox.image];
  const safeIndex = index < images.length ? index : 0;
  const activeImage = images[safeIndex];

  return (
    <div
      id="image-lightbox"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md md:p-8"
      onClick={() => openLightbox(null)}
    >
      <div
        className="glass-panel-strong animate-fade-scale relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="truncate font-display text-base font-bold text-white">
              {lightbox.title}
            </h3>
            <p className="truncate text-xs text-slate-400">
              {lightbox.regionLabel}
              {images.length > 1 ? ` · Bild ${safeIndex + 1} von ${images.length}` : ''}
              {activeImage.credit ? ` · Quelle: ${activeImage.credit}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openLightbox(null)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Lightbox schließen"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative">
          <ClueImageCard
            key={activeImage.url + safeIndex}
            image={activeImage}
            category="vegetation"
            title={lightbox.title}
            heightClass="h-[68vh]"
            fit="contain"
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setIndex((i) => (i - 1 + images.length) % images.length)}
                className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-slate-950/85 text-white shadow-lg transition hover:bg-slate-900 cursor-pointer"
                aria-label="Vorheriges Bild"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setIndex((i) => (i + 1) % images.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-slate-950/85 text-white shadow-lg transition hover:bg-slate-900 cursor-pointer"
                aria-label="Nächstes Bild"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {images.length > 1 && (
          <div className="mt-3 flex items-center justify-center gap-1.5 overflow-x-auto">
            {images.map((img, i) => (
              <button
                key={img.url + i}
                type="button"
                onClick={() => setIndex(i)}
                className={`rounded-lg border px-2.5 py-1 font-mono-tech text-[11px] transition cursor-pointer ${
                  i === safeIndex
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                #{i + 1}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
