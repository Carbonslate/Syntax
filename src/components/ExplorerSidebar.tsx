import { useCallback, useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  File as FileIcon,
  FileCode2,
  FileJson,
  FilePlus,
  FileText,
  FileType,
  Folder,
  FolderOpen,
  FolderPlus,
  Settings,
  Terminal as TerminalIcon,
} from 'lucide-react';
import type { FileEntry } from '../types/electron';

function getLanguageIcon(fileName: string) {
  const ext = fileName.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'ts':
    case 'tsx':
    case 'js':
    case 'jsx':
    case 'mjs':
    case 'cjs':
    case 'py':
    case 'rs':
    case 'go':
    case 'java':
    case 'c':
    case 'cpp':
      return <FileCode2 size={14} className="explorer-file-icon is-code" />;
    case 'json':
    case 'jsonc':
      return <FileJson size={14} className="explorer-file-icon is-json" />;
    case 'css':
    case 'scss':
    case 'less':
    case 'html':
      return <FileType size={14} className="explorer-file-icon is-style" />;
    case 'md':
    case 'txt':
      return <FileText size={14} className="explorer-file-icon is-text" />;
    case 'yml':
    case 'yaml':
    case 'toml':
    case 'env':
      return <Settings size={14} className="explorer-file-icon is-config" />;
    case 'sh':
    case 'bash':
    case 'zsh':
    case 'ps1':
    case 'bat':
    case 'cmd':
      return <TerminalIcon size={14} className="explorer-file-icon is-script" />;
    default:
      return <FileIcon size={14} className="explorer-file-icon" />;
  }
}

interface ExplorerSidebarProps {
  workspacePath: string;
  activeFilePath: string | null;
  onOpenFile: (filePath: string, content: string) => void;
  onOpenFolder: (folderPath: string) => void;
}

interface TreeNodeProps {
  entry: FileEntry;
  depth: number;
  activeFilePath: string | null;
  refreshToken: number;
  onSelectFile: (filePath: string) => void;
  onSelectDir: (dirPath: string) => void;
}

function TreeNode({
  entry,
  depth,
  activeFilePath,
  refreshToken,
  onSelectFile,
  onSelectDir,
}: TreeNodeProps) {
  const [expanded, setExpanded] = useState(false);
  const [children, setChildren] = useState<FileEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  const loadChildren = useCallback(async () => {
    if (!entry.isDirectory || !window.syntaxAPI?.fs) {
      return;
    }
    try {
      const items = await window.syntaxAPI.fs.readDir(entry.path);
      setChildren(items);
      setLoaded(true);
    } catch {
      setChildren([]);
    }
  }, [entry.isDirectory, entry.path]);

  useEffect(() => {
    if (expanded && entry.isDirectory) {
      void loadChildren();
    }
  }, [expanded, entry.isDirectory, refreshToken, loadChildren]);

  const handleClick = () => {
    if (entry.isDirectory) {
      onSelectDir(entry.path);
      const nextExpanded = !expanded;
      setExpanded(nextExpanded);
      if (nextExpanded && !loaded) {
        void loadChildren();
      }
    } else {
      onSelectFile(entry.path);
    }
  };

  const isSelected = !entry.isDirectory && entry.path === activeFilePath;

  return (
    <div>
      <button
        type="button"
        className={`explorer-item ${isSelected ? 'is-selected' : ''}`}
        style={{ paddingLeft: `${10 + depth * 14}px` }}
        onClick={handleClick}
        title={entry.path}
      >
        <span className="explorer-chevron">
          {entry.isDirectory ? (
            expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />
          ) : null}
        </span>
        {entry.isDirectory ? (
          expanded ? (
            <FolderOpen size={14} className="explorer-folder-icon" />
          ) : (
            <Folder size={14} className="explorer-folder-icon" />
          )
        ) : (
          getLanguageIcon(entry.name)
        )}
        <span className="explorer-item-name">{entry.name}</span>
      </button>

      {entry.isDirectory && expanded && (
        <div>
          {children.map((child) => (
            <TreeNode
              key={child.path}
              entry={child}
              depth={depth + 1}
              activeFilePath={activeFilePath}
              refreshToken={refreshToken}
              onSelectFile={onSelectFile}
              onSelectDir={onSelectDir}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function ExplorerSidebar({
  workspacePath,
  activeFilePath,
  onOpenFile,
  onOpenFolder,
}: ExplorerSidebarProps) {
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [selectedDir, setSelectedDir] = useState<string>(workspacePath);
  const [creatingMode, setCreatingMode] = useState<'file' | 'folder' | null>(null);
  const [newItemName, setNewItemName] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    setSelectedDir(workspacePath);
  }, [workspacePath]);

  const loadRoot = useCallback(async () => {
    if (!workspacePath || !window.syntaxAPI?.fs) {
      setEntries([]);
      return;
    }
    try {
      const items = await window.syntaxAPI.fs.readDir(workspacePath);
      setEntries(items);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to read workspace folder.');
    }
  }, [workspacePath]);

  useEffect(() => {
    void loadRoot();
  }, [loadRoot, refreshToken]);

  const handleSelectFile = async (filePath: string) => {
    if (!window.syntaxAPI?.fs) {
      return;
    }
    try {
      const content = await window.syntaxAPI.fs.readFile(filePath);
      onOpenFile(filePath, content);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to open file.');
    }
  };

  const handleOpenFileDialog = async () => {
    const result = await window.syntaxAPI?.fs.openFileDialog();
    if (result) {
      onOpenFile(result.filePath, result.content);
    }
  };

  const handleOpenFolderDialog = async () => {
    const folderPath = await window.syntaxAPI?.fs.openFolderDialog();
    if (folderPath) {
      onOpenFolder(folderPath);
    }
  };

  const handleCreateSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = newItemName.trim();
    if (!trimmed || !creatingMode || !window.syntaxAPI?.fs) {
      setCreatingMode(null);
      setNewItemName('');
      return;
    }

    const targetDir = selectedDir || workspacePath;
    if (!targetDir) {
      setErrorMessage('Open a folder first.');
      return;
    }

    try {
      if (creatingMode === 'file') {
        const createdPath = await window.syntaxAPI.fs.createFile(targetDir, trimmed);
        onOpenFile(createdPath, '');
      } else {
        await window.syntaxAPI.fs.createFolder(targetDir, trimmed);
      }
      setCreatingMode(null);
      setNewItemName('');
      setErrorMessage(null);
      setRefreshToken((prev) => prev + 1);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : `Failed to create ${creatingMode}.`);
    }
  };

  const folderName = workspacePath
    ? workspacePath.split(/[/\\]/).filter(Boolean).pop() ?? workspacePath
    : 'No Folder Open';

  return (
    <aside className="explorer-sidebar" aria-label="File Explorer">
      <div className="explorer-header">
        <span className="explorer-title">EXPLORER</span>
        <div className="explorer-actions">
          <button
            type="button"
            className="explorer-icon-btn"
            title="New File"
            aria-label="New File"
            onClick={() => {
              setCreatingMode('file');
              setNewItemName('');
            }}
          >
            <FilePlus size={15} />
          </button>

          <button
            type="button"
            className="explorer-icon-btn"
            title="New Folder"
            aria-label="New Folder"
            onClick={() => {
              setCreatingMode('folder');
              setNewItemName('');
            }}
          >
            <FolderPlus size={15} />
          </button>

          <button
            type="button"
            className="explorer-icon-btn"
            title="Open File"
            aria-label="Open File"
            onClick={() => void handleOpenFileDialog()}
          >
            <FileIcon size={15} />
          </button>

          <button
            type="button"
            className="explorer-icon-btn"
            title="Open Folder"
            aria-label="Open Folder"
            onClick={() => void handleOpenFolderDialog()}
          >
            <FolderOpen size={15} />
          </button>
        </div>
      </div>

      <div className="explorer-workspace-label" title={workspacePath}>
        {folderName}
      </div>

      {creatingMode && (
        <form className="explorer-create-form" onSubmit={(e) => void handleCreateSubmit(e)}>
          <input
            type="text"
            className="explorer-create-input"
            placeholder={creatingMode === 'file' ? 'New file name...' : 'New folder name...'}
            value={newItemName}
            autoFocus
            onChange={(e) => setNewItemName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setCreatingMode(null);
                setNewItemName('');
              }
            }}
          />
        </form>
      )}

      {errorMessage && <div className="explorer-error">{errorMessage}</div>}

      <div className="explorer-tree">
        {!workspacePath ? (
          <div className="explorer-empty-state">
            <p className="explorer-empty-text">No folder opened.</p>
            <button
              type="button"
              className="explorer-empty-btn"
              onClick={() => void handleOpenFolderDialog()}
            >
              <FolderOpen size={14} />
              <span>Open Folder</span>
            </button>
            <button
              type="button"
              className="explorer-empty-btn secondary"
              onClick={() => void handleOpenFileDialog()}
            >
              <FileIcon size={14} />
              <span>Open File</span>
            </button>
          </div>
        ) : (
          entries.map((entry) => (
            <TreeNode
              key={entry.path}
              entry={entry}
              depth={0}
              activeFilePath={activeFilePath}
              refreshToken={refreshToken}
              onSelectFile={(p) => void handleSelectFile(p)}
              onSelectDir={(dir) => setSelectedDir(dir)}
            />
          ))
        )}
      </div>
    </aside>
  );
}
