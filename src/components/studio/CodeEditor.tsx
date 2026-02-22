import React from 'react';
import Editor, { OnMount } from '@monaco-editor/react';
import { useTheme } from '@/hooks/use-theme';
import { Loader2 } from 'lucide-react';
interface CodeEditorProps {
  code: string;
  onChange: (value: string | undefined) => void;
  readOnly?: boolean;
}
export function CodeEditor({ code, onChange, readOnly = false }: CodeEditorProps) {
  const { isDark } = useTheme();
  const handleEditorDidMount: OnMount = (editor, monaco) => {
    // Configure editor settings
    editor.updateOptions({
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      fontSize: 14,
      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
      fontLigatures: true,
      wordWrap: 'on',
      padding: { top: 16, bottom: 16 },
      lineNumbers: 'on',
      renderLineHighlight: 'all',
      smoothScrolling: true,
      cursorBlinking: 'smooth',
      cursorSmoothCaretAnimation: 'on',
    });
    // Define a custom theme that matches our app
    monaco.editor.defineTheme('lumina-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#020817', // slate-950
        'editor.lineHighlightBackground': '#1e293b', // slate-800
      }
    });
    monaco.editor.defineTheme('lumina-light', {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#ffffff',
        'editor.lineHighlightBackground': '#f1f5f9', // slate-100
      }
    });
  };
  return (
    <div className="h-full w-full relative group">
      <Editor
        height="100%"
        defaultLanguage="javascript"
        language="javascript"
        value={code}
        onChange={onChange}
        theme={isDark ? 'lumina-dark' : 'lumina-light'}
        onMount={handleEditorDidMount}
        options={{
          readOnly,
          tabSize: 2,
          formatOnPaste: true,
          formatOnType: true,
        }}
        loading={
          <div className="flex items-center justify-center h-full text-muted-foreground gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading Editor...</span>
          </div>
        }
      />
    </div>
  );
}