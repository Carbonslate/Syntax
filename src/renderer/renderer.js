let editor;
let currentFile = null;
let savedContent = "";
let activeItem = null;
let currentWorkspace = null;

const tree = document.getElementById("file-tree");
const status = document.getElementById("status");
const tabs = new Map();

let activeTab = null;
let emptyModel = null;

const WELCOME_TAB = "syntax://welcome";

require.config({
  paths: {
    vs: "../../node_modules/monaco-editor/min/vs",
  },
});

require(["vs/editor/editor.main"], () => {
  monaco.editor.defineTheme("carbonslate-dark", {
    base: "vs-dark",
    inherit: true,

    rules: [
      // Default
      { token: "", foreground: "DCE2E8" },

      // Comments
      { token: "comment", foreground: "808890", fontStyle: "italic" },
      { token: "comment.doc", foreground: "94A3A8", fontStyle: "italic" },
      { token: "comment.block", foreground: "808890", fontStyle: "italic" },
      { token: "comment.line", foreground: "808890", fontStyle: "italic" },

      // Keywords
      { token: "keyword", foreground: "FF826E" },
      { token: "keyword.control", foreground: "FF826E" },
      { token: "keyword.operator", foreground: "F0A66E" },
      { token: "keyword.flow", foreground: "FF9878" },
      { token: "keyword.directive", foreground: "E8CD87" },

      // Strings
      { token: "string", foreground: "E8CD87" },
      { token: "string.quote", foreground: "C9AD70" },
      { token: "string.escape", foreground: "FFAA70" },
      { token: "string.escape.invalid", foreground: "FF5555" },
      { token: "string.invalid", foreground: "FF5555" },
      { token: "string.key", foreground: "8DBDFF" },
      { token: "string.value", foreground: "E8CD87" },
      { token: "string.html", foreground: "E8CD87" },

      // Numbers
      { token: "number", foreground: "9DE6B5" },
      { token: "number.float", foreground: "9DE6B5" },
      { token: "number.hex", foreground: "73D9A3" },
      { token: "number.binary", foreground: "73D9A3" },
      { token: "number.octal", foreground: "73D9A3" },

      // Constants
      { token: "constant", foreground: "FFB86C" },
      { token: "constant.language", foreground: "FFB86C" },
      { token: "constant.numeric", foreground: "9DE6B5" },
      { token: "constant.character", foreground: "E8CD87" },

      // Variables and identifiers
      { token: "identifier", foreground: "DCE2E8" },
      { token: "variable", foreground: "8DBDFF" },
      { token: "variable.predefined", foreground: "FFB86C" },
      { token: "variable.parameter", foreground: "B5D5F5" },
      { token: "variable.name", foreground: "8DBDFF" },

      // Functions and methods
      { token: "function", foreground: "B8DE91" },
      { token: "function.call", foreground: "B8DE91" },
      { token: "function.declaration", foreground: "D5E8A3" },
      { token: "method", foreground: "B8DE91" },

      // Types and classes
      { token: "type", foreground: "56C8C0" },
      { token: "type.identifier", foreground: "56C8C0" },
      { token: "type.keyword", foreground: "78DDD0" },
      { token: "class", foreground: "56C8C0" },
      { token: "interface", foreground: "78DDD0" },
      { token: "namespace", foreground: "8DBDFF" },
      { token: "enum", foreground: "F0A66E" },
      { token: "struct", foreground: "56C8C0" },

      // Operators and punctuation
      { token: "operator", foreground: "F0A66E" },
      { token: "delimiter", foreground: "A0A8B0" },
      { token: "delimiter.bracket", foreground: "E8CD87" },
      { token: "delimiter.parenthesis", foreground: "8DBDFF" },
      { token: "delimiter.square", foreground: "56C8C0" },
      { token: "delimiter.curly", foreground: "E8CD87" },
      { token: "delimiter.angle", foreground: "FF826E" },

      // HTML and XML
      { token: "tag", foreground: "FF826E" },
      { token: "tag.html", foreground: "FF826E" },
      { token: "tag.xml", foreground: "FF9878" },
      { token: "metatag", foreground: "808890" },
      { token: "metatag.content", foreground: "94A3A8" },
      { token: "attribute.name", foreground: "8DBDFF" },
      { token: "attribute.value", foreground: "E8CD87" },
      { token: "attribute.value.html", foreground: "E8CD87" },
      { token: "delimiter.html", foreground: "A0A8B0" },

      // CSS
      { token: "tag.css", foreground: "FF826E" },
      { token: "tag.id.css", foreground: "E8CD87" },
      { token: "tag.class.css", foreground: "B8DE91" },
      { token: "attribute.name.css", foreground: "56C8C0" },
      { token: "attribute.value.css", foreground: "E8CD87" },
      { token: "attribute.value.number.css", foreground: "9DE6B5" },
      { token: "attribute.value.unit.css", foreground: "FF9878" },
      { token: "attribute.value.hex.css", foreground: "8DBDFF" },
      { token: "attribute.value.keyword.css", foreground: "FFB86C" },

      // JSON
      { token: "string.key.json", foreground: "8DBDFF" },
      { token: "string.value.json", foreground: "E8CD87" },
      { token: "number.json", foreground: "9DE6B5" },
      { token: "keyword.json", foreground: "FF826E" },

      // Markdown
      { token: "keyword.md", foreground: "FF826E" },
      { token: "markup.heading", foreground: "FF9878", fontStyle: "bold" },
      { token: "markup.bold", foreground: "E8CD87", fontStyle: "bold" },
      { token: "markup.italic", foreground: "DCE2E8", fontStyle: "italic" },
      {
        token: "markup.underline",
        foreground: "8DBDFF",
        fontStyle: "underline",
      },
      { token: "markup.strikethrough", foreground: "808890" },
      { token: "markup.inline.raw", foreground: "9DE6B5" },
      { token: "markup.list", foreground: "FF826E" },
      { token: "markup.quote", foreground: "94A3A8", fontStyle: "italic" },

      // Regular expressions
      { token: "regexp", foreground: "F2A68D" },
      { token: "regexp.escape", foreground: "E8CD87" },
      { token: "regexp.invalid", foreground: "FF5555" },

      // Other
      { token: "annotation", foreground: "FFB86C" },
      { token: "decorator", foreground: "E8CD87" },
      { token: "predefined", foreground: "56C8C0" },
      { token: "key", foreground: "8DBDFF" },
      { token: "value", foreground: "E8CD87" },
      { token: "invalid", foreground: "FF5555", fontStyle: "underline" },
    ],

    colors: {
      "editor.background": "#181818",
      "editor.foreground": "#D4D4D4",
      "editorCursor.foreground": "#FFFFFF",
      "editor.lineHighlightBackground": "#222222",
      "editor.selectionBackground": "#6685B540",
      "editor.inactiveSelectionBackground": "#6685B520",
      "editorLineNumber.foreground": "#555555",
      "editorLineNumber.activeForeground": "#CCCCCC",
      "editorIndentGuide.background1": "#292929",
      "editorIndentGuide.activeBackground1": "#454545",
      "editorWidget.background": "#202020",
      "editorWidget.border": "#363636",
      "editorSuggestWidget.background": "#202020",
      "editorSuggestWidget.border": "#363636",
      "editorSuggestWidget.selectedBackground": "#394555",
    },
  });
  editor = monaco.editor.create(document.getElementById("editor"), {
    value: "",
    language: "plaintext",
    theme: "carbonslate-dark",

    // Typography
    fontSize: 14,
    fontFamily: "Cascadia Code, Consolas, monospace",
    fontWeight: "400",
    lineHeight: 34,
    letterSpacing: 0.3,
    fontLigatures: true,
    wordWrap: "off",

    // Spacing
    padding: {
      top: 16,
      bottom: 16,
    },

    lineNumbersMinChars: 4,
    lineDecorationsWidth: 12,

    // Cursor
    cursorBlinking: "smooth",
    cursorSmoothCaretAnimation: "on",
    cursorWidth: 2,

    // Appearance
    renderLineHighlight: "line",
    renderWhitespace: "none",
    renderControlCharacters: false,
    overviewRulerBorder: false,
    hideCursorInOverviewRuler: true,

    guides: {
      indentation: true,
      highlightActiveIndentation: false,
      bracketPairs: false,
    },

    // Scrollbar
    scrollbar: {
      verticalScrollbarSize: 8,
      horizontalScrollbarSize: 8,
      useShadows: false,
    },

    minimap: {
      enabled: true,
      renderCharacters: false,
      scale: 1,
    },

    automaticLayout: true,
    scrollBeyondLastLine: false,
  });

  editor.onDidChangeModelContent(() => {
    if (currentFile) {
      status.textContent =
        editor.getValue() !== savedContent ? "Unsaved changes" : "Ready";
    }
  });

  editor.addAction({
    id: "workbench.action.openSettings",
    label: "Preferences: Open Settings (UI)",
    run: () => openSettings(),
  });
  editor.addAction({
    id: "workbench.action.openSettingsJson",
    label: "Preferences: Open Settings (JSON)",
    run: () => openSettingsJSON(),
  });
  editor.addAction({
    id: "workbench.action.openFile",
    label: "File: Open File",
    run: () => openFile(),
  });
  editor.addAction({
    id: "workbench.action.openFolder",
    label: "File: Open Folder",
    run: () => openFolder(),
  });

  editor.addCommand(monaco.KeyCode.F1, () => {});

  editor.addCommand(
    monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyP,
    () => {
      editor.getAction("editor.action.quickCommand").run();
    },
  );

  window.syntax.onMenuCommand(async (command) => {
    switch (command) {
      case "new-file":
        await createNewFile();
        break;

      case "new-folder":
        await createNewFolder();
        break;

      case "open-file":
        await openFileDialog();
        break;
      case "open-folder":
        await openFolder();
        break;

      case "save-file":
        await saveFile();
        break;

      case "find":
        editor.focus();
        await editor.getAction("actions.find").run();
        break;

      case "replace":
        editor.focus();
        await editor.getAction("editor.action.startFindReplaceAction").run();
        break;

      case "select-all":
        editor.focus();
        editor.setSelection(editor.getModel().getFullModelRange());
        break;

      case "expand-selection":
        editor.focus();
        await editor.getAction("editor.action.smartSelect.expand").run();
        break;

      case "settings":
        openSettings();
        break;

      case "toggle-terminal":
        await toggleTerminal();
        break;

      case "toggle-explorer": {
        const sidebar = document.getElementById("sidebar");

        sidebar.style.display = sidebar.style.display === "none" ? "" : "none";

        editor.layout();
        break;
      }

      case "about":
        alert(
          "Carbonslate Syntax\n" +
            "Version 1.0.0\n" +
            "Developed by Carbonslate",
        );
        break;

      default:
        status.textContent = "Not implemented: " + command;
    }
  });

  restoreFolder();
  loadSettings();
});

let editorSettings = {
  theme: "carbonslate-dark",
  fontSize: 14,
  tabSize: 4,
  wordWrap: false,
  minimap: true,
  accentColor: "#6685b5",
};

function applySettings() {
  monaco.editor.setTheme(editorSettings.theme);
  document.documentElement.dataset.theme = editorSettings.theme;

  editor.updateOptions({
    fontSize: editorSettings.fontSize,
    wordWrap: editorSettings.wordWrap ? "on" : "off",
    minimap: {
      enabled: editorSettings.minimap,
    },
  });

  editor.getModel().updateOptions({
    tabSize: editorSettings.tabSize,
  });
  const accent = editorSettings.accentColor || "#6685b5";

  document.documentElement.style.setProperty("--accent-color", accent);

  document.getElementById("accent-color").value = accent;
}

async function loadSettings() {
  try {
    const settings = await window.syntax.getSettings();

    editorSettings = {
      ...editorSettings,
      ...settings,
    };

    applySettings();
  } catch (error) {
    status.textContent = error.message;
  }
}

function openSettings() {
  document.getElementById("setting-theme").value = editorSettings.theme;

  document.getElementById("setting-font").value = editorSettings.fontSize;

  document.getElementById("setting-tab").value = editorSettings.tabSize;

  document.getElementById("setting-wrap").checked = editorSettings.wordWrap;

  document.getElementById("setting-minimap").checked = editorSettings.minimap;

  document.getElementById("settings-dialog").showModal();
}

async function saveSettings() {
  const fontSize = Number(document.getElementById("setting-font").value);

  if (!Number.isFinite(fontSize) || fontSize < 8 || fontSize > 40) {
    return;
  }

  const settings = {
    theme: document.getElementById("setting-theme").value,

    fontSize,

    tabSize: Number(document.getElementById("setting-tab").value),

    wordWrap: document.getElementById("setting-wrap").checked,

    minimap: document.getElementById("setting-minimap").checked,

    accentColor: document.getElementById("accent-color").value,
  };

  try {
    await window.syntax.saveSettings(settings);

    editorSettings = settings;
    applySettings();

    document.getElementById("settings-dialog").close();

    status.textContent = "Settings saved";
  } catch (error) {
    status.textContent = error.message;
  }
}
editorSettings.accentColor = document.getElementById("accent-color").value;
document.getElementById("settings-save").onclick = saveSettings;

document.getElementById("settings-close").onclick = () => {
  document.getElementById("settings-dialog").close();
};

let terminal = null;
let fitAddon = null;
let terminalRunning = false;
let terminalStarting = false;

function initializeTerminal() {
  terminal = new Terminal({
    cursorBlink: true,
    fontSize: 13,
    fontFamily: "Consolas, monospace",
    scrollback: 5000,
    theme: {
      background: "#181818",
      foreground: "#dddddd",
      cursor: "#ffffff",
    },
  });

  fitAddon = new FitAddon.FitAddon();

  terminal.loadAddon(fitAddon);

  terminal.open(document.getElementById("terminal"));

  terminal.onData((data) => {
    if (terminalRunning) {
      window.syntax.writeTerminal(data).catch(console.error);
    }
  });

  terminal.onResize(({ cols, rows }) => {
    if (terminalRunning) {
      window.syntax.resizeTerminal(cols, rows).catch(console.error);
    }
  });

  window.syntax.onTerminalData((data) => {
    terminal.write(data);
  });

  window.syntax.onTerminalExit(() => {
    terminalRunning = false;
    terminal.writeln("\r\nTerminal session ended.");
  });

  new ResizeObserver(() => {
    if (!document.getElementById("terminal-panel").hidden) {
      fitAddon.fit();
    }
  }).observe(document.getElementById("terminal"));
}

async function toggleTerminal() {
  const panel = document.getElementById("terminal-panel");

  panel.hidden = !panel.hidden;

  if (panel.hidden) return;

  try {
    if (!terminal) {
      initializeTerminal();
    }

    fitAddon.fit();

    if (!terminalRunning && !terminalStarting) {
      terminalStarting = true;

      try {
        await window.syntax.startTerminal();
        terminalRunning = true;
      } finally {
        terminalStarting = false;
      }
    }

    if (terminalRunning) {
      await window.syntax.resizeTerminal(terminal.cols, terminal.rows);
    }

    terminal.focus();
  } catch (error) {
    status.textContent = error.message;
  }
}

document.getElementById("terminal-clear").onclick = () => {
  terminal?.clear();
};

document.getElementById("terminal-close").onclick = () => {
  document.getElementById("terminal-panel").hidden = true;
};

async function restoreFolder() {
  try {
    const folder = await window.syntax.restoreFolder();

    if (!folder) return;

    currentWorkspace = folder.path;
    updateWelcomeWorkspace();

    document.getElementById("workspace-name").textContent = folder.name;

    tree.replaceChildren();

    await renderTree(currentWorkspace, tree, 0);

    status.textContent = "Workspace restored";
  } catch (error) {
    status.textContent = "Restore failed: " + error.message;
    console.error(error);
  }
}
function canLeaveFile() {
  return (
    !currentFile ||
    editor.getValue() === savedContent ||
    confirm("Discard unsaved changes?")
  );
}
async function openFolder() {
  if (
    hasUnsavedTabs() &&
    !confirm("Discard unsaved changes and open another workspace?")
  ) {
    return;
  }

  try {
    const folder = await window.syntax.openFolder();

    if (!folder) return;

    currentWorkspace = folder.path;

    resetFileTabs();

    activeItem = null;

    document.getElementById("workspace-name").textContent = folder.name;

    tree.replaceChildren();

    await renderTree(currentWorkspace, tree, 0);

    updateWelcomeWorkspace();

    status.textContent = "Workspace opened";
  } catch (error) {
    status.textContent = error.message;
    console.error(error);
  }
}
async function renderTree(folderPath, container, depth) {
  const entries = await window.syntax.readFolder(folderPath);

  for (const entry of entries) {
    const item = document.createElement("div");

    item.className = "tree-item";
    item.style.paddingLeft = `${12 + depth * 16}px`;

    const icon = document.createElement("span");
    icon.className = "tree-icon";

    icon.textContent = entry.isDirectory ? "" : "";

    const name = document.createElement("span");
    name.textContent = entry.name;

    item.append(icon, name);
    container.appendChild(item);

    if (entry.isDirectory) {
      const children = document.createElement("div");

      children.hidden = true;
      container.appendChild(children);

      let loaded = false;

      item.onclick = async () => {
        try {
          if (!loaded) {
            await renderTree(entry.path, children, depth + 1);

            loaded = true;
          }

          children.hidden = !children.hidden;

          icon.textContent = children.hidden ? "" : "";
        } catch (error) {
          status.textContent = error.message;
        }
      };
    } else {
      item.dataset.filePath = entry.path;

      if (currentFile === entry.path) {
        item.classList.add("active");
        activeItem = item;
      }

      item.onclick = () => openFile(entry, item);
    }
  }
}
async function openFile(entry, item = null) {
  if (!entry?.path) return false;

  try {
    if (tabs.has(entry.path)) {
      activateTab(entry.path);
      return true;
    }

    const content = await window.syntax.readFile(entry.path);

    // Avoid duplicate models if the file was opened
    // while the read operation was pending.
    if (tabs.has(entry.path)) {
      activateTab(entry.path);
      return true;
    }

    const language = detectLanguage(entry.name);

    const model = monaco.editor.createModel(content, language);

    model.updateOptions({
      tabSize: editorSettings.tabSize,
    });

    const tab = {
      id: entry.path,
      path: entry.path,
      name: entry.name,
      type: "file",
      model,
      savedContent: content,
      viewState: null,
    };

    tab.changeListener = model.onDidChangeContent(() => {
      renderTabs();

      if (activeTab === tab.id) {
        status.textContent =
          model.getValue() !== tab.savedContent ? "Unsaved changes" : "Ready";
      }
    });

    tabs.set(entry.path, tab);

    activateTab(entry.path);

    return true;
  } catch (error) {
    status.textContent = error.message;
    console.error(error);

    return false;
  }
}
async function saveFile() {
  const tab = tabs.get(activeTab);

  if (!tab?.model) return;

  try {
    const content = tab.model.getValue();

    await window.syntax.saveFile(tab.path, content);

    tab.savedContent = content;

    if (activeTab === tab.id) {
      savedContent = content;

      status.textContent =
        tab.model.getValue() === content ? "File saved" : "Unsaved changes";
    }

    renderTabs();
  } catch (error) {
    status.textContent = error.message;
    console.error(error);
  }
}

function detectLanguage(filename) {
  const extension = filename.split(".").pop().toLowerCase();

  const languages = {
    js: "javascript",
    jsx: "javascript",
    ts: "typescript",
    tsx: "typescript",
    html: "html",
    css: "css",
    json: "json",
    py: "python",
    cs: "csharp",
    cpp: "cpp",
    c: "c",
    h: "cpp",
    java: "java",
    xml: "xml",
    md: "markdown",
    yaml: "yaml",
    yml: "yaml",
    sql: "sql",
    ps1: "powershell",
    sh: "shell",
    php: "php",
    rs: "rust",
    go: "go",
  };

  return languages[extension] || "plaintext";
}
async function refreshExplorer() {
  if (!currentWorkspace) return;

  activeItem = null;
  tree.replaceChildren();

  await renderTree(currentWorkspace, tree, 0);
}

async function createNewFile() {
  try {
    const entry = await window.syntax.newFile();

    if (!entry) return;

    await refreshExplorer();

    if (await openFile(entry, null, true)) {
      status.textContent = "File created";
    }
  } catch (error) {
    status.textContent = error.message;
    console.error(error);
  }
}

async function openFileDialog() {
  try {
    const entry = await window.syntax.openFile();

    if (!entry) return;

    await openFile(entry, null, true);
  } catch (error) {
    status.textContent = error.message;
    console.error(error);
  }
}

async function createNewFolder() {
  if (!currentWorkspace) {
    alert("Please open a workspace first.");
    return;
  }

  const name = await promptFolderName();

  if (!name) return;

  try {
    await window.syntax.newFolder(name);

    await refreshExplorer();

    status.textContent = "Folder created";
  } catch (error) {
    status.textContent = error.message;
    console.error(error);
  }
}
function promptFolderName() {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");

    dialog.id = "new-folder-dialog";

    dialog.innerHTML = `
      <style>
        #new-folder-dialog {
          width: 380px;
          max-width: calc(100vw - 48px);
          box-sizing: border-box;
          background: #202020;
          color: #dddddd;
          border: 1px solid #454545;
          border-radius: 8px;
          padding: 24px;
          margin: auto;
          font-family: "Segoe UI", sans-serif;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
        }

        #new-folder-dialog::backdrop {
          background: rgba(0, 0, 0, 0.45);
        }

        #new-folder-dialog h3 {
          margin: 0 0 20px;
          font-size: 17px;
          font-weight: 500;
        }

        #new-folder-dialog input {
          width: 100%;
          box-sizing: border-box;
          background: #292929;
          color: #dddddd;
          border: 1px solid #454545;
          border-radius: 4px;
          padding: 10px 12px;
          font-size: 14px;
          outline: none;
        }

        #new-folder-dialog input:focus {
          border-color: #6685b5;
        }

        #new-folder-dialog input::placeholder {
          color: #888888;
        }

        #new-folder-dialog .dialog-actions {
          display: flex;
          justify-content: flex-end;
          gap: 8px;
          margin-top: 20px;
        }

        #new-folder-dialog button {
          background: #303030;
          color: #dddddd;
          border: 1px solid #454545;
          border-radius: 4px;
          padding: 8px 18px;
          font-size: 13px;
          cursor: pointer;
        }

        #new-folder-dialog button:hover {
          background: #3b3b3b;
        }

        #new-folder-dialog button[value="create"] {
          background: #36577d;
          border-color: #456b96;
          color: #ffffff;
        }

        #new-folder-dialog button[value="create"]:hover {
          background: #426891;
        }
      </style>

      <h3>New Folder</h3>

      <input
        type="text"
        placeholder="Folder name"
        required
        autofocus
      />

      <div class="dialog-actions">
        <button value="cancel">Cancel</button>
        <button value="create">Create</button>
      </div>
    `;

    document.body.appendChild(dialog);

    const input = dialog.querySelector("input");

    function createFolder() {
      input.value = input.value.trim();

      if (!input.reportValidity()) return;

      dialog.close("create");
    }

    dialog.querySelector('button[value="cancel"]').onclick = () => {
      dialog.close("cancel");
    };

    dialog.querySelector('button[value="create"]').onclick = createFolder;

    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        createFolder();
      }
    });

    dialog.addEventListener(
      "close",
      () => {
        const name =
          dialog.returnValue === "create" ? input.value.trim() : null;

        dialog.remove();
        resolve(name);
      },
      { once: true },
    );

    dialog.showModal();
    input.focus();
  });
}
function initializeTabs() {
  emptyModel = editor.getModel();

  document.getElementById("welcome-new-file").onclick = createNewFile;

  document.getElementById("welcome-open-file").onclick = openFileDialog;

  document.getElementById("welcome-open-folder").onclick = openFolder;

  document.getElementById("welcome-settings").onclick = openSettings;

  document.getElementById("welcome-explorer").onclick = () => {
    document.getElementById("sidebar").style.display = "";
    editor.layout();
  };

  showWelcome();
}

function showWelcome() {
  if (!tabs.has(WELCOME_TAB)) {
    tabs.set(WELCOME_TAB, {
      id: WELCOME_TAB,
      name: "Welcome",
      type: "welcome",
    });
  }

  activateTab(WELCOME_TAB);
}

function renderTabs() {
  const container = document.getElementById("editor-tabs");

  container.replaceChildren();

  for (const [id, tab] of tabs) {
    const element = document.createElement("div");

    element.className = "editor-tab";
    element.title = tab.path || tab.name;
    element.setAttribute("role", "tab");
    element.setAttribute("aria-selected", String(activeTab === id));

    if (activeTab === id) {
      element.classList.add("active");
    }

    const dirty = tab.model && tab.model.getValue() !== tab.savedContent;

    if (dirty) {
      element.classList.add("dirty");
    }

    const name = document.createElement("span");

    name.className = "editor-tab-name";
    name.textContent = tab.name;

    const close = document.createElement("button");

    close.className = "editor-tab-close";
    close.textContent = dirty ? "\u25CF" : "\u00D7";
    close.title = "Close tab";

    close.onclick = (event) => {
      event.stopPropagation();
      closeTab(id);
    };

    element.onclick = () => activateTab(id);

    element.append(name, close);
    container.appendChild(element);
  }
}

function activateTab(id) {
  const tab = tabs.get(id);

  if (!tab) return;

  const previous = tabs.get(activeTab);

  if (previous?.model) {
    previous.viewState = editor.saveViewState();
  }

  activeTab = id;

  const welcome = document.getElementById("welcome-page");
  const editorElement = document.getElementById("editor");

  if (activeItem) {
    activeItem.classList.remove("active");
  }

  activeItem = null;

  if (tab.type === "welcome") {
    currentFile = null;
    savedContent = "";

    editor.setModel(emptyModel);

    welcome.hidden = false;
    editorElement.hidden = true;

    document.getElementById("language").textContent = "Plain Text";

    updateWelcomeWorkspace();

    status.textContent = "Ready";
  } else {
    welcome.hidden = true;
    editorElement.hidden = false;

    currentFile = tab.path;
    savedContent = tab.savedContent;

    editor.setModel(tab.model);

    if (tab.viewState) {
      editor.restoreViewState(tab.viewState);
    }

    activeItem =
      Array.from(tree.querySelectorAll("[data-file-path]")).find(
        (item) => item.dataset.filePath === tab.path,
      ) || null;

    activeItem?.classList.add("active");

    document.getElementById("language").textContent = tab.model.getLanguageId();

    status.textContent =
      tab.model.getValue() !== tab.savedContent ? "Unsaved changes" : tab.path;

    editor.layout();
    editor.focus();
  }

  renderTabs();
}

function closeTab(id) {
  const tab = tabs.get(id);

  if (!tab) return;

  if (
    tab.model &&
    tab.model.getValue() !== tab.savedContent &&
    !confirm(`Discard unsaved changes to ${tab.name}?`)
  ) {
    return;
  }

  const ids = Array.from(tabs.keys());
  const index = ids.indexOf(id);
  const wasActive = activeTab === id;

  if (wasActive) {
    editor.setModel(emptyModel);
    activeTab = null;
  }

  tabs.delete(id);

  tab.changeListener?.dispose();
  tab.model?.dispose();

  if (wasActive) {
    const nextId = ids[index + 1] || ids[index - 1];

    if (nextId && tabs.has(nextId)) {
      activateTab(nextId);
    } else {
      showWelcome();
    }
  }

  renderTabs();
}

function updateWelcomeWorkspace() {
  document.getElementById("welcome-workspace").textContent =
    currentWorkspace || "No folder opened";
}

function hasUnsavedTabs() {
  return Array.from(tabs.values()).some(
    (tab) => tab.model && tab.model.getValue() !== tab.savedContent,
  );
}

function resetFileTabs() {
  editor.setModel(emptyModel);

  for (const [id, tab] of tabs) {
    if (tab.type === "welcome") continue;

    tab.changeListener?.dispose();
    tab.model?.dispose();

    tabs.delete(id);
  }

  activeTab = null;

  showWelcome();
}
document.querySelectorAll("#native-menubar [data-menu]").forEach((button) => {
  button.addEventListener("click", async () => {
    const rect = button.getBoundingClientRect();

    try {
      await window.syntax.popupMenu(
        button.dataset.menu,
        rect.left,
        rect.bottom,
      );
    } catch (error) {
      console.error(error);
    }
  });
});
const accentPicker = document.getElementById("accent-color");

accentPicker.addEventListener("input", () => {
  document.documentElement.style.setProperty(
    "--accent-color",
    accentPicker.value,
  );
});
async function openSettingsJSON() {
  const id = "syntax://settings.json";

  if (tabs.has(id)) {
    activateTab(id);
    return;
  }

  const content = await window.syntax.readSettingsJSON();
  const model = monaco.editor.createModel(content, "json");

  const tab = {
    id,
    path: id,
    name: "settings.json",
    type: "settings",
    model,
    savedContent: content,
    viewState: null,
  };

  tab.changeListener = model.onDidChangeContent(() => {
    renderTabs();
  });

  tabs.set(id, tab);
  activateTab(id);
}
