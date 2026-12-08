/**
 * Menu config — STUB.
 *
 * Menu.tsx arrived referencing this module, but it was NOT in the
 * uploads. The types and save-file shape below are reverse-engineered
 * from how Menu.tsx actually uses them, so the screen typechecks.
 * The plate positions (MENU_ITEMS[].box) are placeholders — the
 * original menu art's hot-spots were in the missing module. Replace
 * them with the real positions when the original is supplied, and
 * do not treat these boxes as the designed layout.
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

export interface MenuItem {
  id: MenuId;
  label: string;
  hint: string;
  box: { left: number; top: number; width: number; height: number };
}

// TODO: replace with the real hot-spot boxes from the original
// menu-config. These three plates are evenly spaced placeholders.
export const MENU_ITEMS: MenuItem[] = [
  { id: 'new', label: 'New Bake', hint: 'Start a new bakery', box: { left: 8, top: 62, width: 22, height: 14 } },
  { id: 'load', label: 'Load', hint: 'Open a .baked.json save file', box: { left: 39, top: 62, width: 22, height: 14 } },
  { id: 'settings', label: 'Settings', hint: 'Music, sound effects, lamp glow', box: { left: 70, top: 62, width: 22, height: 14 } },
];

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
