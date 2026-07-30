import { useStore } from '../../store';
import { Explorer } from './Explorer';
import { Search } from './Search';
import { Settings } from './Settings';

export function Sidebar() {
  const activePanel = useStore((s) => s.layout.activePanel);
  const sidebarWidth = useStore((s) => s.layout.sidebarWidth);

  return (
    <div style={{ width: sidebarWidth }} className="bg-[#181825] flex flex-col overflow-hidden shrink-0 border-r border-[#1e1e2e]">
      <div className="flex-1 overflow-hidden">
        {activePanel === 'explorer' && <Explorer />}
        {activePanel === 'search' && <Search />}
        {activePanel === 'settings' && <Settings />}
      </div>
    </div>
  );
}
