import { v4 as uuid } from 'uuid';
import type { PTYManager } from './pty.js';

interface WorkspaceState {
  id: string;
  name: string;
  sandboxId?: string;
  modalTokenId?: string;
  modalTokenSecret?: string;
  ptySessionId?: string;
  createdAt: string;
  lastOpened: string;
  openFiles: string[];
  activeFile?: string;
  cursorPosition?: { lineNumber: number; column: number };
  scrollPosition?: { scrollTop: number; scrollLeft: number };
  sidebarOpen: boolean;
  sidebarWidth: number;
  terminalHeight: number;
  terminalOpen: boolean;
  activePanel: string;
  layout: Record<string, any>;
  theme: string;
  terminalHistory: string[];
}

export class WorkspaceManager {
  private workspaces: Map<string, WorkspaceState> = new Map();
  private ptyManager: PTYManager;

  constructor(ptyManager: PTYManager) {
    this.ptyManager = ptyManager;
  }

  createWorkspace(name: string = 'Untitled'): WorkspaceState {
    const id = uuid();
    const workspace: WorkspaceState = {
      id,
      name,
      createdAt: new Date().toISOString(),
      lastOpened: new Date().toISOString(),
      openFiles: [],
      sidebarOpen: true,
      sidebarWidth: 260,
      terminalHeight: 200,
      terminalOpen: true,
      activePanel: 'explorer',
      layout: {},
      theme: 'dark',
      terminalHistory: [],
    };
    this.workspaces.set(id, workspace);
    return workspace;
  }

  getWorkspace(id: string): WorkspaceState | undefined {
    const ws = this.workspaces.get(id);
    if (ws) {
      ws.lastOpened = new Date().toISOString();
    }
    return ws;
  }

  deleteWorkspace(id: string): void {
    const ws = this.workspaces.get(id);
    if (ws?.ptySessionId) {
      this.ptyManager.destroySession(ws.ptySessionId);
    }
    this.workspaces.delete(id);
  }

  updateWorkspace(id: string, updates: Partial<WorkspaceState>): WorkspaceState | undefined {
    const ws = this.workspaces.get(id);
    if (ws) {
      Object.assign(ws, updates);
    }
    return ws;
  }

  setSandbox(id: string, sandboxId: string, tokenId?: string, tokenSecret?: string): void {
    const ws = this.workspaces.get(id);
    if (ws) {
      ws.sandboxId = sandboxId;
      ws.modalTokenId = tokenId;
      ws.modalTokenSecret = tokenSecret;
    }
  }

  setPTYSession(id: string, ptySessionId: string): void {
    const ws = this.workspaces.get(id);
    if (ws) {
      ws.ptySessionId = ptySessionId;
    }
  }

  getAllWorkspaces(): WorkspaceState[] {
    return Array.from(this.workspaces.values());
  }

  getWorkspacesJson(): string {
    return JSON.stringify(Array.from(this.workspaces.entries()).map(([_, ws]) => ({
      id: ws.id,
      name: ws.name,
      sandboxId: ws.sandboxId,
      createdAt: ws.createdAt,
      lastOpened: ws.lastOpened,
    })));
  }
}

export function createWorkspaceManager(ptyManager: PTYManager): WorkspaceManager {
  return new WorkspaceManager(ptyManager);
}
