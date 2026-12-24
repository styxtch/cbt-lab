import { useEffect, useState } from 'react';
import { X, ZoomIn } from 'lucide-react';

interface QuestionImageProps {
  src: string;
  alt?: string;
  compact?: boolean;
  forceLight?: boolean;
}

export function QuestionImage({
  src,
  alt = 'Ilustrasi soal',
  compact = false,
  forceLight = false,
}: QuestionImageProps) {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomed(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomed]);

  return (
    <>
      <div className="mt-4">
        <button
          type="button"
          onClick={() => setZoomed(true)}
          title="Klik untuk memperbesar gambar"
          className={`group relative inline-block max-w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition-colors hover:border-blue-400 ${
            forceLight ? '' : 'dark:border-obs-border dark:bg-obs-elevated dark:hover:border-obs-accent/60'
          }`}
        >
          <img
            src={src}
            alt={alt}
            className={`block w-auto max-w-full object-contain ${
              compact ? 'max-h-40' : 'max-h-72 sm:max-h-80'
            }`}
          />
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2 py-1 text-[11px] font-medium text-white opacity-85 transition-opacity group-hover:opacity-100">
            <ZoomIn className="h-3.5 w-3.5" />
            Perbesar
          </span>
        </button>
      </div>

      {zoomed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          onClick={() => setZoomed(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Perbesar gambar soal"
        >
          <button
            type="button"
            onClick={() => setZoomed(false)}
            aria-label="Tutup gambar"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={src}
            alt={alt}
            onClick={(e) => e.stopPropagation()}
            className={`max-h-[88vh] max-w-[92vw] rounded-xl border border-white/15 bg-white object-contain shadow-2xl ${
              forceLight ? '' : 'dark:bg-obs-card'
            }`}
          />
        </div>
      )}
    </>
  );
}
