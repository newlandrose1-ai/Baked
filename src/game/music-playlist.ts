// The launch track is the first entry. Romance opens the app, cathedral
// follows, and industrial now occupies the third slot before the loop wraps.
export const GAME_MUSIC_TRACK_IDS = ['romance', 'cathedral', 'industrial'] as const;

export type GameMusicTrackId = typeof GAME_MUSIC_TRACK_IDS[number];

/** Return the next playlist index, wrapping from the final song to the first. */
export function nextMusicTrackIndex(currentIndex: number): number {
  const trackCount = GAME_MUSIC_TRACK_IDS.length;
  const normalizedIndex = Number.isFinite(currentIndex)
    ? ((Math.trunc(currentIndex) % trackCount) + trackCount) % trackCount
    : 0;
  return (normalizedIndex + 1) % trackCount;
}
