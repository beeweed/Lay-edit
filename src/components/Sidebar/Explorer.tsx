import { useState, useCallback, useRef, useEffect } from 'react';
import { useStore } from '../../store';
import type { FileNode } from '../../types';

interface TreeNodeProps {
  node: FileNode;
  depth: number;
  onSelect: (node: FileNode) => void;
  onContextMenu: (e: React.MouseEvent, node: FileNode) => void;
  expandedPaths: Set<string>;
  onToggle: (path: string) => void;
}

function FileIcon({ name, type }: { name: string; type: string }) {
  const ext = name.split('.').pop()?.toLowerCase();
  const iconMap: Record<string, string> = {
    ts: '🔵', tsx: '⚛️', js: '🟡', jsx: '⚛️',
    json: '📋', md: '📝', css: '🎨', html: '🌐',
    py: '🐍', rs: '🦀', go: '🔷', java: '☕',
    yml: '⚙️', yaml: '⚙️', toml: '⚙️', env: '🔒',
    gitignore: '🙈', sh: '💻', bash: '💻',
  };

  if (type === 'directory') {
    return <span className="text-[#89b4fa]">📁</span>;
  }
  return <span className="text-[#6c7086]">{iconMap[ext || ''] || '📄'}</span>;
}

function ContextMenu({
  x,
  y,
  node,
  onClose,
}: {
  x: number;
  y: number;
  node: FileNode;
  onClose: () => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      className="context-menu"
      style={{ left: x, top: y }}
    >
      <div className="context-menu-item">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
        New File
      </div>
      <div className="context-menu-item">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
        New Folder
      </div>
      <div className="context-menu-separator" />
      <div className="context-menu-item">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
        Rename
      </div>
      <div className="context-menu-item">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
        Move
      </div>
      <div className="context-menu-item">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M8 17H5a2 2 0 01-2-2V5a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2h-3m-4 4l3-3m0 0l-3-3" /></svg>
        Download
      </div>
      <div className="context-menu-separator" />
      <div className="context-menu-item text-red-400 hover:text-red-300 hover:bg-red-500/10">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
        Delete
      </div>
    </div>
  );
}

function TreeNode({ node, depth, onSelect, onContextMenu, expandedPaths, onToggle }: TreeNodeProps) {
  const isExpanded = expandedPaths.has(node.path);
  const isDir = node.type === 'directory';

  const handleClick = () => {
    if (isDir) {
      onToggle(node.path);
    } else {
      onSelect(node);
    }
  };

  return (
    <div>
      <div
        className="sidebar-item group"
        style={{ paddingLeft: 8 + depth * 16 }}
        onClick={handleClick}
        onContextMenu={(e) => onContextMenu(e, node)}
      >
        <span className="w-4 text-center shrink-0">
          {isDir ? (
            <svg
              className={`w-3.5 h-3.5 text-[#6c7086] transition-transform ${isExpanded ? 'rotate-90' : ''}`}
              fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          ) : (
            <span className="text-[10px] opacity-0 group-hover:opacity-100 transition-opacity">•</span>
          )}
        </span>
        <span className="shrink-0"><FileIcon name={node.name} type={node.type} /></span>
        <span className="truncate text-xs">{node.name}</span>
      </div>
      {isDir && isExpanded && node.children?.map((child) => (
        <TreeNode
          key={child.path}
          node={child}
          depth={depth + 1}
          onSelect={onSelect}
          onContextMenu={onContextMenu}
          expandedPaths={expandedPaths}
          onToggle={onToggle}
        />
      ))}
    </div>
  );
}

const DEFAULT_FILES: FileNode[] = [
  {
    name: 'src',
    path: '/src',
    type: 'directory',
    children: [
      { name: 'index.ts', path: '/src/index.ts', type: 'file' },
      { name: 'App.ts', path: '/src/App.ts', type: 'file' },
      {
        name: 'components',
        path: '/src/components',
        type: 'directory',
        children: [],
      },
    ],
  },
  {
    name: 'public',
    path: '/public',
    type: 'directory',
    children: [],
  },
  {
    name: 'package.json',
    path: '/package.json',
    type: 'file',
  },
  {
    name: 'tsconfig.json',
    path: '/tsconfig.json',
    type: 'file',
  },
  {
    name: 'README.md',
    path: '/README.md',
    type: 'file',
  },
];

export function Explorer() {
  const files = useStore((s) => s.files);
  const openTab = useStore((s) => s.openTab);
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set(['/src']));
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; node: FileNode } | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);

  const displayFiles = files.length > 0 ? files : DEFAULT_FILES;

  const handleToggle = useCallback((path: string) => {
    setExpandedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }, []);

  const handleSelect = useCallback((node: FileNode) => {
    const ext = node.name.split('.').pop()?.toLowerCase() || '';
    const languageMap: Record<string, string> = {
      ts: 'typescript', tsx: 'typescript', js: 'javascript', jsx: 'javascript',
      json: 'json', md: 'markdown', html: 'html', css: 'css', py: 'python',
      rs: 'rust', go: 'go', yml: 'yaml', yaml: 'yaml', sh: 'shell',
      env: 'dotenv', gitignore: 'ignore',
    };

    openTab({
      id: node.path,
      path: node.path,
      name: node.name,
      content: '',
      language: languageMap[ext] || 'plaintext',
      isDirty: false,
      isModified: false,
    });
  }, [openTab]);

  const handleContextMenu = useCallback((e: React.MouseEvent, node: FileNode) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, node });
  }, []);

  return (
    <div className="h-full flex flex-col">
      <div className="panel-header flex items-center justify-between px-4 h-9 border-b border-[#1e1e2e]">
        <span>Explorer</span>
        <button
          onClick={() => {}}
          className="p-1 rounded hover:bg-[#313244] text-[#6c7086] hover:text-white transition-colors"
          title="New File"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-1">
        {displayFiles.map((node) => (
          <TreeNode
            key={node.path}
            node={node}
            depth={0}
            onSelect={handleSelect}
            onContextMenu={handleContextMenu}
            expandedPaths={expandedPaths}
            onToggle={handleToggle}
          />
        ))}
      </div>

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          node={contextMenu.node}
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  );
}
