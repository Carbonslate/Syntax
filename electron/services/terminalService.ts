import { WebContents } from 'electron';
import * as pty from 'node-pty';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface ShellOption {
  id: string;
  name: string;
  path: string;
  args: string[];
}

export interface CreateTerminalOptions {
  shellId?: string;
  cwd?: string;
  cols?: number;
  rows?: number;
}

export interface TerminalSessionInfo {
  id: string;
  shellId: string;
  shellName: string;
  cwd: string;
}

interface TerminalSession {
  id: string;
  ptyProcess: pty.IPty;
  shellId: string;
  shellName: string;
  cwd: string;
}

const sessions = new Map<string, TerminalSession>();

function fileExists(filePath: string): boolean {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function findInPath(executable: string): string | null {
  const pathEnv = process.env.PATH ?? '';
  const dirs = pathEnv.split(path.delimiter).filter(Boolean);
  for (const dir of dirs) {
    const fullPath = path.join(dir, executable);
    if (fileExists(fullPath)) {
      return fullPath;
    }
  }
  return null;
}

/** Detects available shells on Windows and macOS. */
export function getAvailableShells(): ShellOption[] {
  const shells: ShellOption[] = [];

  if (process.platform === 'win32') {
    const systemRoot = process.env.SystemRoot ?? 'C:\\Windows';
    const winPsPath = path.join(
      systemRoot,
      'System32',
      'WindowsPowerShell',
      'v1.0',
      'powershell.exe'
    );
    if (fileExists(winPsPath)) {
      shells.push({
        id: 'powershell',
        name: 'PowerShell',
        path: winPsPath,
        args: ['-NoLogo'],
      });
    } else {
      const psInPath = findInPath('powershell.exe');
      if (psInPath) {
        shells.push({
          id: 'powershell',
          name: 'PowerShell',
          path: psInPath,
          args: ['-NoLogo'],
        });
      }
    }

    const pwshCandidates = [
      findInPath('pwsh.exe'),
      'C:\\Program Files\\PowerShell\\7\\pwsh.exe',
      'C:\\Program Files (x86)\\PowerShell\\7\\pwsh.exe',
    ].filter((p): p is string => Boolean(p));

    const pwshPath = pwshCandidates.find((p) => fileExists(p));
    if (pwshPath) {
      shells.push({
        id: 'pwsh',
        name: 'PowerShell 7',
        path: pwshPath,
        args: ['-NoLogo'],
      });
    }

    const cmdPath = process.env.COMSPEC ?? path.join(systemRoot, 'System32', 'cmd.exe');
    if (fileExists(cmdPath)) {
      shells.push({
        id: 'cmd',
        name: 'Command Prompt',
        path: cmdPath,
        args: [],
      });
    }
  } else if (process.platform === 'darwin') {
    const defaultShell = process.env.SHELL;
    const candidates: Array<{ id: string; name: string; path: string }> = [
      ...(defaultShell
        ? [{ id: 'default', name: path.basename(defaultShell), path: defaultShell }]
        : []),
      { id: 'zsh', name: 'zsh', path: '/bin/zsh' },
      { id: 'bash', name: 'bash', path: '/bin/bash' },
      { id: 'homebrew-zsh', name: 'zsh (Homebrew)', path: '/opt/homebrew/bin/zsh' },
      { id: 'homebrew-bash', name: 'bash (Homebrew)', path: '/opt/homebrew/bin/bash' },
    ];

    const seenPaths = new Set<string>();
    for (const candidate of candidates) {
      if (!seenPaths.has(candidate.path) && fileExists(candidate.path)) {
        seenPaths.add(candidate.path);
        shells.push({
          id: candidate.id,
          name: candidate.name,
          path: candidate.path,
          args: ['-l'],
        });
      }
    }
  }

  return shells;
}

function resolveWorkingDirectory(requestedCwd?: string): string {
  if (requestedCwd) {
    try {
      if (fs.statSync(requestedCwd).isDirectory()) {
        return requestedCwd;
      }
    } catch {
      // Fallback below
    }
  }
  return os.homedir();
}

function clampDimension(value: number | undefined, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, Math.floor(value)));
}

/** Spawns a new PTY terminal session and wires its output/exit events to the renderer. */
export function createTerminalSession(
  options: CreateTerminalOptions,
  webContents: WebContents
): TerminalSessionInfo {
  const shells = getAvailableShells();
  if (shells.length === 0) {
    throw new Error('No compatible system shell executable was found.');
  }

  const selectedShell =
    (options.shellId ? shells.find((s) => s.id === options.shellId) : undefined) ?? shells[0];

  const cwd = resolveWorkingDirectory(options.cwd);
  const cols = clampDimension(options.cols, 10, 500, 80);
  const rows = clampDimension(options.rows, 5, 200, 24);
  const id = crypto.randomUUID();

  const env: Record<string, string> = {};
  for (const [key, val] of Object.entries(process.env)) {
    if (typeof val === 'string') {
      env[key] = val;
    }
  }
  env.TERM = 'xterm-256color';
  env.COLORTERM = 'truecolor';

  const ptyProcess = pty.spawn(selectedShell.path, selectedShell.args, {
    name: 'xterm-256color',
    cols,
    rows,
    cwd,
    env,
  });

  const session: TerminalSession = {
    id,
    ptyProcess,
    shellId: selectedShell.id,
    shellName: selectedShell.name,
    cwd,
  };

  sessions.set(id, session);

  ptyProcess.onData((data) => {
    if (!webContents.isDestroyed()) {
      webContents.send('terminal:data', { id, data });
    }
  });

  ptyProcess.onExit(({ exitCode, signal }) => {
    sessions.delete(id);
    if (!webContents.isDestroyed()) {
      webContents.send('terminal:exit', { id, exitCode, signal });
    }
  });

  return {
    id,
    shellId: selectedShell.id,
    shellName: selectedShell.name,
    cwd,
  };
}

export function writeToTerminalSession(id: string, data: string): boolean {
  const session = sessions.get(id);
  if (!session) {
    return false;
  }
  session.ptyProcess.write(data);
  return true;
}

export function resizeTerminalSession(id: string, cols: number, rows: number): boolean {
  const session = sessions.get(id);
  if (!session) {
    return false;
  }
  const safeCols = clampDimension(cols, 10, 500, 80);
  const safeRows = clampDimension(rows, 5, 200, 24);
  session.ptyProcess.resize(safeCols, safeRows);
  return true;
}

export function killTerminalSession(id: string): boolean {
  const session = sessions.get(id);
  if (!session) {
    return false;
  }
  sessions.delete(id);
  try {
    session.ptyProcess.kill();
  } catch {
    // Process may have already exited
  }
  return true;
}

export function killAllTerminalSessions(): void {
  for (const [id, session] of sessions.entries()) {
    sessions.delete(id);
    try {
      session.ptyProcess.kill();
    } catch {
      // Ignore already-exited processes
    }
  }
}
