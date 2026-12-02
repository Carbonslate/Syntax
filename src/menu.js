const { Menu, BrowserWindow } = require("electron");

function sendCommand(command) {
  const win = BrowserWindow.getFocusedWindow();

  if (win) {
    win.webContents.send("menu:command", command);
  }
}

function createMenu() {
  const template = [
    {
      label: "File",
      submenu: [
        {
          label: "New File",
          accelerator: "Ctrl+N",
          click: () => sendCommand("new-file"),
        },
        {
          label: "New Folder",
          accelerator: "Ctrl+Shift+N",
          click: () => sendCommand("new-folder"),
        },
        {
          label: "Open File...",
          accelerator: "Ctrl+O",
          click: () => sendCommand("open-file"),
        },
        {
          label: "Open Folder...",
          accelerator: "Ctrl+Shift+O",
          click: () => sendCommand("open-folder"),
        },
        { type: "separator" },
        {
          label: "Save",
          accelerator: "Ctrl+S",
          click: () => sendCommand("save-file"),
        },
        { type: "separator" },
        {
          label: "Exit",
          role: "quit",
        },
      ],
    },
    {
      label: "Edit",
      submenu: [
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "selectAll" },
        { type: "separator" },
        {
          label: "Find",
          accelerator: "Ctrl+F",
          click: () => sendCommand("find"),
        },
        {
          label: "Replace",
          accelerator: "Ctrl+H",
          click: () => sendCommand("replace"),
        },
      ],
    },
    {
      label: "View",
      submenu: [
        {
          label: "File Explorer",
          accelerator: "Ctrl+B",
          click: () => sendCommand("toggle-explorer"),
        },
        {
          label: "Terminal",
          accelerator: "Ctrl+`",
          click: () => sendCommand("toggle-terminal"),
        },
        { type: "separator" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        { role: "resetZoom" },
        { type: "separator" },
        { role: "togglefullscreen" },
      ],
    },
    {
      label: "Selection",
      submenu: [
        {
          label: "Select All",
          accelerator: "Ctrl+A",
          click: () => sendCommand("select-all"),
        },
        {
          label: "Expand Selection",
          accelerator: "Shift+Alt+Right",
          click: () => sendCommand("expand-selection"),
        },
      ],
    },
    {
      label: "Tools",
      submenu: [
        {
          label: "Settings",
          accelerator: "Ctrl+,",
          click: () => sendCommand("settings"),
        },
        { type: "separator" },
        { role: "toggleDevTools" },
      ],
    },
    {
      label: "Help",
      submenu: [
        {
          label: "About Carbonslate Syntax",
          click: () => sendCommand("about"),
        },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

module.exports = { createMenu };
