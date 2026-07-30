import { useRef, useCallback } from 'react';
import Editor, { OnMount, BeforeMount } from '@monaco-editor/react';
import { useStore } from '../../store';

const DEFAULT_CODE: Record<string, string> = {
  typescript: `// Welcome to Lay-Edit
function greet(name: string): string {
  return \`Hello, \${name}! Welcome to the cloud editor.\`;
}

console.log(greet("Developer"));

interface EditorFeatures {
  syntaxHighlighting: boolean;
  intelliSense: boolean;
  multiTabs: boolean;
  terminal: boolean;
}

const features: EditorFeatures = {
  syntaxHighlighting: true,
  intelliSense: true,
  multiTabs: true,
  terminal: true,
};
`,
  javascript: `// Welcome to Lay-Edit
function greet(name) {
  return \`Hello, \${name}! Welcome to the cloud editor.\`;
}

console.log(greet("Developer"));
`,
  python: `# Welcome to Lay-Edit
def greet(name):
    return f"Hello, {name}! Welcome to the cloud editor."

print(greet("Developer"))

class EditorFeatures:
    syntax_highlighting = True
    intelli_sense = True
    multi_tabs = True
    terminal = True
`,
  json: `{
  "name": "lay-edit",
  "version": "1.0.0",
  "description": "Cloud Code Editor",
  "features": {
    "editor": "Monaco",
    "terminal": "Xterm.js",
    "sandbox": "Modal"
  }
}
`,
  markdown: `# Welcome to Lay-Edit

A production-quality cloud code editor.

## Features

- Monaco Editor with full IntelliSense
- Xterm.js terminal with real PTY
- Modal Sandbox integration
- Multi-tab editing
- File explorer

## Getting Started

1. Create a new workspace
2. Configure Modal API credentials in Settings
3. Create a sandbox
4. Start coding!
`,
};

export function MonacoEditor() {
  const activeTabId = useStore((s) => s.activeTabId);
  const openTabs = useStore((s) => s.openTabs);
  const updateTabContent = useStore((s) => s.updateTabContent);
  const theme = useStore((s) => s.theme);
  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);

  const activeTab = openTabs.find((t) => t.id === activeTabId);

  const handleBeforeMount: BeforeMount = useCallback((monaco) => {
    monacoRef.current = monaco;

    monaco.editor.defineTheme('layedit-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6c7086', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'cba6f7' },
        { token: 'string', foreground: 'a6e3a1' },
        { token: 'number', foreground: 'fab387' },
        { token: 'type', foreground: '89b4fa' },
        { token: 'function', foreground: '89b4fa' },
        { token: 'variable', foreground: 'cdd6f4' },
        { token: 'constant', foreground: 'fab387' },
        { token: 'operator', foreground: '89dceb' },
      ],
      colors: {
        'editor.background': '#1e1e2e',
        'editor.foreground': '#cdd6f4',
        'editor.lineHighlightBackground': '#31324455',
        'editor.selectionBackground': '#585b7055',
        'editor.inactiveSelectionBackground': '#45475a55',
        'editorCursor.foreground': '#f5e0dc',
        'editorWhitespace.foreground': '#45475a',
        'editorIndentGuide.background': '#313244',
        'editorIndentGuide.activeBackground': '#45475a',
        'editorLineNumber.foreground': '#585b70',
        'editorLineNumber.activeForeground': '#6c7086',
        'editorBracketMatch.background': '#45475a',
        'editorBracketMatch.border': '#89b4fa',
        'editorGutter.background': '#1e1e2e',
        'editorWidget.background': '#181825',
        'editorWidget.border': '#313244',
        'input.background': '#1e1e2e',
        'input.border': '#313244',
        'input.foreground': '#cdd6f4',
        'list.hoverBackground': '#313244',
        'list.activeSelectionBackground': '#45475a',
        'list.inactiveSelectionBackground': '#313244',
        'minimap.background': '#1e1e2e',
      },
    });
  }, []);

  const handleMount: OnMount = useCallback((editor, monaco) => {
    editorRef.current = editor;

    editor.onDidChangeModelContent(() => {
      if (activeTab) {
        const value = editor.getValue();
        updateTabContent(activeTab.id, value);
      }
    });
  }, [activeTab, updateTabContent]);

  if (!activeTab) {
    return null;
  }

  const language = activeTab.language || 'plaintext';
  const fileContent = activeTab.content || DEFAULT_CODE[language] || '';

  return (
    <div className="h-full w-full">
      <Editor
        key={activeTab.id}
        height="100%"
        language={language}
        value={fileContent}
        theme={theme === 'dark' ? 'layedit-dark' : 'light'}
        beforeMount={handleBeforeMount}
        onMount={handleMount}
        options={{
          fontSize: 13,
          fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
          fontLigatures: true,
          minimap: { enabled: true, scale: 1.5 },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          wordWrap: 'off',
          lineNumbers: 'on',
          renderWhitespace: 'selection',
          bracketPairColorization: { enabled: true },
          guides: { bracketPairs: true, indentation: true },
          smoothScrolling: true,
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          folding: true,
          foldingHighlight: true,
          foldingStrategy: 'indentation',
          suggestOnTriggerCharacters: true,
          quickSuggestions: true,
          formatOnPaste: true,
          autoIndent: 'full',
          renderLineHighlight: 'all',
          selectionHighlight: true,
          occurrencesHighlight: 'singleFile',
          renderControlCharacters: true,
          find: { addExtraSpaceOnTop: false },
          padding: { top: 8 },
        }}
      />
    </div>
  );
}
