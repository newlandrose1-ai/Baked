import type { LocationGlyph } from '../../game/config.ts';

/**
 * Node glyphs — hand-drawn inline SVG, one per location.
 *
 * No image files: the map's visual language is drawn, not supplied.
 * Stroke-only, currentColor, so the node's accent colour drives the
 * look. Keep each glyph readable at 28 px on a phone.
 */
export function NodeGlyph({
  glyph,
  className,
}: {
  glyph: LocationGlyph | 'unknown';
  className?: string;
}) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true,
  };
  switch (glyph) {
    case 'loaf':
      return (
        <svg {...common}>
          <path d="M4 13c0-3.2 3.6-5.5 8-5.5S20 9.8 20 13c0 2.6-3.6 4-8 4s-8-1.4-8-4Z" />
          <path d="M9 10.2l2 1.4M13.5 9.4l2 1.4" />
        </svg>
      );
    case 'speaker':
      return (
        <svg {...common}>
          <rect x="3.5" y="9" width="4" height="6" rx="1" />
          <path d="M7.5 9.5 13 5.5v13l-5.5-4" />
          <path d="M15.5 9.2c1.3 1 1.3 4.6 0 5.6M18 7.2c2 1.8 2 7.8 0 9.6" />
        </svg>
      );
    case 'cards':
      return (
        <svg {...common}>
          <rect x="6" y="3.5" width="12" height="17" rx="2" />
          <path d="M12 7.5l1.2 2.4 2.6.4-1.9 1.9.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.9 2.6-.4z" />
        </svg>
      );
    case 'landmark':
      return (
        <svg {...common}>
          <path d="M12 21s-6.5-5.4-6.5-10.5a6.5 6.5 0 1 1 13 0C18.5 15.6 12 21 12 21Z" />
          <circle cx="12" cy="10.5" r="2.3" />
        </svg>
      );
    case 'clipboard':
      return (
        <svg {...common}>
          <rect x="6" y="4.5" width="12" height="16.5" rx="2" />
          <path d="M9.5 4.5a2.5 2.5 0 0 1 5 0" />
          <path d="M9.5 11h5M9.5 15h3.5" />
        </svg>
      );
    case 'stall':
      return (
        <svg {...common}>
          <path d="M4 9.5 5.5 5h13L20 9.5" />
          <path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0" />
          <path d="M6.5 12.5V20M17.5 12.5V20M6.5 20h11" />
        </svg>
      );
    case 'mill':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="1.4" />
          <path d="M12 3.5v7M12 13.5v7M3.5 12h7M13.5 12h7M6 6l4.2 4.2M13.8 13.8 18 18M18 6l-4.2 4.2M10.2 13.8 6 18" />
        </svg>
      );
    case 'waves':
      return (
        <svg {...common}>
          <path d="M3 8.5c2.5 0 2.5 2 5 2s2.5-2 5-2 2.5 2 5 2 2.5-2 3-1.6" />
          <path d="M3 15c2.5 0 2.5 2 5 2s2.5-2 5-2 2.5 2 5 2 2.5-2 3-1.6" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <text
            x="12"
            y="17"
            textAnchor="middle"
            fontSize="14"
            fontWeight="700"
            fill="currentColor"
            stroke="none"
          >
            ?
          </text>
        </svg>
      );
  }
}
