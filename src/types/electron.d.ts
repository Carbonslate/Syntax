export interface AppInfo {
  name: string;
  version: string;
  platform: string;
  electronVersion: string;
  workspacePath: string;
}

export interface ShellOption {
  id: string;
  name: string;
  path: string;
  args: string[];
}

export interface CreateTerminalOptions {
  shellId?: string;
  cwd?: string;
  cols?: number;
  rows?: number;
}

export interface TerminalSessionInfo {
  id: string;
  shellId: string;
  shellName: string;
  cwd: string;
}

export interface TerminalDataEvent {
  id: string;
  data: string;
}

export interface TerminalExitEvent {
  id: string;
  exitCode: number;
  signal?: number;
}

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

export interface FileEntry {
  name: string;
  path: string;
  isDirectory: boolean;
}

export interface OpenFileResult {
  filePath: string;
  content: string;
}

export interface SyntaxAPI {
  platform: string;
  getAppInfo: () => Promise<AppInfo>;
  onOpenExternalFile: (callback: (payload: OpenFileResult) => void) => () => void;
  fs: {
    openFileDialog: () => Promise<OpenFileResult | null>;
    openFolderDialog: () => Promise<string | null>;
    readDir: (dirPath: string) => Promise<FileEntry[]>;
    readFile: (filePath: string) => Promise<string>;
    writeFile: (filePath: string, content: string) => Promise<boolean>;
    saveFileDialog: (content: string, defaultPath?: string) => Promise<string | null>;
    createFile: (parentDir: string, fileName: string) => Promise<string>;
    createFolder: (parentDir: string, folderName: string) => Promise<string>;
  };
  settings: {
    get: () => Promise<AppSettings>;
    save: (settings: AppSettings) => Promise<AppSettings>;
    getPath: () => Promise<string>;
  };
  terminal: {
    getShells: () => Promise<ShellOption[]>;
    create: (options: CreateTerminalOptions) => Promise<TerminalSessionInfo>;
    write: (id: string, data: string) => void;
    resize: (id: string, cols: number, rows: number) => void;
    kill: (id: string) => Promise<boolean>;
    onData: (callback: (event: TerminalDataEvent) => void) => () => void;
    onExit: (callback: (event: TerminalExitEvent) => void) => () => void;
  };
}

declare global {
  interface Window {
    syntaxAPI?: SyntaxAPI;
  }
}

export {};
