import { useStore } from '../../store';

export function EditorTabs() {
  const openTabs = useStore((s) => s.openTabs);
  const activeTabId = useStore((s) => s.activeTabId);
  const setActiveTab = useStore((s) => s.setActiveTab);
  const closeTab = useStore((s) => s.closeTab);

  if (openTabs.length === 0) return null;

  return (
    <div className="flex items-center h-9 bg-[#181825] overflow-x-auto border-b border-[#1e1e2e] shrink-0">
      {openTabs.map((tab) => (
        <div
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={`tab group ${activeTabId === tab.id ? 'tab-active' : ''}`}
        >
          <span className="truncate max-w-[120px]">{tab.name}</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              closeTab(tab.id);
            }}
            className="ml-1 p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-[#45475a] transition-all"
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          {tab.isDirty && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#6c7086] ml-1" />
          )}
        </div>
      ))}
    </div>
  );
}
