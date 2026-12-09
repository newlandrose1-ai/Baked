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
        // 9 Dec 2026 mobile-format pass: the 1rem gaps pushed the
        // 7 stats + name + Menu link to 3 wrapped rows (~120 px)
        // at 360 px. Tighter gaps let the 6 stats fit one row and
        // the name + Menu take a second, predictable row.
        gap: '0.5rem',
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
      {/* Bakery name: ellipsises instead of forcing a third HUD
          row (9 Dec 2026 mobile-format pass). */}
      <span
        style={{
          flex: '1 1 auto',
          minWidth: 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {game.bakeryName}
      </span>
      {/* 9 Dec 2026 mobile-format pass: the Menu link was 44 px
          tall but only ~30 px wide — the only way back to the
          Menu from every game screen. Now a real 44×44 target. */}
      <Link
        to="/"
        className="ml-auto inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-3 text-center text-[#e8a33d] underline decoration-dotted underline-offset-4"
      >
        Menu
      </Link>
    </header>
  );
}
