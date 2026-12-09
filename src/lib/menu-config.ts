/**
 * Menu config + the `.baked.json` save file.
 *
 * Menu.tsx arrived referencing this module, but it was NOT in the
 * uploads. The types and save-file shape below are reverse-engineered
 * from how Menu.tsx actually uses them, so the screen typechecks.
 * The plate positions (MENU_ITEMS[].box) were placeholders for the
 * original menu art's hot-spots — the Menu was rebuilt around the
 * garage door 8 Dec 2026 and nothing read them, so they were
 * removed in the repo audit the same day. Do not resurrect them
 * unless the old plate layout is wanted back.
 *
 * Save format (resolved 8 Dec 2026, docs/OPEN-QUESTIONS.md #10):
 * version 2 wraps the LIVE store — the same GameState shape that
 * localStorage (`baked-save-v1`) holds — plus the Menu's sound
 * settings, in a versioned envelope. Version 1 held settings only
 * and was never wired to the store; a v1 file is refused with a
 * clear message. The game state inside is validated with the
 * store's own shape check, so a damaged file is refused, never
 * half-loaded.
 */
import type { GameState } from '../game/store.ts';
import { isValidGameState } from '../game/store.ts';

export type MenuId = 'new' | 'load' | 'settings';

export interface Settings {
  music: number;
  sfx: number;
  flourDust: boolean;
  haptics: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  music: 70,
  sfx: 70,
  flourDust: true,
  haptics: true,
};

const SETTINGS_KEY = 'baked-settings-v1';

function isValidSettings(v: unknown): v is Settings {
  if (typeof v !== 'object' || v === null) return false;
  const s = v as Record<string, unknown>;
  return (
    typeof s.music === 'number' &&
    Number.isFinite(s.music) &&
    typeof s.sfx === 'number' &&
    Number.isFinite(s.sfx) &&
    typeof s.flourDust === 'boolean' &&
    (s.haptics === undefined || typeof s.haptics === 'boolean')
  );
}

export function loadSettings(): Settings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? 'null') as unknown;
    if (isValidSettings(parsed)) return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    // Preferences are optional and must never block the game.
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: Settings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Private browsing and storage quotas must not block menu interaction.
  }
}

export const SAVE_FILE_VERSION = 2;

export interface SaveFile {
  app: 'baked';
  version: 2;
  name: string;
  createdAt: string;
  data: { game: GameState; settings: Settings };
}

/** Build a `.baked.json` file from the live store. */
export function exportSaveFile(game: GameState, settings: Settings): SaveFile {
  return {
    app: 'baked',
    version: SAVE_FILE_VERSION,
    name: game.bakeryName,
    createdAt: new Date().toISOString(),
    data: { game, settings },
  };
}

export function parseSaveFile(text: string): SaveFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("That file isn't a Baked save file.");
  }
  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error("That file isn't a Baked save file.");
  }
  const f = parsed as Partial<SaveFile>;
  if (f.app !== 'baked') {
    throw new Error("That file isn't a Baked save file.");
  }
  if (f.version !== SAVE_FILE_VERSION) {
    throw new Error(
      'That save is from an older version of Baked and can\'t be loaded.',
    );
  }
  if (
    typeof f.name !== 'string' ||
    typeof f.data !== 'object' ||
    f.data === null
  ) {
    throw new Error("That file isn't a Baked save file.");
  }
  const data = f.data as { game?: unknown; settings?: unknown };
  if (!isValidGameState(data.game)) {
    throw new Error("That save file is damaged and can't be loaded.");
  }
  // The bakery is the valuable part; if the sound settings in the
  // file are wrong-shaped, fall back to defaults instead of
  // refusing the whole save.
  const settings = isValidSettings(data.settings)
    ? { ...DEFAULT_SETTINGS, ...data.settings }
    : DEFAULT_SETTINGS;
  return {
    ...(parsed as SaveFile),
    data: { game: data.game, settings },
  };
}
