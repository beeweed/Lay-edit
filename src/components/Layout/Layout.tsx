import { useState, useCallback, useRef, useEffect } from 'react';
import { useStore } from '../../store';
import { Sidebar } from '../Sidebar/Sidebar';
import { MonacoEditor } from '../Editor/MonacoEditor';
import { EditorTabs } from '../Editor/EditorTabs';
import { TerminalPanel } from '../Terminal/Terminal';
import { Toolbar } from '../Toolbar/Toolbar';
import type { PanelId } from '../../types';

export function Layout() {
  const layout = useStore((s) => s.layout);
  const updateLayout = useStore((s) => s.updateLayout);
  const openTabs = useStore((s) => s.openTabs);
  const files = useStore((s) => s.files);

  const [dragging, setDragging] = useState<'sidebar' | 'terminal' | null>(null);
  const layoutRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = useCallback((type: 'sidebar' | 'terminal') => {
    setDragging(type);
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!dragging) return;
    if (dragging === 'sidebar') {
      const newWidth = Math.max(180, Math.min(500, e.clientX));
      updateLayout({ sidebarWidth: newWidth });
    } else if (dragging === 'terminal') {
      if (layoutRef.current) {
        const rect = layoutRef.current.getBoundingClientRect();
        const newHeight = Math.max(80, Math.min(rect.height - 100, rect.bottom - e.clientY));
        updateLayout({ terminalHeight: newHeight });
      }
    }
  }, [dragging, updateLayout]);

  const handleMouseUp = useCallback(() => {
    setDragging(null);
  }, []);

  useEffect(() => {
    if (dragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [dragging, handleMouseMove, handleMouseUp]);

  const togglePanel = useCallback((panel: PanelId) => {
    const current = layout.activePanel;
    if (current === panel) {
      updateLayout({ sidebarOpen: !layout.sidebarOpen });
    } else {
      updateLayout({ sidebarOpen: true, activePanel: panel });
    }
  }, [layout, updateLayout]);

  return (
    <div ref={layoutRef} className="flex flex-col h-screen bg-[#11111b] overflow-hidden">
      <Toolbar onTogglePanel={togglePanel} />

      <div className="flex flex-1 overflow-hidden">
        {layout.sidebarOpen && (
          <>
            <Sidebar />
            <div
              className="w-[3px] bg-[#1e1e2e] hover:bg-accent-500/50 cursor-col-resize transition-colors shrink-0 relative group"
              onMouseDown={() => handleMouseDown('sidebar')}
            >
              <div className="absolute inset-y-0 -left-1 -right-1" />
            </div>
          </>
        )}

        <div className="flex flex-col flex-1 min-w-0">
          <EditorTabs />
          <div className="flex-1 min-h-0">
            {openTabs.length > 0 ? (
              <MonacoEditor />
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <svg className="w-16 h-16 mx-auto mb-4 text-surface-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                  </svg>
                  <p className="text-surface-500 text-sm">Select a file from the explorer to start editing</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {layout.terminalOpen && (
        <>
          <div
            className="h-[3px] bg-[#1e1e2e] hover:bg-accent-500/50 cursor-row-resize transition-colors shrink-0 relative group"
            onMouseDown={() => handleMouseDown('terminal')}
          >
            <div className="absolute -top-1 -bottom-1 inset-x-0" />
          </div>
          <div style={{ height: layout.terminalHeight }} className="shrink-0">
            <TerminalPanel />
          </div>
        </>
      )}
    </div>
  );
}
