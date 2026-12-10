export type GameMusicMix = {
  gain: number;
  lowpassHz: number;
};

const MAX_MUSIC_GAIN = 0.36;
const BOOSTED_GAIN_MULTIPLIER = 1.5;
const GARAGE_GAIN_FACTOR = 0.4;
const OPEN_ROOM_CUTOFF_HZ = 18_000;
const GARAGE_CUTOFF_HZ = 2_500;

/** Resolve user volume and the current acoustic room into a safe audio mix. */
export function getGameMusicMix(volumePercent: number, inGarage: boolean, boosted = false): GameMusicMix {
  const clampedPercent = Number.isFinite(volumePercent)
    ? Math.max(0, Math.min(100, volumePercent))
    : 0;
  const userGain = clampedPercent / 100;

  return {
    gain: userGain * MAX_MUSIC_GAIN * (boosted ? BOOSTED_GAIN_MULTIPLIER : 1) * (inGarage ? GARAGE_GAIN_FACTOR : 1),
    lowpassHz: inGarage ? GARAGE_CUTOFF_HZ : OPEN_ROOM_CUTOFF_HZ,
  };
}
