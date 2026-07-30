export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileNode[];
  size?: number;
  modifiedAt?: string;
}

export interface EditorTab {
  id: string;
  path: string;
  name: string;
  content?: string;
  language?: string;
  isDirty: boolean;
  isModified: boolean;
}

export interface Workspace {
  id: string;
  name: string;
  sandboxId?: string;
  createdAt: string;
  lastOpened: string;
}

export interface TerminalSession {
  id: string;
  workspaceId: string;
}

export interface Message {
  type: 'stdout' | 'stderr' | 'data' | 'resize' | 'error' | 'connected' | 'heartbeat' | 'ack';
  payload?: any;
}

export interface FileChange {
  type: 'created' | 'modified' | 'deleted' | 'renamed';
  path: string;
  newPath?: string;
}

export type PanelId = 'explorer' | 'search' | 'settings';
export type TerminalPanelPosition = 'bottom' | 'right';

export interface LayoutState {
  sidebarOpen: boolean;
  sidebarWidth: number;
  terminalHeight: number;
  terminalOpen: boolean;
  activePanel: PanelId;
  rightPanelOpen: boolean;
  rightPanelWidth: number;
}
