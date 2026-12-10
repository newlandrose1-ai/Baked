import assert from 'node:assert/strict';
import test from 'node:test';
import { getGameMusicMix } from './music-mix.ts';

test('garage music is quieter and more muffled than the open mix', () => {
  const open = getGameMusicMix(70, false);
  const garage = getGameMusicMix(70, true);

  assert.ok(garage.gain < open.gain);
  assert.ok(garage.lowpassHz < open.lowpassHz);
});

test('music volume clamps to silence and the configured maximum', () => {
  assert.equal(getGameMusicMix(0, false).gain, 0);
  assert.equal(getGameMusicMix(-50, false).gain, 0);
  assert.equal(getGameMusicMix(150, false).gain, 0.36);
  assert.equal(getGameMusicMix(Number.NaN, false).gain, 0);
});

test('soundtrack boost raises the music without removing the garage duck and filter', () => {
  const normal = getGameMusicMix(70, false);
  const boosted = getGameMusicMix(70, false, true);
  const boostedGarage = getGameMusicMix(70, true, true);

  assert.ok(boosted.gain > normal.gain);
  assert.ok(boostedGarage.gain < boosted.gain);
  assert.ok(boostedGarage.lowpassHz < boosted.lowpassHz);
});
