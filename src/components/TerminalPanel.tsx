import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, RotateCw, Trash2, X } from 'lucide-react';
import type { ShellOption } from '../types/electron';
import { TerminalView, type TerminalViewHandle } from './TerminalView';

interface TerminalTab {
  id: string;
  title: string;
  shellId: string;
  shellName: string;
  cwd: string;
  exited: boolean;
  exitCode?: number;
}

interface TerminalPanelProps {
  isOpen: boolean;
  workspacePath: string;
  onClosePanel: () => void;
}

const MIN_HEIGHT = 140;
const MAX_HEIGHT = 600;
const DEFAULT_HEIGHT = 260;

export function TerminalPanel({ isOpen, workspacePath, onClosePanel }: TerminalPanelProps) {
  const [shells, setShells] = useState<ShellOption[]>([]);
  const [selectedShellId, setSelectedShellId] = useState<string>('');
  const [tabs, setTabs] = useState<TerminalTab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [panelHeight, setPanelHeight] = useState<number>(DEFAULT_HEIGHT);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const viewRefs = useRef<Map<string, TerminalViewHandle>>(new Map());
  const sessionCounterRef = useRef<number>(0);
  const initializedRef = useRef<boolean>(false);

  const createNewTerminal = useCallback(
    async (overrideShellId?: string, overrideCwd?: string) => {
      if (!window.syntaxAPI?.terminal) {
        setErrorMessage('Terminal API is unavailable.');
        return;
      }

      setErrorMessage(null);
      const shellIdToUse = overrideShellId ?? (selectedShellId || undefined);
      const cwdToUse = overrideCwd ?? (workspacePath || undefined);

      try {
        const session = await window.syntaxAPI.terminal.create({
          shellId: shellIdToUse,
          cwd: cwdToUse,
          cols: 80,
          rows: 24,
        });

        sessionCounterRef.current += 1;
        const newTab: TerminalTab = {
          id: session.id,
          title: `${session.shellName} #${sessionCounterRef.current}`,
          shellId: session.shellId,
          shellName: session.shellName,
          cwd: session.cwd,
          exited: false,
        };

        setTabs((prev) => [...prev, newTab]);
        setActiveTabId(session.id);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to start terminal session.';
        setErrorMessage(message);
      }
    },
    [selectedShellId, workspacePath]
  );

  // Load available shells on mount
  useEffect(() => {
    let active = true;
    window.syntaxAPI?.terminal
      .getShells()
      .then((available) => {
        if (!active) {
          return;
        }
        setShells(available);
        if (available.length > 0) {
          setSelectedShellId(available[0].id);
        }
      })
      .catch((err) => {
        if (active) {
          setErrorMessage(err instanceof Error ? err.message : 'Failed to detect shells.');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Listen for PTY exit events
  useEffect(() => {
    const removeExitListener = window.syntaxAPI?.terminal.onExit(({ id, exitCode }) => {
      setTabs((prev) =>
        prev.map((tab) => (tab.id === id ? { ...tab, exited: true, exitCode } : tab))
      );
    });
    return () => {
      removeExitListener?.();
    };
  }, []);

  // Create an initial terminal the first time the panel is opened
  useEffect(() => {
    if (isOpen && !initializedRef.current && tabs.length === 0) {
      initializedRef.current = true;
      void createNewTerminal();
    }
  }, [isOpen, tabs.length, createNewTerminal]);

  // Global keyboard shortcut: Ctrl+Shift+` (or Cmd+Shift+` on macOS) creates a new terminal
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const isModifier = event.ctrlKey || event.metaKey;
      if (isModifier && event.shiftKey && event.code === 'Backquote') {
        event.preventDefault();
        void createNewTerminal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [createNewTerminal]);

  const handleCloseTab = async (tabId: string) => {
    await window.syntaxAPI?.terminal.kill(tabId);
    setTabs((prev) => {
      const next = prev.filter((t) => t.id !== tabId);
      if (activeTabId === tabId) {
        setActiveTabId(next.length > 0 ? next[next.length - 1].id : null);
      }
      return next;
    });
  };

  const handleRestartTab = async (tab: TerminalTab) => {
    await window.syntaxAPI?.terminal.kill(tab.id);
    setTabs((prev) => prev.filter((t) => t.id !== tab.id));
    await createNewTerminal(tab.shellId, tab.cwd);
  };

  const handleClearActive = () => {
    if (!activeTabId) {
      return;
    }
    viewRefs.current.get(activeTabId)?.clear();
    viewRefs.current.get(activeTabId)?.focus();
  };

  const handleResizeMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    const startY = event.clientY;
    const startHeight = panelHeight;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const delta = startY - moveEvent.clientY;
      const nextHeight = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, startHeight + delta));
      setPanelHeight(nextHeight);
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      if (activeTabId) {
        viewRefs.current.get(activeTabId)?.fit();
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  if (!isOpen) {
    return null;
  }

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? null;

  return (
    <section className="terminal-panel" style={{ height: `${panelHeight}px` }}>
      <div
        className="terminal-resize-handle"
        onMouseDown={handleResizeMouseDown}
        title="Drag to resize terminal"
      />

      <div className="terminal-toolbar">
        <div className="terminal-tabs" role="tablist" aria-label="Terminal sessions">
          {tabs.map((tab) => {
            const isActive = tab.id === activeTabId;
            return (
              <div
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                className={`terminal-tab ${isActive ? 'is-active' : ''}`}
                onClick={() => setActiveTabId(tab.id)}
              >
                <span className={`terminal-status-dot ${tab.exited ? 'is-exited' : ''}`} />
                <span className="terminal-tab-title">{tab.title}</span>
                <button
                  type="button"
                  className="terminal-tab-close"
                  title="Close terminal"
                  aria-label="Close terminal"
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleCloseTab(tab.id);
                  }}
                >
                  <X size={12} />
                </button>
              </div>
            );
          })}
        </div>

        <div className="terminal-actions">
          {activeTab && (
            <span className="terminal-cwd" title={activeTab.cwd}>
              {activeTab.cwd}
            </span>
          )}

          {shells.length > 0 && (
            <select
              className="terminal-shell-select"
              value={selectedShellId}
              onChange={(e) => {
                const nextShellId = e.target.value;
                setSelectedShellId(nextShellId);
                void createNewTerminal(nextShellId);
              }}
              aria-label="Select shell"
              title="Select shell to open a new terminal"
            >
              {shells.map((shell) => (
                <option key={shell.id} value={shell.id}>
                  {shell.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            className="terminal-action-btn"
            onClick={() => void createNewTerminal()}
            title="New Terminal (Ctrl+Shift+`)"
            aria-label="New Terminal"
          >
            <Plus size={14} />
          </button>

          <button
            type="button"
            className="terminal-action-btn"
            onClick={handleClearActive}
            disabled={!activeTab}
            title="Clear Terminal (Ctrl+L)"
            aria-label="Clear Terminal"
          >
            <Trash2 size={14} />
          </button>

          {activeTab && (
            <button
              type="button"
              className="terminal-action-btn"
              onClick={() => void handleRestartTab(activeTab)}
              title="Restart Terminal"
              aria-label="Restart Terminal"
            >
              <RotateCw size={14} />
            </button>
          )}

          <button
            type="button"
            className="terminal-action-btn"
            onClick={onClosePanel}
            title="Hide Terminal (Ctrl+`)"
            aria-label="Hide Terminal"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="terminal-banner is-error">
          <span>{errorMessage}</span>
          <button
            type="button"
            className="terminal-banner-btn"
            onClick={() => void createNewTerminal()}
          >
            Retry
          </button>
        </div>
      )}

      {activeTab?.exited && (
        <div className="terminal-banner">
          <span>
            Process exited with code {activeTab.exitCode ?? 0}.
          </span>
          <button
            type="button"
            className="terminal-banner-btn"
            onClick={() => void handleRestartTab(activeTab)}
          >
            Restart
          </button>
        </div>
      )}

      <div className="terminal-body">
        {tabs.length === 0 ? (
          <div className="terminal-empty">
            <span>No active terminal sessions.</span>
            <button
              type="button"
              className="terminal-banner-btn"
              onClick={() => void createNewTerminal()}
            >
              New Terminal
            </button>
          </div>
        ) : (
          tabs.map((tab) => (
            <TerminalView
              key={tab.id}
              sessionId={tab.id}
              isActive={tab.id === activeTabId}
              ref={(handle) => {
                if (handle) {
                  viewRefs.current.set(tab.id, handle);
                } else {
                  viewRefs.current.delete(tab.id);
                }
              }}
            />
          ))
        )}
      </div>
    </section>
  );
}
