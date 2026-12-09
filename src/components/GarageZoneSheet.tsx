import { useEffect, type ReactNode } from 'react';

/**
 * Zone sheet — the mobile full-screen panel for one garage zone.
 *
 * Same pattern as the map's NodeSheet: bottom-anchored sheet,
 * safe-area padding, min 44 px targets, backdrop + X + Escape to
 * close — plus a clear "← Back to the garage" footer, so the
 * garage → zone → garage round trip never detours anywhere.
 * The sheet is a view: it navigates or dispatches through the
 * engine, it never settles anything itself.
 */
export function GarageZoneSheet({
  title,
  tagline,
  accent,
  onClose,
  children,
  /** Footer button label — default is the garage round trip.
      Other screens reuse the sheet pattern with their own return
      (e.g. Flour's order ticket goes "← Back to pouring"). */
  backLabel = '← Back to the garage',
}: {
  title: string;
  tagline?: string;
  accent: string;
  onClose: () => void;
  children: ReactNode;
  backLabel?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // 9 Dec 2026 mobile-format pass: same scroll-lock as NodeSheet
  // — dragging on the backdrop area could scroll the page behind
  // the sheet (notably iOS Safari).
  useEffect(() => {
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="fade-in absolute inset-0 cursor-default bg-black/70"
      />
      <section
        // 9 Dec 2026 mobile-format pass: overscroll-contain stops
        // sheet scrolling chaining to the page behind it.
        className="sheet-up absolute inset-x-0 bottom-0 mx-auto max-h-[86dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-2xl border-t-2 bg-[#1d130c] pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 text-[#f6ead5] shadow-2xl"
        style={{ borderTopColor: accent }}
      >
        <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-[#4c3420]" aria-hidden="true" />
        <div className="pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="font-serif-baked text-2xl font-bold leading-tight">{title}</h2>
              {tagline && (
                <p className="text-xs uppercase tracking-[0.12em] text-[#cbb79b]">{tagline}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-[#4c3420] text-xl leading-none"
            >
              ×
            </button>
          </div>

          <div className="mt-4">{children}</div>

          <button
            type="button"
            onClick={onClose}
            className="btn-ghost mt-4 flex min-h-[52px] w-full items-center justify-center gap-2"
          >
            {backLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
