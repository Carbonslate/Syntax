import { app } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';

export interface AppSettings {
  editor: {
    fontSize: number;
    tabSize: number;
    wordWrap: 'off' | 'on';
    minimap: boolean;
    lineNumbers: 'on' | 'off' | 'relative';
    fontFamily: string;
  };
  terminal: {
    fontSize: number;
    cursorBlink: boolean;
    scrollback: number;
    defaultShell: string;
  };
  workbench: {
    showExplorer: boolean;
    showTerminal: boolean;
    accentColor: string;
  };
  keybindings: {
    toggleExplorer: string;
    toggleTerminal: string;
    newTerminal: string;
    openFile: string;
    openFolder: string;
    saveFile: string;
    openSettings: string;
    commandPalette: string;
  };
}

export const DEFAULT_SETTINGS: AppSettings = {
  editor: {
    fontSize: 14,
    tabSize: 2,
    wordWrap: 'off',
    minimap: false,
    lineNumbers: 'on',
    fontFamily: "'Cascadia Code', 'JetBrains Mono', 'Fira Code', Consolas, monospace",
  },
  terminal: {
    fontSize: 13,
    cursorBlink: true,
    scrollback: 5000,
    defaultShell: '',
  },
  workbench: {
    showExplorer: true,
    showTerminal: true,
    accentColor: '#3b82f6',
  },
  keybindings: {
    toggleExplorer: 'Ctrl+B',
    toggleTerminal: 'Ctrl+`',
    newTerminal: 'Ctrl+Shift+`',
    openFile: 'Ctrl+O',
    openFolder: 'Ctrl+Shift+O',
    saveFile: 'Ctrl+S',
    openSettings: 'Ctrl+,',
    commandPalette: 'Ctrl+Shift+P',
  },
};

export function getSettingsFilePath(): string {
  return path.join(app.getPath('userData'), 'settings.json');
}

function mergeSettings(raw: Partial<AppSettings>): AppSettings {
  return {
    editor: { ...DEFAULT_SETTINGS.editor, ...(raw.editor ?? {}) },
    terminal: { ...DEFAULT_SETTINGS.terminal, ...(raw.terminal ?? {}) },
    workbench: { ...DEFAULT_SETTINGS.workbench, ...(raw.workbench ?? {}) },
    keybindings: { ...DEFAULT_SETTINGS.keybindings, ...(raw.keybindings ?? {}) },
  };
}

export async function loadSettings(): Promise<AppSettings> {
  const filePath = getSettingsFilePath();
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(content) as Partial<AppSettings>;
    return mergeSettings(parsed);
  } catch {
    await saveSettings(DEFAULT_SETTINGS);
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<AppSettings> {
  const filePath = getSettingsFilePath();
  const merged = mergeSettings(settings);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(merged, null, 2), 'utf-8');
  return merged;
}
