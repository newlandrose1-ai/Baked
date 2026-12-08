import { Link } from 'react-router-dom';
import type { GameState } from '../game/store.ts';

/**
 * HUD — minimal, but no longer a stub: it shows day, cash, salt,
 * flour and AP, all live from the store. Replace with the real HUD
 * when it is supplied.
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
      <span>Day {game.day}</span>
      <span>${game.money}</span>
      <span>{game.salt} g salt</span>
      <span>{(game.flourGrams / 1000).toFixed(1)} kg flour</span>
      <span>{game.ap} AP</span>
      <span>{game.bakeryName}</span>
      <Link to="/" className="ml-auto min-h-[44px] py-2 text-[#e8a33d] underline decoration-dotted underline-offset-4">
        Menu
      </Link>
    </header>
  );
}
