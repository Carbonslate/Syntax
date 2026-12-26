import { useCallback, useEffect, useState } from 'react';
import { PanelLeft, Settings as SettingsIcon, Terminal as TerminalIcon } from 'lucide-react';
import { EditorTabs, type EditorTab } from './components/EditorTabs';
import { ExplorerSidebar } from './components/ExplorerSidebar';
import { MenuBar } from './components/MenuBar';
import { MonacoEditor } from './components/MonacoEditor';
import { SettingsModal } from './components/SettingsModal';
import { TerminalPanel } from './components/TerminalPanel';
import { WelcomeScreen } from './components/WelcomeScreen';
import type { AppSettings } from './types/electron';

const FALLBACK_SETTINGS: AppSettings = {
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

function detectLanguage(filePath: string | null): string {
  if (!filePath) {
    return 'plaintext';
  }
  const ext = filePath.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'ts':
    case 'tsx':
      return 'typescript';
    case 'js':
    case 'jsx':
    case 'mjs':
    case 'cjs':
      return 'javascript';
    case 'json':
      return 'json';
    case 'css':
      return 'css';
    case 'scss':
      return 'scss';
    case 'html':
      return 'html';
    case 'md':
      return 'markdown';
    case 'yml':
    case 'yaml':
      return 'yaml';
    case 'py':
      return 'python';
    default:
      return 'plaintext';
  }
}

function matchesShortcut(event: KeyboardEvent, shortcut: string): boolean {
  if (!shortcut) {
    return false;
  }
  const parts = shortcut
    .toLowerCase()
    .split('+')
    .map((p) => p.trim());
  const needsCtrlOrCmd = parts.includes('ctrl') || parts.includes('cmd') || parts.includes('meta');
  const needsShift = parts.includes('shift');
  const needsAlt = parts.includes('alt');
  const keyPart = parts.find((p) => !['ctrl', 'cmd', 'meta', 'shift', 'alt'].includes(p));

  if ((event.ctrlKey || event.metaKey) !== needsCtrlOrCmd) {
    return false;
  }
  if (event.shiftKey !== needsShift) {
    return false;
  }
  if (event.altKey !== needsAlt) {
    return false;
  }
  if (!keyPart) {
    return false;
  }

  if (keyPart === '`') {
    return event.code === 'Backquote' || event.key === '`';
  }
  return event.key.toLowerCase() === keyPart;
}

export function App() {
  const [workspacePath, setWorkspacePath] = useState<string>('');
  const [tabs, setTabs] = useState<EditorTab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [settings, setSettings] = useState<AppSettings>(FALLBACK_SETTINGS);
  const [settingsPath, setSettingsPath] = useState<string>('');
  const [isExplorerOpen, setIsExplorerOpen] = useState<boolean>(true);
  const [isTerminalOpen, setIsTerminalOpen] = useState<boolean>(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? null;

  useEffect(() => {
    document.documentElement.style.setProperty('--accent-color', settings.workbench.accentColor);
  }, [settings.workbench.accentColor]);

  useEffect(() => {
    let active = true;

    window.syntaxAPI?.settings.get().then((loaded) => {
      if (active) {
        setSettings(loaded);
        setIsExplorerOpen(loaded.workbench.showExplorer);
        setIsTerminalOpen(loaded.workbench.showTerminal);
      }
    });

    window.syntaxAPI?.settings.getPath().then((p) => {
      if (active) {
        setSettingsPath(p);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const openFileInTab = useCallback(
    (filePath: string, content: string) => {
      const existing = tabs.find((t) => t.filePath === filePath);
      if (existing) {
        setActiveTabId(existing.id);
        return;
      }
      const id = crypto.randomUUID();
      const title = filePath.split(/[/\\]/).pop() ?? filePath;
      const newTab: EditorTab = { id, filePath, title, content, isDirty: false };
      setTabs((prev) => [...prev, newTab]);
      setActiveTabId(id);
    },
    [tabs]
  );

  const handleNewUntitledFile = useCallback(() => {
    const id = crypto.randomUUID();
    const newTab: EditorTab = {
      id,
      filePath: null,
      title: 'Untitled',
      content: '',
      isDirty: false,
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(id);
  }, []);

  const handleCloseTab = useCallback(
    (tabId: string) => {
      setTabs((prev) => {
        const idx = prev.findIndex((t) => t.id === tabId);
        const next = prev.filter((t) => t.id !== tabId);
        if (activeTabId === tabId) {
          const nextTab = next[idx] ?? next[idx - 1] ?? null;
          setActiveTabId(nextTab ? nextTab.id : null);
        }
        return next;
      });
    },
    [activeTabId]
  );

  const handleOpenFileDialog = useCallback(async () => {
    const result = await window.syntaxAPI?.fs.openFileDialog();
    if (result) {
      openFileInTab(result.filePath, result.content);
    }
  }, [openFileInTab]);

  const handleOpenFolderDialog = useCallback(async () => {
    const folderPath = await window.syntaxAPI?.fs.openFolderDialog();
    if (folderPath) {
      setWorkspacePath(folderPath);
    }
  }, []);

  const handleSaveActiveTab = useCallback(
    async (contentOverride?: string) => {
      if (!activeTab || !window.syntaxAPI?.fs) {
        return;
      }
      const contentToSave = contentOverride ?? activeTab.content;
      if (activeTab.filePath) {
        await window.syntaxAPI.fs.writeFile(activeTab.filePath, contentToSave);
        setTabs((prev) =>
          prev.map((t) =>
            t.id === activeTab.id ? { ...t, content: contentToSave, isDirty: false } : t
          )
        );
        if (settingsPath && activeTab.filePath === settingsPath) {
          const reloaded = await window.syntaxAPI.settings.get();
          setSettings(reloaded);
        }
      } else {
        const savedPath = await window.syntaxAPI.fs.saveFileDialog(
          contentToSave,
          workspacePath || undefined
        );
        if (savedPath) {
          const title = savedPath.split(/[/\\]/).pop() ?? savedPath;
          setTabs((prev) =>
            prev.map((t) =>
              t.id === activeTab.id
                ? { ...t, filePath: savedPath, title, content: contentToSave, isDirty: false }
                : t
            )
          );
        }
      }
    },
    [activeTab, settingsPath, workspacePath]
  );

  useEffect(() => {
    document.documentElement.style.setProperty('--accent-color', settings.workbench.accentColor);
  }, [settings.workbench.accentColor]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (matchesShortcut(event, settings.keybindings.toggleTerminal)) {
        event.preventDefault();
        setIsTerminalOpen((prev) => !prev);
      } else if (matchesShortcut(event, settings.keybindings.toggleExplorer)) {
        event.preventDefault();
        setIsExplorerOpen((prev) => !prev);
      } else if (matchesShortcut(event, settings.keybindings.openSettings)) {
        event.preventDefault();
        setIsSettingsOpen((prev) => !prev);
      } else if (matchesShortcut(event, settings.keybindings.commandPalette)) {
        event.preventDefault();
        window.dispatchEvent(new CustomEvent('syntax:command-palette'));
      } else if (matchesShortcut(event, settings.keybindings.openFolder)) {
        event.preventDefault();
        void handleOpenFolderDialog();
      } else if (matchesShortcut(event, settings.keybindings.openFile)) {
        event.preventDefault();
        void handleOpenFileDialog();
      } else if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'n') {
        event.preventDefault();
        handleNewUntitledFile();
      } else if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'w') {
        if (activeTabId) {
          event.preventDefault();
          handleCloseTab(activeTabId);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    settings.keybindings,
    activeTabId,
    handleCloseTab,
    handleNewUntitledFile,
    handleOpenFileDialog,
    handleOpenFolderDialog,
  ]);

  useEffect(() => {
    document.documentElement.style.setProperty('--accent-color', settings.workbench.accentColor);
  }, [settings.workbench.accentColor]);

  useEffect(() => {
    const removeListener = window.syntaxAPI?.onOpenExternalFile(({ filePath, content }) => {
      openFileInTab(filePath, content);
    });
    return () => {
      removeListener?.();
    };
  }, [openFileInTab]);

  const handleSaveSettings = async (nextSettings: AppSettings) => {
    setSettings(nextSettings);
    if (window.syntaxAPI?.settings) {
      const saved = await window.syntaxAPI.settings.save(nextSettings);
      setSettings(saved);
    }
  };

  const handleOpenSettingsJson = async () => {
    if (!window.syntaxAPI?.fs || !window.syntaxAPI?.settings) {
      return;
    }
    await window.syntaxAPI.settings.get();
    const targetPath = settingsPath || (await window.syntaxAPI.settings.getPath());
    if (!targetPath) {
      return;
    }
    setSettingsPath(targetPath);
    const content = await window.syntaxAPI.fs.readFile(targetPath);
    openFileInTab(targetPath, content);
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-left">
          <span className="app-title">Carbonslate Syntax</span>
          <MenuBar
            onNewFile={handleNewUntitledFile}
            onOpenFile={() => void handleOpenFileDialog()}
            onOpenFolder={() => void handleOpenFolderDialog()}
            onSaveFile={() => void handleSaveActiveTab()}
            onCloseTab={() => activeTabId && handleCloseTab(activeTabId)}
            onToggleExplorer={() => setIsExplorerOpen((prev) => !prev)}
            onToggleTerminal={() => setIsTerminalOpen((prev) => !prev)}
            onNewTerminal={() => {
              setIsTerminalOpen(true);
              window.dispatchEvent(
                new KeyboardEvent('keydown', { key: '`', code: 'Backquote', ctrlKey: true, shiftKey: true })
              );
            }}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        </div>
        <div className="app-header-right">
          <button
            type="button"
            className={`header-toggle-btn ${isExplorerOpen ? 'is-active' : ''}`}
            onClick={() => setIsExplorerOpen((prev) => !prev)}
            title={`Toggle Explorer (${settings.keybindings.toggleExplorer})`}
            aria-label="Toggle Explorer"
          >
            <PanelLeft size={15} />
          </button>
          <button
            type="button"
            className={`header-toggle-btn ${isTerminalOpen ? 'is-active' : ''}`}
            onClick={() => setIsTerminalOpen((prev) => !prev)}
            title={`Toggle Terminal (${settings.keybindings.toggleTerminal})`}
            aria-label="Toggle Terminal"
          >
            <TerminalIcon size={15} />
          </button>
          <button
            type="button"
            className={`header-toggle-btn ${isSettingsOpen ? 'is-active' : ''}`}
            onClick={() => setIsSettingsOpen(true)}
            title={`Settings (${settings.keybindings.openSettings})`}
            aria-label="Open Settings"
          >
            <SettingsIcon size={15} />
          </button>
        </div>
      </header>
      <div className="app-workspace">
        {isExplorerOpen && (
          <ExplorerSidebar
            workspacePath={workspacePath}
            activeFilePath={activeTab?.filePath ?? null}
            onOpenFile={openFileInTab}
            onOpenFolder={(folderPath) => setWorkspacePath(folderPath)}
          />
        )}
        <main className="app-main">
          <EditorTabs
            tabs={tabs}
            activeTabId={activeTabId}
            onSelectTab={(id) => setActiveTabId(id)}
            onCloseTab={handleCloseTab}
          />
          {activeTab ? (
            <div className="editor-area">
              <MonacoEditor
                value={activeTab.content}
                language={detectLanguage(activeTab.filePath)}
                filePath={activeTab.filePath}
                editorSettings={settings.editor}
                onChange={(nextContent) => {
                  setTabs((prev) =>
                    prev.map((t) =>
                      t.id === activeTab.id
                        ? { ...t, content: nextContent, isDirty: t.content !== nextContent || t.isDirty }
                        : t
                    )
                  );
                }}
                onSave={(content) => void handleSaveActiveTab(content)}
              />
            </div>
          ) : (
            <WelcomeScreen
              onNewFile={handleNewUntitledFile}
              onOpenFile={() => void handleOpenFileDialog()}
              onOpenFolder={() => void handleOpenFolderDialog()}
              onOpenSettings={() => setIsSettingsOpen(true)}
            />
          )}
        </main>
      </div>
      <TerminalPanel
        isOpen={isTerminalOpen}
        workspacePath={workspacePath}
        onClosePanel={() => setIsTerminalOpen(false)}
      />
      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        onSave={(next) => void handleSaveSettings(next)}
        onOpenSettingsJson={() => void handleOpenSettingsJson()}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}

export default App;
