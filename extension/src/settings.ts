export type ThemeSetting = 'system' | 'light' | 'dark';
export type Settings = { theme: ThemeSetting; explorer: boolean; side: boolean };

const KEY = 'ui';
const DEFAULTS: Settings = { theme: 'system', explorer: true, side: true };

export async function loadSettings(): Promise<Settings> {
  const stored = await chrome.storage.local.get(KEY);
  return { ...DEFAULTS, ...(stored[KEY] as Partial<Settings> | undefined) };
}

export async function saveSettings(change: Partial<Settings>): Promise<void> {
  await chrome.storage.local.set({ [KEY]: { ...(await loadSettings()), ...change } });
}
