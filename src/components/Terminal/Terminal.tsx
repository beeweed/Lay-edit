import { useEffect, useRef, useState, useCallback } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { SearchAddon } from 'xterm-addon-search';
import { WebLinksAddon } from 'xterm-addon-web-links';
import { Unicode11Addon } from 'xterm-addon-unicode11';
import { useStore } from '../../store';

import 'xterm/css/xterm.css';

export function TerminalPanel() {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const searchAddonRef = useRef<SearchAddon | null>(null);
  const ptySessionIdRef = useRef<string | null>(null);
  const ws = useStore((s) => s.ws);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!terminalRef.current || xtermRef.current) return;

    const term = new Terminal({
      cursorBlink: true,
      cursorStyle: 'block',
      fontSize: 13,
      fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
      fontWeight: 400,
      fontWeightBold: 600,
      allowProposedApi: true,
      allowTransparency: true,
      cols: 80,
      rows: 20,
      scrollback: 5000,
      theme: {
        background: '#1e1e2e',
        foreground: '#cdd6f4',
        cursor: '#f5e0dc',
        cursorAccent: '#1e1e2e',
        selectionBackground: '#585b7055',
        black: '#45475a',
        red: '#f38ba8',
        green: '#a6e3a1',
        yellow: '#f9e2af',
        blue: '#89b4fa',
        magenta: '#cba6f7',
        cyan: '#89dceb',
        white: '#cdd6f4',
        brightBlack: '#585b70',
        brightRed: '#f38ba8',
        brightGreen: '#a6e3a1',
        brightYellow: '#f9e2af',
        brightBlue: '#89b4fa',
        brightMagenta: '#cba6f7',
        brightCyan: '#89dceb',
        brightWhite: '#cdd6f4',
      },
    });

    const fitAddon = new FitAddon();
    const searchAddon = new SearchAddon();
    const webLinksAddon = new WebLinksAddon();
    const unicodeAddon = new Unicode11Addon();

    term.loadAddon(fitAddon);
    term.loadAddon(searchAddon);
    term.loadAddon(webLinksAddon);
    term.loadAddon(unicodeAddon);

    term.open(terminalRef.current);
    fitAddon.fit();
    term.focus();

    xtermRef.current = term;
    fitAddonRef.current = fitAddon;
    searchAddonRef.current = searchAddon;

    term.onData((data) => {
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: 'pty_input',
          payload: { data, sessionId: ptySessionIdRef.current },
        }));
      }
    });

    const handleWsMessage = (event: MessageEvent) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'pty_output' && msg.payload?.event?.type === 'data') {
          term.write(msg.payload.event.content);
        } else if (msg.type === 'pty_created') {
          ptySessionIdRef.current = msg.payload.sessionId;
        }
      } catch {}
    };

    if (ws) {
      ws.addEventListener('message', handleWsMessage);
    }

    const resizeObserver = new ResizeObserver(() => {
      try {
        fitAddon.fit();
      } catch {}
    });

    if (terminalRef.current) {
      resizeObserver.observe(terminalRef.current);
    }

    return () => {
      resizeObserver.disconnect();
      if (ws) {
        ws.removeEventListener('message', handleWsMessage);
      }
      term.dispose();
      xtermRef.current = null;
    };
  }, [ws, terminalRef.current]);

  useEffect(() => {
    if (!xtermRef.current) return;
    const term = xtermRef.current;

    if (ws?.readyState === WebSocket.OPEN && !ptySessionIdRef.current) {
      ws.send(JSON.stringify({ type: 'create_pty' }));
    }

    const handleMessage = (event: MessageEvent) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'pty_output' && msg.payload?.event?.type === 'data') {
          term.write(msg.payload.event.content);
        } else if (msg.type === 'pty_created') {
          ptySessionIdRef.current = msg.payload.sessionId;
        }
      } catch {}
    };

    ws?.addEventListener('message', handleMessage);
    return () => ws?.removeEventListener('message', handleMessage);
  }, [ws]);

  const handleFit = useCallback(() => {
    try { fitAddonRef.current?.fit(); } catch {}
  }, []);

  const handleClear = useCallback(() => {
    xtermRef.current?.clear();
  }, []);

  const handleSearchToggle = useCallback(() => {
    setShowSearch((p) => !p);
  }, []);

  const handleSearch = useCallback(() => {
    if (searchQuery) {
      searchAddonRef.current?.findNext(searchQuery);
    }
  }, [searchQuery]);

  return (
    <div className="h-full flex flex-col bg-[#1e1e2e]">
      <div className="flex items-center justify-between px-3 h-8 bg-[#181825] border-b border-[#1e1e2e] shrink-0">
        <div className="flex items-center gap-2">
          <svg className="w-3.5 h-3.5 text-[#6c7086]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span className="text-xs font-medium text-[#6c7086]">TERMINAL</span>
        </div>
        <div className="flex items-center gap-1">
          {showSearch && (
            <div className="flex items-center gap-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Search..."
                className="w-24 px-2 py-0.5 text-[10px] bg-[#1e1e2e] border border-[#313244] rounded text-white placeholder-[#585b70] focus:outline-none focus:border-accent-500"
                autoFocus
              />
              <button onClick={() => searchAddonRef.current?.findPrevious(searchQuery)} className="p-0.5 rounded hover:bg-[#313244] text-[#6c7086] hover:text-white">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
              </button>
              <button onClick={() => searchAddonRef.current?.findNext(searchQuery)} className="p-0.5 rounded hover:bg-[#313244] text-[#6c7086] hover:text-white">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
              </button>
            </div>
          )}
          <button onClick={handleSearchToggle} className="p-1 rounded hover:bg-[#313244] text-[#6c7086] hover:text-white" title="Search">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </button>
          <button onClick={handleClear} className="p-1 rounded hover:bg-[#313244] text-[#6c7086] hover:text-white" title="Clear">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        </div>
      </div>
      <div ref={terminalRef} className="flex-1 min-h-0" />
    </div>
  );
}
