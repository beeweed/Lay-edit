import { create } from 'zustand';
import type { FileNode, EditorTab, Workspace, LayoutState } from '../types';

interface AppState {
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
  files: FileNode[];
  openTabs: EditorTab[];
  activeTabId: string | null;
  layout: LayoutState;
  theme: 'dark' | 'light';
  modalTokenId: string;
  modalTokenSecret: string;
  sandboxId: string | null;
  sandboxStatus: string | null;
  isConnected: boolean;
  isSandboxReady: boolean;
  ws: WebSocket | null;
  fileTree: Record<string, FileNode[]>;

  setWorkspaces: (workspaces: Workspace[]) => void;
  setActiveWorkspace: (id: string | null) => void;
  addWorkspace: (workspace: Workspace) => void;
  removeWorkspace: (id: string) => void;
  setFiles: (files: FileNode[]) => void;
  setFileTree: (path: string, files: FileNode[]) => void;
  openTab: (tab: EditorTab) => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string | null) => void;
  updateTabContent: (id: string, content: string) => void;
  setTabDirty: (id: string, isDirty: boolean) => void;
  updateLayout: (updates: Partial<LayoutState>) => void;
  setTheme: (theme: 'dark' | 'light') => void;
  setModalCredentials: (tokenId: string, tokenSecret: string) => void;
  setSandboxId: (id: string | null) => void;
  setSandboxStatus: (status: string | null) => void;
  setConnected: (connected: boolean) => void;
  setSandboxReady: (ready: boolean) => void;
  setWs: (ws: WebSocket | null) => void;
}

export const useStore = create<AppState>((set) => ({
  workspaces: [],
  activeWorkspaceId: null,
  files: [],
  openTabs: [],
  activeTabId: null,
  layout: {
    sidebarOpen: true,
    sidebarWidth: 260,
    terminalHeight: 250,
    terminalOpen: true,
    activePanel: 'explorer',
    rightPanelOpen: false,
    rightPanelWidth: 300,
  },
  theme: 'dark',
  modalTokenId: '',
  modalTokenSecret: '',
  sandboxId: null,
  sandboxStatus: null,
  isConnected: false,
  isSandboxReady: false,
  ws: null,
  fileTree: {},

  setWorkspaces: (workspaces) => set({ workspaces }),
  setActiveWorkspace: (id) => set({ activeWorkspaceId: id }),
  addWorkspace: (workspace) =>
    set((state) => ({ workspaces: [...state.workspaces, workspace] })),
  removeWorkspace: (id) =>
    set((state) => ({
      workspaces: state.workspaces.filter((w) => w.id !== id),
      activeWorkspaceId: state.activeWorkspaceId === id ? null : state.activeWorkspaceId,
    })),
  setFiles: (files) => set({ files }),
  setFileTree: (path, files) =>
    set((state) => ({
      fileTree: { ...state.fileTree, [path]: files },
    })),
  openTab: (tab) =>
    set((state) => {
      const existing = state.openTabs.find((t) => t.id === tab.id || t.path === tab.path);
      if (existing) {
        return { activeTabId: existing.id };
      }
      return {
        openTabs: [...state.openTabs, tab],
        activeTabId: tab.id,
      };
    }),
  closeTab: (id) =>
    set((state) => {
      const tabs = state.openTabs.filter((t) => t.id !== id);
      let activeId = state.activeTabId;
      if (activeId === id) {
        const idx = state.openTabs.findIndex((t) => t.id === id);
        activeId = tabs[Math.min(idx, tabs.length - 1)]?.id || null;
      }
      return { openTabs: tabs, activeTabId: activeId };
    }),
  setActiveTab: (id) => set({ activeTabId: id }),
  updateTabContent: (id, content) =>
    set((state) => ({
      openTabs: state.openTabs.map((t) =>
        t.id === id ? { ...t, content, isDirty: true } : t
      ),
    })),
  setTabDirty: (id, isDirty) =>
    set((state) => ({
      openTabs: state.openTabs.map((t) =>
        t.id === id ? { ...t, isDirty } : t
      ),
    })),
  updateLayout: (updates) =>
    set((state) => ({
      layout: { ...state.layout, ...updates },
    })),
  setTheme: (theme) => set({ theme }),
  setModalCredentials: (tokenId, tokenSecret) =>
    set({ modalTokenId: tokenId, modalTokenSecret: tokenSecret }),
  setSandboxId: (id) => set({ sandboxId: id }),
  setSandboxStatus: (status) => set({ sandboxStatus: status }),
  setConnected: (connected) => set({ isConnected: connected }),
  setSandboxReady: (ready) => set({ isSandboxReady: ready }),
  setWs: (ws) => set({ ws }),
}));
