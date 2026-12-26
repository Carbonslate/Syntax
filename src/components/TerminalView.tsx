import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import '@xterm/xterm/css/xterm.css';

export interface TerminalViewHandle {
  clear: () => void;
  focus: () => void;
  fit: () => void;
}

interface TerminalViewProps {
  sessionId: string;
  isActive: boolean;
}

export const TerminalView = forwardRef<TerminalViewHandle, TerminalViewProps>(
  function TerminalView({ sessionId, isActive }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const terminalRef = useRef<Terminal | null>(null);
    const fitAddonRef = useRef<FitAddon | null>(null);

    useImperativeHandle(ref, () => ({
      clear: () => {
        terminalRef.current?.clear();
      },
      focus: () => {
        terminalRef.current?.focus();
      },
      fit: () => {
        if (!fitAddonRef.current || !terminalRef.current) {
          return;
        }
        try {
          fitAddonRef.current.fit();
          window.syntaxAPI?.terminal.resize(
            sessionId,
            terminalRef.current.cols,
            terminalRef.current.rows
          );
        } catch {
          // Container may be hidden
        }
      },
    }));

    useEffect(() => {
      const container = containerRef.current;
      if (!container) {
        return;
      }

      const terminal = new Terminal({
        cursorBlink: true,
        fontSize: 13,
        lineHeight: 1.35,
        fontFamily: "'Cascadia Code', 'JetBrains Mono', 'Fira Code', Consolas, monospace",
        theme: {
          background: '#18181b',
          foreground: '#e4e4e7',
          cursor: '#e4e4e7',
          selectionBackground: '#3f3f46',
          black: '#27272a',
          red: '#f87171',
          green: '#4ade80',
          yellow: '#facc15',
          blue: '#60a5fa',
          magenta: '#c084fc',
          cyan: '#22d3ee',
          white: '#e4e4e7',
          brightBlack: '#71717a',
          brightRed: '#fca5a5',
          brightGreen: '#86efac',
          brightYellow: '#fde047',
          brightBlue: '#93c5fd',
          brightMagenta: '#d8b4fe',
          brightCyan: '#67e8f9',
          brightWhite: '#fafafa',
        },
        allowProposedApi: true,
        scrollback: 5000,
      });

      const fitAddon = new FitAddon();
      const webLinksAddon = new WebLinksAddon();
      terminal.loadAddon(fitAddon);
      terminal.loadAddon(webLinksAddon);
      terminal.open(container);

      terminalRef.current = terminal;
      fitAddonRef.current = fitAddon;

      const syncSize = () => {
        try {
          fitAddon.fit();
          window.syntaxAPI?.terminal.resize(sessionId, terminal.cols, terminal.rows);
        } catch {
          // Ignore fit errors when container has zero dimensions
        }
      };

      syncSize();

      const dataDisposable = terminal.onData((data) => {
        window.syntaxAPI?.terminal.write(sessionId, data);
      });

      terminal.attachCustomKeyEventHandler((event) => {
        if (event.type !== 'keydown') {
          return true;
        }
        // Ctrl+L clears the terminal viewport
        if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'l') {
          terminal.clear();
          return false;
        }
        return true;
      });

      const removeDataListener = window.syntaxAPI?.terminal.onData((payload) => {
        if (payload.id === sessionId) {
          terminal.write(payload.data);
        }
      });

      let rafId = 0;
      const resizeObserver = new ResizeObserver(() => {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(syncSize);
      });
      resizeObserver.observe(container);

      return () => {
        cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        removeDataListener?.();
        dataDisposable.dispose();
        terminal.dispose();
        terminalRef.current = null;
        fitAddonRef.current = null;
      };
    }, [sessionId]);

    useEffect(() => {
      if (isActive) {
        const timer = requestAnimationFrame(() => {
          try {
            fitAddonRef.current?.fit();
            if (terminalRef.current) {
              window.syntaxAPI?.terminal.resize(
                sessionId,
                terminalRef.current.cols,
                terminalRef.current.rows
              );
              terminalRef.current.focus();
            }
          } catch {
            // Ignore when hidden
          }
        });
        return () => cancelAnimationFrame(timer);
      }
    }, [isActive, sessionId]);

    return (
      <div
        ref={containerRef}
        className={`terminal-viewport ${isActive ? 'is-active' : 'is-hidden'}`}
      />
    );
  }
);
