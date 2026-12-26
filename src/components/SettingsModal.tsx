import { useState } from 'react';
import { FileJson, Keyboard, Settings as SettingsIcon, X } from 'lucide-react';
import type { AppSettings } from '../types/electron';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onSave: (nextSettings: AppSettings) => void;
  onOpenSettingsJson: () => void;
  onClose: () => void;
}

const KEYBINDING_LABELS: Array<{ key: keyof AppSettings['keybindings']; label: string }> = [
  { key: 'toggleExplorer', label: 'Toggle Explorer' },
  { key: 'toggleTerminal', label: 'Toggle Terminal' },
  { key: 'newTerminal', label: 'New Terminal' },
  { key: 'openFile', label: 'Open File' },
  { key: 'openFolder', label: 'Open Folder' },
  { key: 'saveFile', label: 'Save File' },
  { key: 'openSettings', label: 'Open Settings' },
  { key: 'commandPalette', label: 'Command Palette' },
];

export function SettingsModal({
  isOpen,
  settings,
  onSave,
  onOpenSettingsJson,
  onClose,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'settings' | 'shortcuts'>('settings');
  const [draft, setDraft] = useState<AppSettings>(settings);

  if (!isOpen) {
    return null;
  }

  const updateDraft = (updater: (prev: AppSettings) => AppSettings) => {
    const next = updater(draft);
    setDraft(next);
    onSave(next);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="settings-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Settings"
      >
        <div className="settings-header">
          <div className="settings-tabs">
            <button
              type="button"
              className={`settings-tab-btn ${activeTab === 'settings' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
              <SettingsIcon size={14} />
              <span>Settings</span>
            </button>
            <button
              type="button"
              className={`settings-tab-btn ${activeTab === 'shortcuts' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('shortcuts')}
            >
              <Keyboard size={14} />
              <span>Keyboard Shortcuts</span>
            </button>
          </div>
          <div className="settings-header-actions">
            <button
              type="button"
              className="modern-btn"
              onClick={() => {
                onOpenSettingsJson();
                onClose();
              }}
              title="Open settings.json in editor"
            >
              <FileJson size={14} />
              <span>Open settings.json</span>
            </button>
            <button
              type="button"
              className="icon-only-btn"
              onClick={onClose}
              title="Close Settings"
              aria-label="Close Settings"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="settings-body">
          {activeTab === 'settings' ? (
            <div className="settings-sections">
              <div className="settings-group">
                <h3 className="settings-group-title">Editor</h3>
                <label className="settings-row">
                  <span>Font Size</span>
                  <input
                    type="number"
                    min={10}
                    max={32}
                    value={draft.editor.fontSize}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        editor: { ...prev.editor, fontSize: Number(e.target.value) || 14 },
                      }))
                    }
                  />
                </label>
                <label className="settings-row">
                  <span>Tab Size</span>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={draft.editor.tabSize}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        editor: { ...prev.editor, tabSize: Number(e.target.value) || 2 },
                      }))
                    }
                  />
                </label>
                <label className="settings-row">
                  <span>Word Wrap</span>
                  <select
                    value={draft.editor.wordWrap}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        editor: {
                          ...prev.editor,
                          wordWrap: e.target.value === 'on' ? 'on' : 'off',
                        },
                      }))
                    }
                  >
                    <option value="off">Off</option>
                    <option value="on">On</option>
                  </select>
                </label>
                <label className="settings-row">
                  <span>Line Numbers</span>
                  <select
                    value={draft.editor.lineNumbers}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        editor: {
                          ...prev.editor,
                          lineNumbers: e.target.value as 'on' | 'off' | 'relative',
                        },
                      }))
                    }
                  >
                    <option value="on">On</option>
                    <option value="off">Off</option>
                    <option value="relative">Relative</option>
                  </select>
                </label>
                <label className="settings-row">
                  <span>Minimap</span>
                  <input
                    type="checkbox"
                    checked={draft.editor.minimap}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        editor: { ...prev.editor, minimap: e.target.checked },
                      }))
                    }
                  />
                </label>
                <label className="settings-row">
                  <span>Font Family</span>
                  <input
                    type="text"
                    className="settings-wide-input"
                    value={draft.editor.fontFamily}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        editor: { ...prev.editor, fontFamily: e.target.value },
                      }))
                    }
                  />
                </label>
              </div>

              <div className="settings-group">
                <h3 className="settings-group-title">Terminal</h3>
                <label className="settings-row">
                  <span>Font Size</span>
                  <input
                    type="number"
                    min={10}
                    max={28}
                    value={draft.terminal.fontSize}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        terminal: { ...prev.terminal, fontSize: Number(e.target.value) || 13 },
                      }))
                    }
                  />
                </label>
                <label className="settings-row">
                  <span>Cursor Blink</span>
                  <input
                    type="checkbox"
                    checked={draft.terminal.cursorBlink}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        terminal: { ...prev.terminal, cursorBlink: e.target.checked },
                      }))
                    }
                  />
                </label>
                <label className="settings-row">
                  <span>Scrollback Lines</span>
                  <input
                    type="number"
                    min={500}
                    max={50000}
                    step={500}
                    value={draft.terminal.scrollback}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        terminal: {
                          ...prev.terminal,
                          scrollback: Number(e.target.value) || 5000,
                        },
                      }))
                    }
                  />
                </label>
              </div>

              <div className="settings-group">
                <h3 className="settings-group-title">Workbench</h3>
                <label className="settings-row">
                  <span>Show Explorer on Startup</span>
                  <input
                    type="checkbox"
                    checked={draft.workbench.showExplorer}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        workbench: { ...prev.workbench, showExplorer: e.target.checked },
                      }))
                    }
                  />
                </label>
                <label className="settings-row">
                  <span>Show Terminal on Startup</span>
                  <input
                    type="checkbox"
                    checked={draft.workbench.showTerminal}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        workbench: { ...prev.workbench, showTerminal: e.target.checked },
                      }))
                    }
                  />
                </label>
                <label className="settings-row">
                  <span>Accent Color</span>
                  <div className="settings-color-group">
                    <input
                      type="color"
                      value={draft.workbench.accentColor}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          workbench: { ...prev.workbench, accentColor: e.target.value },
                        }))
                      }
                    />
                    <input
                      type="text"
                      className="settings-color-text"
                      value={draft.workbench.accentColor}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          workbench: { ...prev.workbench, accentColor: e.target.value },
                        }))
                      }
                    />
                  </div>
                </label>
              </div>
            </div>
          ) : (
            <div className="settings-sections">
              <div className="settings-group">
                <h3 className="settings-group-title">Keyboard Shortcuts</h3>
                {KEYBINDING_LABELS.map(({ key, label }) => (
                  <label key={key} className="settings-row">
                    <span>{label}</span>
                    <input
                      type="text"
                      value={draft.keybindings[key]}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          keybindings: { ...prev.keybindings, [key]: e.target.value },
                        }))
                      }
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
