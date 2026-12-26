import { X } from 'lucide-react';

export interface EditorTab {
  id: string;
  filePath: string | null;
  title: string;
  content: string;
  isDirty: boolean;
}

interface EditorTabsProps {
  tabs: EditorTab[];
  activeTabId: string | null;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
}

export function EditorTabs({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
}: EditorTabsProps) {
  if (tabs.length === 0) {
    return null;
  }

  return (
    <div className="editor-tabs" role="tablist" aria-label="Open files">
      {tabs.map((tab) => {
        const isActive = tab.id === activeTabId;
        return (
          <div
            key={tab.id}
            role="tab"
            aria-selected={isActive}
            className={`editor-tab ${isActive ? 'is-active' : ''}`}
            onClick={() => onSelectTab(tab.id)}
            title={tab.filePath ?? tab.title}
          >
            <span className="editor-tab-title">{tab.title}</span>
            {tab.isDirty && <span className="editor-tab-dirty" title="Unsaved changes" />}
            <button
              type="button"
              className="editor-tab-close"
              title="Close tab"
              aria-label={`Close ${tab.title}`}
              onClick={(e) => {
                e.stopPropagation();
                onCloseTab(tab.id);
              }}
            >
              <X size={13} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
