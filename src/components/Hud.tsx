import { Link } from 'react-router-dom';
import { heatLabel } from '../game/rules.ts';
import type { GameState } from '../game/store.ts';

/**
 * HUD — the one header, on every game screen (shared visual
 * language, 8 Dec 2026 garage tabs pass). Day · cash · salt ·
 * flour · AP · bakery name · Menu. It is the SINGLE source for
 * those numbers in the garage: the old "Stock & cash" section
 * was deleted (8 Dec 2026) because it duplicated the Hud, so
 * the `garage-inventory` anchor — and the `garage-salt` /
 * `garage-flour` / `garage-money` anchors — live here now.
 * Type scale: labels in the body face, numbers in JetBrains Mono.
 *
 * Heat (HANDOVER §14.1, 9 Dec 2026 audit) also lives here: the
 * Hud is the Instinct meter — the heat number with its threshold
 * label, so the pressure is visible on every screen without
 * opening a panel.
 */
export function Hud({ game }: { game: GameState }) {
  return (
    <header
      data-testid="hud"
      style={{
        display: 'flex',
        gap: '1rem',
        flexWrap: 'wrap',
        padding: '0.5rem 0.75rem',
        // FIXED 8 Dec 2026 (mobile audit): this is a TOP sticky bar,
        // so it needs the top safe-area inset (notch), not the bottom
        // one — the old paddingBottom left it under the notch on
        // phones with a camera cutout.
        paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
        fontSize: '0.85rem',
        color: '#f6ead5',
        background: 'rgba(13, 7, 4, 0.92)',
        position: 'sticky',
        top: 0,
        zIndex: 20,
      }}
    >
      {/* display: contents — the wrapper carries the anchor but
          does not change the flex layout. */}
      <span data-testid="garage-inventory" style={{ display: 'contents' }}>
        <span>
          Day <span className="font-mono font-semibold tabular-nums">{game.day}</span>
        </span>
        <span data-testid="garage-money">
          <span className="font-mono font-semibold tabular-nums">${game.money}</span>
        </span>
        <span data-testid="garage-salt">
          <span className="font-mono font-semibold tabular-nums">{game.salt}</span> g salt
        </span>
        <span data-testid="garage-flour">
          <span className="font-mono font-semibold tabular-nums">{(game.flourGrams / 1000).toFixed(1)}</span> kg flour
        </span>
        <span>
          <span className="font-mono font-semibold tabular-nums">{game.ap}</span> AP
        </span>
        <span data-testid="garage-heat">
          Heat <span className="font-mono font-semibold tabular-nums">{game.heat}</span>
          {game.heat >= 30 ? ` · ${heatLabel(game.heat)}` : ''}
        </span>
      </span>
      <span>{game.bakeryName}</span>
      <Link to="/" className="ml-auto min-h-[44px] py-2 text-[#e8a33d] underline decoration-dotted underline-offset-4">
        Menu
      </Link>
    </header>
  );
}
