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
        fontSize: '0.85rem',
        color: '#f6ead5',
        background: 'rgba(13, 7, 4, 0.85)',
      }}
    >
      <span>Day {game.day}</span>
      <span>${game.money}</span>
      <span>{game.salt} g salt</span>
      <span>{(game.flourGrams / 1000).toFixed(1)} kg flour</span>
      <span>{game.ap} AP</span>
      <span>{game.bakeryName}</span>
    </header>
  );
}
