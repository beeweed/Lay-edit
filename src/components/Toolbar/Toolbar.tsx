import { useStore } from '../../store';
import type { PanelId } from '../../types';

interface ToolbarProps {
  onTogglePanel: (panel: PanelId) => void;
}

export function Toolbar({ onTogglePanel }: ToolbarProps) {
  const layout = useStore((s) => s.layout);
  const updateLayout = useStore((s) => s.updateLayout);
  const isConnected = useStore((s) => s.isConnected);
  const isSandboxReady = useStore((s) => s.isSandboxReady);
  const activeTabId = useStore((s) => s.activeTabId);
  const openTabs = useStore((s) => s.openTabs);
  const updateTabContent = useStore((s) => s.updateTabContent);

  const activeTab = openTabs.find((t) => t.id === activeTabId);

  const panels: { id: PanelId; label: string; icon: string }[] = [
    { id: 'explorer', label: 'Explorer', icon: 'files' },
    { id: 'search', label: 'Search', icon: 'search' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ];

  return (
    <div className="flex items-center h-10 px-3 bg-[#13131f] border-b border-[#1e1e2e] gap-2 shrink-0 select-none">
      <div className="flex items-center gap-1.5">
        <div className="flex items-center gap-1.5 px-2 py-1">
          <svg className="w-4 h-4 text-accent-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
          </svg>
          <span className="text-xs font-semibold text-white/80 tracking-tight">Lay-Edit</span>
        </div>
        <div className="w-px h-5 bg-[#313244]" />
      </div>

      <div className="flex items-center gap-0.5">
        {panels.map((panel) => (
          <button
            key={panel.id}
            onClick={() => onTogglePanel(panel.id)}
            className={`p-1.5 rounded-md transition-colors ${
              layout.activePanel === panel.id && layout.sidebarOpen
                ? 'text-white bg-[#313244]'
                : 'text-[#6c7086] hover:text-white hover:bg-[#313244]/50'
            }`}
            title={panel.label}
          >
            {panel.icon === 'files' ? (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
              </svg>
            ) : panel.icon === 'search' ? (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            )}
          </button>
        ))}
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-2 text-xs text-[#6c7086]">
        {activeTab && (
          <>
            <span className="truncate max-w-[200px]">{activeTab.path}</span>
            <div className="w-px h-4 bg-[#313244]" />
          </>
        )}
        <div className="flex items-center gap-1.5">
          <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? (isSandboxReady ? 'bg-green-500' : 'bg-yellow-500') : 'bg-red-500'}`} />
          <span className="text-[10px]">
            {isConnected ? (isSandboxReady ? 'Sandbox Ready' : 'Connected') : 'Disconnected'}
          </span>
        </div>
      </div>

      <div className="w-px h-5 bg-[#313244] mx-1" />

      <button
        onClick={() => updateLayout({ terminalOpen: !layout.terminalOpen })}
        className={`p-1.5 rounded-md transition-colors ${
          layout.terminalOpen ? 'text-white bg-[#313244]' : 'text-[#6c7086] hover:text-white hover:bg-[#313244]/50'
        }`}
        title="Toggle Terminal"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </button>
    </div>
  );
}
