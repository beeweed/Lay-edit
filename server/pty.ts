import { spawn, IPty } from 'node-pty';
import path from 'path';
import os from 'os';
import { v4 as uuid } from 'uuid';

interface PTYOptions {
  shellPath?: string;
  cwd?: string;
  env?: Record<string, string>;
}

interface PTYEvent {
  type: 'data' | 'exit' | 'error';
  content?: string;
  exitCode?: number;
}

export type PTYDataCallback = (event: PTYEvent) => void;

export class PTYSession {
  public id: string;
  public pid: number;
  private pty: IPty;
  private onData: PTYDataCallback | null = null;
  private buffer: string[] = [];

  constructor(options: PTYOptions = {}) {
    this.id = uuid();
    const shell = options.shellPath || process.env.SHELL || '/bin/bash';
    const cwd = options.cwd || process.cwd();
    const env = {
      ...Object.fromEntries(
        Object.entries(process.env).filter(([k]) => !k.startsWith('npm_'))
      ),
      TERM: 'xterm-256color',
      COLORTERM: 'truecolor',
      LANG: 'en_US.UTF-8',
      LC_ALL: 'en_US.UTF-8',
      ...options.env,
    };

    this.pty = spawn(shell, [], {
      name: 'xterm-256color',
      cols: 80,
      rows: 24,
      cwd,
      env: env as { [key: string]: string },
    });

    this.pid = this.pty.pid;

    this.pty.onData((data: string) => {
      this.buffer.push(data);
      if (this.onData) {
        this.onData({ type: 'data', content: data });
      }
    });

    this.pty.onExit(({ exitCode }) => {
      if (this.onData) {
        this.onData({ type: 'exit', exitCode });
      }
    });
  }

  setCallback(callback: PTYDataCallback): void {
    this.onData = callback;
    while (this.buffer.length > 0) {
      const data = this.buffer.shift();
      if (data) {
        callback({ type: 'data', content: data });
      }
    }
  }

  write(data: string): void {
    try {
      this.pty.write(data);
    } catch (err) {
      if (this.onData) {
        this.onData({ type: 'error', content: `PTY write error: ${err}` });
      }
    }
  }

  resize(cols: number, rows: number): void {
    try {
      this.pty.resize(cols, rows);
    } catch (err) {
      console.error('PTY resize error:', err);
    }
  }

  kill(): void {
    try {
      this.pty.kill();
    } catch {
    }
  }

  get isAlive(): boolean {
    try {
      return !this.pty.process?.includes('closed');
    } catch {
      return false;
    }
  }
}

export class PTYManager {
  private sessions: Map<string, PTYSession> = new Map();

  createSession(options?: PTYOptions): PTYSession {
    const session = new PTYSession(options);
    this.sessions.set(session.id, session);
    return session;
  }

  getSession(id: string): PTYSession | undefined {
    return this.sessions.get(id);
  }

  destroySession(id: string): void {
    const session = this.sessions.get(id);
    if (session) {
      session.kill();
      this.sessions.delete(id);
    }
  }

  destroyAll(): void {
    for (const [id, session] of this.sessions) {
      session.kill();
    }
    this.sessions.clear();
  }
}

export const ptyManager = new PTYManager();
