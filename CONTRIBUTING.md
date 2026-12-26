# Contributing to Carbonslate Syntax

Thank you for your interest in contributing to **Carbonslate Syntax**!

## Tech Stack

- **Electron** & **electron-builder** (Windows NSIS, macOS DMG/ZIP)
- **React 19** & **TypeScript**
- **Vite**
- **Monaco Editor**
- **xterm.js** (`@xterm/xterm`, `@xterm/addon-fit`, `@xterm/addon-web-links`) & **node-pty**
- **Lucide Icons** (`lucide-react`)
- **Yarn Classic (1.22.22)**

## Project Structure

```text
electron/
  main.ts                  # Electron main process & IPC handlers
  preload.ts               # Context-isolated preload bridge
  services/
    appInfo.ts             # Application metadata
    fileService.ts         # File system operations
    settingsService.ts     # settings.json persistence
    terminalService.ts     # node-pty session & shell management
src/
  components/
    EditorTabs.tsx         # Multi-file tab bar
    ExplorerSidebar.tsx    # File explorer & tree view
    MenuBar.tsx            # Custom application menu bar
    MonacoEditor.tsx       # Monaco Editor wrapper
    SettingsModal.tsx      # Settings & Keyboard Shortcuts UI
    TerminalPanel.tsx      # Multi-tab terminal panel
    TerminalView.tsx       # xterm.js instance
    WelcomeScreen.tsx      # Start screen
  editor/
    monacoSetup.ts         # Monaco web worker setup
  styles/
    app.css                # Application styles
  types/
    electron.d.ts          # Renderer IPC type definitions
build/                     # Application icons and packaging resources
```

## Getting Started

### Install Dependencies

```bash
yarn install
```

### Development

```bash
yarn dev
```

### Build

```bash
yarn build
yarn build:electron
```

### Package for Distribution

```bash
yarn dist
```
