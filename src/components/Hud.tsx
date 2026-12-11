import { Link } from 'react-router-dom';
import { MAX_AP } from '../game/config.ts';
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
 * opening a panel. AP gets the larger treatment: it is the daily
 * decision resource shared by service and map unlocks.
 */
export function Hud({ game }: { game: GameState }) {
  const apPercent = Math.max(0, Math.min(100, (game.ap / MAX_AP) * 100));
  const apHint =
    game.ap >= MAX_AP
      ? `${MAX_AP} AP covers all regulars + one turf unlock`
      : game.ap >= 4
        ? 'Enough to serve all regulars · one unlock needs 2 AP'
        : game.ap >= 2
          ? 'Choose: serve a regular or unlock 1 node'
          : game.ap === 1
            ? '1 AP left · one low-cost serve'
            : 'No AP left · End Day resets the budget';

  return (
    <header
      data-testid="hud"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.45rem',
        padding: '0.45rem 0.6rem 0.55rem',
        // FIXED 8 Dec 2026 (mobile audit): this is a TOP sticky bar,
        // so it needs the top safe-area inset (notch), not the bottom
        // one — the old paddingBottom left it under the notch on
        // phones with a camera cutout.
        paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
        fontSize: '0.68rem',
        color: '#E8E6E3',
        background: 'rgba(26, 18, 12, 0.97)',
        borderBottom: '1px solid #4A4A4C',
        overflow: 'hidden',
        position: 'sticky',
        top: 0,
        zIndex: 20,
      }}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        {/* display: contents — the wrapper carries the anchor but
            does not change the flex layout. */}
        <span data-testid="garage-inventory" className="contents">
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
          <span data-testid="garage-heat">
            Heat <span className="font-mono font-semibold tabular-nums">{game.heat}</span>
            {game.heat >= 30 ? ` · ${heatLabel(game.heat)}` : ''}
          </span>
        </span>
        {/* Bakery name: ellipsises instead of forcing another HUD
            row (9 Dec 2026 mobile-format pass). */}
        <span
          style={{
            flex: '1 1 5rem',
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
          className="ml-auto inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center px-1 text-center text-[#E8A04A] underline decoration-dotted underline-offset-4"
        >
          Menu
        </Link>
      </div>

      <section
        className={`baked-ap-meter ${game.ap <= 1 ? 'baked-ap-meter--critical' : ''}`}
        data-testid="ap-meter"
        aria-label={`Action points: ${game.ap} of ${MAX_AP} remaining`}
      >
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-[#f4c979]">Daily action points</p>
            <p className="mt-0.5 truncate text-[0.68rem] text-[#d9c4a6]">{apHint}</p>
          </div>
          <p className="shrink-0 font-mono text-2xl font-bold leading-none tabular-nums text-[#fff0c9]">
            {game.ap}<span className="text-sm text-[#cbb79b]"> / {MAX_AP} AP</span>
          </p>
        </div>
        <div
          className="mt-2 h-2.5 overflow-hidden rounded-full border border-[#8c632f] bg-[#2c1b0d]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={MAX_AP}
          aria-valuenow={Math.max(0, Math.min(MAX_AP, game.ap))}
          aria-valuetext={`${game.ap} action points remaining`}
        >
          <span className="block h-full rounded-full bg-gradient-to-r from-[#d28a2c] via-[#f4c979] to-[#fff0c9] transition-[width] duration-300" style={{ width: `${apPercent}%` }} />
        </div>
        <div className="mt-1 flex justify-between gap-2 text-[0.6rem] uppercase tracking-[0.12em] text-[#a99479]">
          <span>{MAX_AP - game.ap} spent today</span>
          <span>resets at End Day</span>
        </div>
      </section>
    </header>
  );
}
