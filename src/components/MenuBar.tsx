import { useEffect, useRef, useState } from 'react';

interface MenuItem {
  label: string;
  shortcut?: string;
  action: () => void;
  dividerAfter?: boolean;
}

interface MenuGroup {
  label: string;
  items: MenuItem[];
}

interface MenuBarProps {
  onNewFile: () => void;
  onOpenFile: () => void;
  onOpenFolder: () => void;
  onSaveFile: () => void;
  onCloseTab: () => void;
  onToggleExplorer: () => void;
  onToggleTerminal: () => void;
  onNewTerminal: () => void;
  onOpenSettings: () => void;
}

export function MenuBar({
  onNewFile,
  onOpenFile,
  onOpenFolder,
  onSaveFile,
  onCloseTab,
  onToggleExplorer,
  onToggleTerminal,
  onNewTerminal,
  onOpenSettings,
}: MenuBarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu(null);
      }
    };

    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const menus: MenuGroup[] = [
    {
      label: 'File',
      items: [
        { label: 'New File', shortcut: 'Ctrl+N', action: onNewFile },
        { label: 'Open File...', shortcut: 'Ctrl+O', action: onOpenFile },
        { label: 'Open Folder...', shortcut: 'Ctrl+Shift+O', action: onOpenFolder, dividerAfter: true },
        { label: 'Save', shortcut: 'Ctrl+S', action: onSaveFile },
        { label: 'Close Tab', shortcut: 'Ctrl+W', action: onCloseTab },
      ],
    },
    {
      label: 'Edit',
      items: [
        { label: 'Undo', shortcut: 'Ctrl+Z', action: () => document.execCommand('undo') },
        { label: 'Redo', shortcut: 'Ctrl+Y', action: () => document.execCommand('redo'), dividerAfter: true },
        { label: 'Cut', shortcut: 'Ctrl+X', action: () => document.execCommand('cut') },
        { label: 'Copy', shortcut: 'Ctrl+C', action: () => document.execCommand('copy') },
        { label: 'Paste', shortcut: 'Ctrl+V', action: () => document.execCommand('paste') },
      ],
    },
    {
      label: 'View',
      items: [
        { label: 'Toggle Explorer', shortcut: 'Ctrl+B', action: onToggleExplorer },
        { label: 'Toggle Terminal', shortcut: 'Ctrl+`', action: onToggleTerminal, dividerAfter: true },
        { label: 'Settings', shortcut: 'Ctrl+,', action: onOpenSettings },
      ],
    },
    {
      label: 'Terminal',
      items: [
        { label: 'New Terminal', shortcut: 'Ctrl+Shift+`', action: onNewTerminal },
        { label: 'Toggle Terminal', shortcut: 'Ctrl+`', action: onToggleTerminal },
      ],
    },
  ];

  return (
    <nav ref={barRef} className="menu-bar" aria-label="Application Menu">
      {menus.map((menu) => {
        const isOpen = openMenu === menu.label;
        return (
          <div key={menu.label} className="menu-group">
            <button
              type="button"
              className={`menu-trigger ${isOpen ? 'is-open' : ''}`}
              onClick={() => setOpenMenu(isOpen ? null : menu.label)}
              onMouseEnter={() => {
                if (openMenu !== null) {
                  setOpenMenu(menu.label);
                }
              }}
            >
              {menu.label}
            </button>
            {isOpen && (
              <div className="menu-dropdown" role="menu">
                {menu.items.map((item) => (
                  <div key={item.label}>
                    <button
                      type="button"
                      className="menu-item"
                      role="menuitem"
                      onClick={() => {
                        setOpenMenu(null);
                        item.action();
                      }}
                    >
                      <span>{item.label}</span>
                      {item.shortcut && <span className="menu-shortcut">{item.shortcut}</span>}
                    </button>
                    {item.dividerAfter && <div className="menu-divider" />}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
