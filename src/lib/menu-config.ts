/**
 * Menu config — STUB.
 *
 * Menu.tsx arrived referencing this module, but it was NOT in the
 * uploads. The types and save-file shape below are reverse-engineered
 * from how Menu.tsx actually uses them, so the screen typechecks.
 * The plate positions (MENU_ITEMS[].box) were placeholders for the
 * original menu art's hot-spots — the Menu was rebuilt around the
 * garage door 8 Dec 2026 and nothing read them, so they were
 * removed in the repo audit the same day. Do not resurrect them
 * unless the old plate layout is wanted back.
 */
export type MenuId = 'new' | 'load' | 'settings';

export interface Settings {
  music: number;
  sfx: number;
  flourDust: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  music: 70,
  sfx: 70,
  flourDust: true,
};

export interface SaveFile {
  app: 'baked';
  version: 1;
  name: string;
  createdAt: string;
  data: { settings: Settings };
}

export function parseSaveFile(text: string): SaveFile {
  const parsed: unknown = JSON.parse(text);
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    (parsed as SaveFile).app !== 'baked' ||
    typeof (parsed as SaveFile).name !== 'string'
  ) {
    throw new Error('Not a Baked save file.');
  }
  return parsed as SaveFile;
}
