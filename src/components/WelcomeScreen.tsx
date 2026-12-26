import { FilePlus, FileText, FolderOpen, Settings } from 'lucide-react';

interface WelcomeScreenProps {
  onNewFile: () => void;
  onOpenFile: () => void;
  onOpenFolder: () => void;
  onOpenSettings: () => void;
}

export function WelcomeScreen({
  onNewFile,
  onOpenFile,
  onOpenFolder,
  onOpenSettings,
}: WelcomeScreenProps) {
  return (
    <div className="welcome-screen">
      <div className="welcome-content">
        <h1 className="welcome-title">Carbonslate Syntax</h1>
        <p className="welcome-subtitle">Fast, minimal desktop code editor</p>

        <div className="welcome-section">
          <h2 className="welcome-section-title">Start</h2>
          <div className="welcome-actions">
            <button type="button" className="welcome-action-btn" onClick={onNewFile}>
              <FilePlus size={16} />
              <span>New File</span>
              <span className="welcome-shortcut">Ctrl+N</span>
            </button>
            <button type="button" className="welcome-action-btn" onClick={onOpenFile}>
              <FileText size={16} />
              <span>Open File...</span>
              <span className="welcome-shortcut">Ctrl+O</span>
            </button>
            <button type="button" className="welcome-action-btn" onClick={onOpenFolder}>
              <FolderOpen size={16} />
              <span>Open Folder...</span>
              <span className="welcome-shortcut">Ctrl+Shift+O</span>
            </button>
            <button type="button" className="welcome-action-btn" onClick={onOpenSettings}>
              <Settings size={16} />
              <span>Settings</span>
              <span className="welcome-shortcut">Ctrl+,</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
