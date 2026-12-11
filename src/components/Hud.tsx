import { Link } from 'react-router-dom';
import { Menu as MenuIcon } from 'lucide-react';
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
  return (
    <header
      data-testid="hud"
      className="hud-topbar"
    >
      <div data-testid="garage-inventory" className="hud-metrics">
        <span className="hud-stat">Day <b className="font-mono">{game.day}</b></span>
        <span data-testid="garage-money" className="hud-stat"><b className="font-mono">${game.money}</b></span>
        <span data-testid="garage-salt" className="hud-stat"><b className="font-mono">{game.salt}</b><small>salt</small></span>
        <span data-testid="garage-flour" className="hud-stat"><b className="font-mono">{(game.flourGrams / 1000).toFixed(1)}</b><small>kg</small></span>
        <span data-testid="garage-heat" className="hud-stat"><small>Heat</small> <b className="font-mono">{game.heat}</b>{game.heat >= 30 && <span className="hud-heat-label">{heatLabel(game.heat)}</span>}</span>
      </div>
      <div
        className={`hud-ap ${game.ap <= 1 ? 'hud-ap--critical' : ''}`}
        data-testid="ap-meter"
        aria-label={`Action points: ${game.ap} of ${MAX_AP} remaining`}
      >
        <span className="hud-ap__label">AP</span>
        <span className="hud-ap__dots" aria-hidden="true">
          {Array.from({ length: MAX_AP }, (_, index) => <i key={index} className={index < game.ap ? 'is-full' : ''} />)}
        </span>
        <span className="hud-ap__count font-mono">{game.ap}/{MAX_AP}</span>
      </div>
      <span className="sr-only">{game.bakeryName}</span>
      <Link
        to="/"
        className="hud-menu"
        aria-label="Open menu"
        title="Menu"
      >
        <MenuIcon aria-hidden="true" className="h-5 w-5" />
      </Link>
    </header>
  );
}
