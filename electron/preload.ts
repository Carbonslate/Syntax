import { contextBridge, ipcRenderer } from 'electron';
import type { AppInfo } from './services/appInfo';
import type { FileEntry } from './services/fileService';
import type { AppSettings } from './services/settingsService';
import type {
  CreateTerminalOptions,
  ShellOption,
  TerminalSessionInfo,
} from './services/terminalService';

export interface RendererAppInfo extends AppInfo {
  workspacePath: string;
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

export interface OpenFileResult {
  filePath: string;
  content: string;
}

export interface SyntaxAPI {
  platform: NodeJS.Platform;
  getAppInfo: () => Promise<RendererAppInfo>;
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

const syntaxAPI: SyntaxAPI = {
  platform: process.platform,
  getAppInfo: () => ipcRenderer.invoke('app:get-info'),
  onOpenExternalFile: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: OpenFileResult) => {
      callback(payload);
    };
    ipcRenderer.on('app:open-file', listener);
    return () => {
      ipcRenderer.removeListener('app:open-file', listener);
    };
  },
  fs: {
    openFileDialog: () => ipcRenderer.invoke('dialog:open-file'),
    openFolderDialog: () => ipcRenderer.invoke('dialog:open-folder'),
    readDir: (dirPath) => ipcRenderer.invoke('fs:read-dir', dirPath),
    readFile: (filePath) => ipcRenderer.invoke('fs:read-file', filePath),
    writeFile: (filePath, content) => ipcRenderer.invoke('fs:write-file', filePath, content),
    saveFileDialog: (content, defaultPath) =>
      ipcRenderer.invoke('dialog:save-file', content, defaultPath),
    createFile: (parentDir, fileName) => ipcRenderer.invoke('fs:create-file', parentDir, fileName),
    createFolder: (parentDir, folderName) =>
      ipcRenderer.invoke('fs:create-folder', parentDir, folderName),
  },
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    save: (settings) => ipcRenderer.invoke('settings:save', settings),
    getPath: () => ipcRenderer.invoke('settings:get-path'),
  },
  terminal: {
    getShells: () => ipcRenderer.invoke('terminal:shells'),
    create: (options) => ipcRenderer.invoke('terminal:create', options),
    write: (id, data) => ipcRenderer.send('terminal:write', { id, data }),
    resize: (id, cols, rows) => ipcRenderer.send('terminal:resize', { id, cols, rows }),
    kill: (id) => ipcRenderer.invoke('terminal:kill', id),
    onData: (callback) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: TerminalDataEvent) => {
        callback(payload);
      };
      ipcRenderer.on('terminal:data', listener);
      return () => {
        ipcRenderer.removeListener('terminal:data', listener);
      };
    },
    onExit: (callback) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: TerminalExitEvent) => {
        callback(payload);
      };
      ipcRenderer.on('terminal:exit', listener);
      return () => {
        ipcRenderer.removeListener('terminal:exit', listener);
      };
    },
  },
};

contextBridge.exposeInMainWorld('syntaxAPI', syntaxAPI);
