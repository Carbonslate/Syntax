const { app, BrowserWindow, ipcMain, dialog, Menu } = require("electron");
const path = require("path");
const fs = require("fs/promises");
const { createMenu } = require("./menu");
const { create } = require("domain");
const pty = require("node-pty");
const os = require("os");

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 500,
    title: "Carbonslate Syntax",
    icon: path.join(__dirname, "../assets/icon.ico"),
    titleBarStyle: "hidden",

    titleBarOverlay: {
      color: "#202020",
      symbolColor: "#dddddd",
      height: 36,
    },

    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.setMenuBarVisibility(false);
  win.maximize();
  win.loadFile(path.join(__dirname, "renderer", "index.html"));
}

let workspace = null;

function getSettingsPath() {
  return path.join(app.getPath("userData"), "settings.json");
}

async function readSettings() {
  try {
    const content = await fs.readFile(getSettingsPath(), "utf8");

    return JSON.parse(content);
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
}

let settingsQueue = Promise.resolve();

function updateSettings(changes) {
  const task = settingsQueue.then(async () => {
    const settings = await readSettings();

    await fs.mkdir(app.getPath("userData"), {
      recursive: true,
    });

    await fs.writeFile(
      getSettingsPath(),
      JSON.stringify({ ...settings, ...changes }, null, 2),
      "utf8",
    );
  });

  settingsQueue = task.catch(() => {});
  return task;
}

async function saveWorkspace(folderPath) {
  await updateSettings({
    lastWorkspace: folderPath,
  });
}
ipcMain.handle("settings:read-json", async () => {
  const settings = await readSettings();
  return JSON.stringify(settings, null, 2);
});

ipcMain.handle("settings:write-json", async (_, content) => {
  const settings = JSON.parse(content);

  if (!settings.editor || typeof settings.editor !== "object") {
    throw new Error("Invalid editor settings");
  }

  await updateSettings({ editor: settings.editor });
  return true;
});
ipcMain.handle("menu:popup", (event, label, x, y) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const menu = Menu.getApplicationMenu();

  if (!win || !menu) return;

  const item = menu.items.find(
    (item) => item.label.replace(/&/g, "") === label,
  );

  if (!item?.submenu) return;

  item.submenu.popup({
    window: win,
    x: Math.round(x),
    y: Math.round(y),
  });
});

const terminals = new Map();

ipcMain.handle("terminal:start", (event) => {
  const sender = event.sender;

  if (terminals.has(sender.id)) return;

  const terminal = pty.spawn(
    process.platform === "win32" ? "powershell.exe" : "bash",
    [],
    {
      name: "xterm-256color",
      cols: 80,
      rows: 24,
      cwd: workspace || os.homedir(),
      env: process.env,
    },
  );

  terminals.set(sender.id, terminal);

  terminal.onData((data) => {
    if (!sender.isDestroyed()) {
      sender.send("terminal:data", data);
    }
  });

  terminal.onExit(() => {
    terminals.delete(sender.id);

    if (!sender.isDestroyed()) {
      sender.send("terminal:exit");
    }
  });

  sender.once("destroyed", () => {
    if (terminals.get(sender.id) === terminal) {
      terminals.delete(sender.id);
      terminal.kill();
    }
  });
});

ipcMain.handle("terminal:write", (event, data) => {
  if (typeof data !== "string") return;

  terminals.get(event.sender.id)?.write(data);
});

ipcMain.handle("terminal:resize", (event, cols, rows) => {
  if (
    Number.isInteger(cols) &&
    Number.isInteger(rows) &&
    cols > 0 &&
    rows > 0
  ) {
    terminals.get(event.sender.id)?.resize(cols, rows);
  }
});

ipcMain.handle("terminal:stop", (event) => {
  terminals.get(event.sender.id)?.kill();
});

ipcMain.handle("settings:get", async () => {
  const settings = await readSettings();
  return settings.editor || {};
});

ipcMain.handle("settings:save", async (_, settings) => {
  await updateSettings({
    editor: settings,
  });

  return true;
});

async function restoreWorkspace() {
  await settingsQueue;

  const settings = await readSettings();

  console.log("Settings path:", getSettingsPath());
  console.log("Saved workspace:", settings.lastWorkspace);

  if (!settings.lastWorkspace) {
    throw new Error("No saved workspace found in settings.json");
  }

  const folderPath = await fs.realpath(settings.lastWorkspace);
  const stats = await fs.stat(folderPath);

  if (!stats.isDirectory()) {
    throw new Error("Saved workspace is not a directory");
  }

  workspace = folderPath;

  return {
    name: path.basename(workspace),
    path: workspace,
  };
}

ipcMain.handle("folder:restore", restoreWorkspace);

function validatePath(filePath) {
  if (!workspace) {
    throw new Error("No workspace opened");
  }

  const relative = path.relative(workspace, path.resolve(filePath));

  if (
    relative === ".." ||
    relative.startsWith(".." + path.sep) ||
    path.isAbsolute(relative)
  ) {
    throw new Error("Path outside workspace");
  }

  return path.resolve(filePath);
}

ipcMain.handle("folder:open", async (event) => {
  const result = await dialog.showOpenDialog(
    BrowserWindow.fromWebContents(event.sender),
    {
      properties: ["openDirectory"],
    },
  );

  if (result.canceled) return null;

  workspace = await fs.realpath(result.filePaths[0]);
  await saveWorkspace(workspace);

  return {
    name: path.basename(workspace),
    path: workspace,
  };
});

async function safePath(filePath) {
  const resolved = await fs.realpath(validatePath(filePath));

  return validatePath(resolved);
}

ipcMain.handle("folder:read", async (_, folderPath) => {
  const directory = await safePath(folderPath);

  const entries = await fs.readdir(directory, {
    withFileTypes: true,
  });

  return entries
    .filter((entry) => !entry.isSymbolicLink())
    .map((entry) => ({
      name: entry.name,
      path: path.join(directory, entry.name),
      isDirectory: entry.isDirectory(),
    }))
    .sort((a, b) => {
      if (a.isDirectory !== b.isDirectory) {
        return a.isDirectory ? -1 : 1;
      }

      return a.name.localeCompare(b.name);
    });
});

ipcMain.handle("file:read", async (_, filePath) => {
  return fs.readFile(await safeFilePath(filePath), "utf8");
});

ipcMain.handle("file:save", async (_, filePath, content) => {
  await fs.writeFile(await safeFilePath(filePath), content, "utf8");

  return true;
});

const approvedFiles = new Set();

async function safeFilePath(filePath) {
  const resolved = await fs.realpath(filePath);

  if (approvedFiles.has(resolved)) {
    return resolved;
  }

  return safePath(resolved);
}

ipcMain.handle("file:new", async (event) => {
  const result = await dialog.showSaveDialog(
    BrowserWindow.fromWebContents(event.sender),
    {
      title: "New File",
      defaultPath: path.join(workspace || os.homedir(), "untitled.txt"),
    },
  );

  if (result.canceled || !result.filePath) return null;

  await fs.writeFile(result.filePath, "", {
    encoding: "utf8",
    flag: "wx",
  });

  const filePath = await fs.realpath(result.filePath);

  approvedFiles.add(filePath);

  return {
    name: path.basename(filePath),
    path: filePath,
  };
});

ipcMain.handle("file:open", async (event) => {
  const result = await dialog.showOpenDialog(
    BrowserWindow.fromWebContents(event.sender),
    {
      title: "Open File",
      defaultPath: workspace || os.homedir(),
      properties: ["openFile"],
    },
  );

  if (result.canceled) return null;

  const filePath = await fs.realpath(result.filePaths[0]);

  approvedFiles.add(filePath);

  return {
    name: path.basename(filePath),
    path: filePath,
  };
});

ipcMain.handle("folder:new", async (_, folderName) => {
  if (!workspace) {
    throw new Error("Open a workspace first.");
  }

  if (
    typeof folderName !== "string" ||
    !folderName.trim() ||
    folderName === "." ||
    folderName === ".." ||
    /[<>:"/\\|?*\x00-\x1F]/.test(folderName) ||
    /[. ]$/.test(folderName)
  ) {
    throw new Error("Invalid folder name.");
  }

  const folderPath = validatePath(path.join(workspace, folderName));

  await fs.mkdir(folderPath);

  return {
    name: folderName,
    path: folderPath,
  };
});

app.whenReady().then(() => {
  createMenu();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
