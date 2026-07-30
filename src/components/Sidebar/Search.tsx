import { useState, useCallback } from 'react';

export function Search() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{ path: string; line: number; content: string }[]>([]);
  const [searching, setSearching] = useState(false);

  const handleSearch = useCallback(() => {
    if (!query.trim()) return;
    setSearching(true);
    setTimeout(() => {
      setSearching(false);
    }, 500);
  }, [query]);

  return (
    <div className="h-full flex flex-col">
      <div className="panel-header border-b border-[#1e1e2e] h-9 flex items-center px-4">
        <span>Search</span>
      </div>

      <div className="p-3">
        <div className="relative">
          <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#6c7086]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Search files..."
            className="input pl-8 text-xs"
          />
        </div>

        <div className="mt-2 flex items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs text-[#6c7086] cursor-pointer">
            <input type="checkbox" className="rounded border-[#45475a] bg-[#1e1e2e] text-accent-500 focus:ring-accent-500/50" />
            Match case
          </label>
          <label className="flex items-center gap-1.5 text-xs text-[#6c7086] cursor-pointer">
            <input type="checkbox" className="rounded border-[#45475a] bg-[#1e1e2e] text-accent-500 focus:ring-accent-500/50" />
            Whole word
          </label>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {searching ? (
          <div className="flex items-center justify-center py-8">
            <div className="w-4 h-4 border-2 border-[#45475a] border-t-accent-500 rounded-full animate-spin" />
          </div>
        ) : results.length > 0 ? (
          results.map((r, i) => (
            <div key={i} className="sidebar-item text-xs">
              <span className="text-accent-500">{r.path}</span>
              <span className="text-[#6c7086]">:{r.line}</span>
            </div>
          ))
        ) : query ? (
          <div className="text-center py-8 text-xs text-[#6c7086]">
            No results found
          </div>
        ) : (
          <div className="text-center py-8 text-xs text-[#6c7086]">
            Type to search across files
          </div>
        )}
      </div>
    </div>
  );
}
