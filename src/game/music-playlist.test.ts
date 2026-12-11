import assert from 'node:assert/strict';
import test from 'node:test';
import { GAME_MUSIC_TRACK_IDS, nextMusicTrackIndex } from './music-playlist.ts';

test('game soundtrack launches with romance, then cycles cathedral, industrial, and back to romance', () => {
  assert.deepEqual(GAME_MUSIC_TRACK_IDS, ['romance', 'cathedral', 'industrial']);
  assert.equal(nextMusicTrackIndex(0), 1);
  assert.equal(nextMusicTrackIndex(1), 2);
  assert.equal(nextMusicTrackIndex(2), 0);
});

test('playlist index advancement normalizes unexpected indexes safely', () => {
  assert.equal(nextMusicTrackIndex(3), 1);
  assert.equal(nextMusicTrackIndex(-1), 0);
  assert.equal(nextMusicTrackIndex(Number.NaN), 1);
});
