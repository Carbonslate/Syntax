import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import path from 'node:path';
import { getAppInfo } from './services/appInfo';
import {
  createNewFile,
  createNewFolder,
  readDirectory,
  readTextFile,
  writeTextFile,
} from './services/fileService';
import {
  getSettingsFilePath,
  loadSettings,
  saveSettings,
  type AppSettings,
} from './services/settingsService';
import {
  createTerminalSession,
  getAvailableShells,
  killAllTerminalSessions,
  killTerminalSession,
  resizeTerminalSession,
  writeToTerminalSession,
  type CreateTerminalOptions,
} from './services/terminalService';

const DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL ?? 'http://localhost:5173';

let mainWindow: BrowserWindow | null = null;
let pendingOpenFilePath: string | null = null;

function extractFileArg(argv: string[]): string | null {
  for (const arg of argv.slice(1)) {
    if (!arg.startsWith('-') && arg !== '.' && !arg.endsWith('electron.exe')) {
      return arg;
    }
  }
  return null;
}

async function sendFileToRenderer(win: BrowserWindow, filePath: string): Promise<void> {
  try {
    const content = await readTextFile(filePath);
    if (!win.isDestroyed()) {
      win.webContents.send('app:open-file', { filePath, content });
    }
  } catch {
    // Ignore unreadable paths
  }
}

function createMainWindow(): BrowserWindow {
  const isWindows = process.platform === 'win32';

  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    show: false,
    title: 'Carbonslate Syntax',
    backgroundColor: '#1e1e1e',
    ...(isWindows
      ? {
          autoHideMenuBar: true,
          titleBarStyle: 'hidden' as const,
          titleBarOverlay: {
            color: '#252526',
            symbolColor: '#e4e4e7',
            height: 36,
          },
        }
      : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  if (isWindows) {
    win.setMenuBarVisibility(false);
  }

  win.once('ready-to-show', () => {
    if (isWindows) {
      win.maximize();
    }
    win.show();
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  win.webContents.once('did-finish-load', () => {
    if (pendingOpenFilePath) {
      const target = pendingOpenFilePath;
      pendingOpenFilePath = null;
      void sendFileToRenderer(win, target);
    }
  });

  if (!app.isPackaged) {
    void win.loadURL(DEV_SERVER_URL);
  } else {
    void win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  win.on('closed', () => {
    mainWindow = null;
  });

  mainWindow = win;
  return win;
}

function registerIpcHandlers(): void {
  ipcMain.handle('app:get-info', () => ({
    ...getAppInfo(),
    workspacePath: process.cwd(),
  }));

  ipcMain.handle('terminal:shells', () => {
    return getAvailableShells();
  });

  ipcMain.handle('terminal:create', (event, options: CreateTerminalOptions) => {
    const safeOptions: CreateTerminalOptions =
      options && typeof options === 'object' ? options : {};
    return createTerminalSession(safeOptions, event.sender);
  });

  ipcMain.on('terminal:write', (_event, payload: { id?: unknown; data?: unknown }) => {
    if (
      payload &&
      typeof payload.id === 'string' &&
      typeof payload.data === 'string'
    ) {
      writeToTerminalSession(payload.id, payload.data);
    }
  });

  ipcMain.on(
    'terminal:resize',
    (_event, payload: { id?: unknown; cols?: unknown; rows?: unknown }) => {
      if (
        payload &&
        typeof payload.id === 'string' &&
        typeof payload.cols === 'number' &&
        typeof payload.rows === 'number'
      ) {
        resizeTerminalSession(payload.id, payload.cols, payload.rows);
      }
    }
  );

  ipcMain.handle('terminal:kill', (_event, id: unknown) => {
    if (typeof id !== 'string' || !id) {
      return false;
    }
    return killTerminalSession(id);
  });

  ipcMain.handle('dialog:open-file', async () => {
    const win = BrowserWindow.getFocusedWindow();
    const options: Electron.OpenDialogOptions = { properties: ['openFile'] };
    const result = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    const filePath = result.filePaths[0];
    const content = await readTextFile(filePath);
    return { filePath, content };
  });

  ipcMain.handle('dialog:open-folder', async () => {
    const win = BrowserWindow.getFocusedWindow();
    const options: Electron.OpenDialogOptions = { properties: ['openDirectory'] };
    const result = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    return result.filePaths[0];
  });

  ipcMain.handle('fs:read-dir', async (_event, dirPath: unknown) => {
    if (typeof dirPath !== 'string' || !dirPath) {
      throw new Error('Invalid directory path.');
    }
    return readDirectory(dirPath);
  });

  ipcMain.handle('fs:read-file', async (_event, filePath: unknown) => {
    if (typeof filePath !== 'string' || !filePath) {
      throw new Error('Invalid file path.');
    }
    return readTextFile(filePath);
  });

  ipcMain.handle('fs:write-file', async (_event, filePath: unknown, content: unknown) => {
    if (typeof filePath !== 'string' || typeof content !== 'string') {
      throw new Error('Invalid file write arguments.');
    }
    await writeTextFile(filePath, content);
    return true;
  });

  ipcMain.handle('dialog:save-file', async (_event, content: unknown, defaultPath?: unknown) => {
    if (typeof content !== 'string') {
      throw new Error('Invalid file content.');
    }
    const win = BrowserWindow.getFocusedWindow();
    const options: Electron.SaveDialogOptions = {
      defaultPath: typeof defaultPath === 'string' && defaultPath ? defaultPath : undefined,
    };
    const result = win
      ? await dialog.showSaveDialog(win, options)
      : await dialog.showSaveDialog(options);
    if (result.canceled || !result.filePath) {
      return null;
    }
    await writeTextFile(result.filePath, content);
    return result.filePath;
  });

  ipcMain.handle('fs:create-file', async (_event, parentDir: unknown, fileName: unknown) => {
    if (typeof parentDir !== 'string' || typeof fileName !== 'string' || !fileName.trim()) {
      throw new Error('Invalid file name.');
    }
    return createNewFile(parentDir, fileName.trim());
  });

  ipcMain.handle('fs:create-folder', async (_event, parentDir: unknown, folderName: unknown) => {
    if (typeof parentDir !== 'string' || typeof folderName !== 'string' || !folderName.trim()) {
      throw new Error('Invalid folder name.');
    }
    return createNewFolder(parentDir, folderName.trim());
  });

  ipcMain.handle('settings:get', () => loadSettings());

  ipcMain.handle('settings:save', (_event, settings: AppSettings) => {
    return saveSettings(settings);
  });

  ipcMain.handle('settings:get-path', () => getSettingsFilePath());
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  pendingOpenFilePath = extractFileArg(process.argv);

  app.on('second-instance', (_event, argv) => {
    const filePath = extractFileArg(argv);
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.focus();
      if (filePath) {
        void sendFileToRenderer(mainWindow, filePath);
      }
    }
  });

  app.on('open-file', (event, filePath) => {
    event.preventDefault();
    if (mainWindow) {
      void sendFileToRenderer(mainWindow, filePath);
    } else {
      pendingOpenFilePath = filePath;
    }
  });

  app.whenReady().then(() => {
    registerIpcHandlers();
    createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      }
    });
  });
}

app.on('before-quit', () => {
  killAllTerminalSessions();
});

app.on('window-all-closed', () => {
  killAllTerminalSessions();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
