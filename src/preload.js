const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("syntax", {
  openFolder: () => ipcRenderer.invoke("folder:open"),

  readFolder: (path) => ipcRenderer.invoke("folder:read", path),

  readFile: (path) => ipcRenderer.invoke("file:read", path),

  saveFile: (path, content) => ipcRenderer.invoke("file:save", path, content),

  restoreFolder: () => ipcRenderer.invoke("folder:restore"),

  getSettings: () => ipcRenderer.invoke("settings:get"),

  saveSettings: (settings) => ipcRenderer.invoke("settings:save", settings),

  startTerminal: () => ipcRenderer.invoke("terminal:start"),

  writeTerminal: (data) => ipcRenderer.invoke("terminal:write", data),

  resizeTerminal: (cols, rows) =>
    ipcRenderer.invoke("terminal:resize", cols, rows),

  stopTerminal: () => ipcRenderer.invoke("terminal:stop"),

  onTerminalData: (callback) => {
    ipcRenderer.on("terminal:data", (_, data) => {
      callback(data);
    });
  },

  onTerminalExit: (callback) => {
    ipcRenderer.on("terminal:exit", () => {
      callback();
    });
  },
  onMenuCommand: (callback) => {
    ipcRenderer.on("menu:command", (_, command) => {
      callback(command);
    });
  },
  newFile: () => ipcRenderer.invoke("file:new"),

  openFile: () => ipcRenderer.invoke("file:open"),

  newFolder: (name) => ipcRenderer.invoke("folder:new", name),

  popupMenu: (label, x, y) => ipcRenderer.invoke("menu:popup", label, x, y),

  readSettingsJSON: () => ipcRenderer.invoke("settings:read-json"),

  writeSettingsJSON: (content) =>
    ipcRenderer.invoke("settings:write-json", content),
});
