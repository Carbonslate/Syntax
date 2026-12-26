import { useEffect, useRef } from 'react';
import * as monaco from 'monaco-editor';
import { setupMonacoEnvironment } from '../editor/monacoSetup';
import type { AppSettings } from '../types/electron';

interface MonacoEditorProps {
  value: string;
  language?: string;
  filePath?: string | null;
  editorSettings?: AppSettings['editor'];
  onChange?: (content: string) => void;
  onSave?: (content: string) => void;
}

setupMonacoEnvironment();

export function MonacoEditor({
  value,
  language = 'typescript',
  filePath,
  editorSettings,
  onChange,
  onSave,
}: MonacoEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const editor = monaco.editor.create(container, {
      value,
      language,
      theme: 'vs-dark',
      automaticLayout: true,
      minimap: { enabled: editorSettings?.minimap ?? false },
      fontSize: editorSettings?.fontSize ?? 14,
      tabSize: editorSettings?.tabSize ?? 2,
      wordWrap: editorSettings?.wordWrap ?? 'off',
      lineNumbers: editorSettings?.lineNumbers ?? 'on',
      fontFamily: editorSettings?.fontFamily,
      scrollBeyondLastLine: false,
    });

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      onSaveRef.current?.(editor.getValue());
    });

    const changeDisposable = editor.onDidChangeModelContent(() => {
      onChangeRef.current?.(editor.getValue());
    });

    const handleTriggerCommandPalette = () => {
      editor.focus();
      editor.trigger('keyboard', 'editor.action.quickCommand', null);
    };
    window.addEventListener('syntax:command-palette', handleTriggerCommandPalette);

    editorRef.current = editor;

    return () => {
      window.removeEventListener('syntax:command-palette', handleTriggerCommandPalette);
      changeDisposable.dispose();
      editor.dispose();
      editorRef.current = null;
    };
  }, []);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) {
      return;
    }
    const model = editor.getModel();
    if (model) {
      if (model.getValue() !== value) {
        model.setValue(value);
      }
      monaco.editor.setModelLanguage(model, language);
    }
  }, [value, language, filePath]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || !editorSettings) {
      return;
    }
    editor.updateOptions({
      fontSize: editorSettings.fontSize,
      tabSize: editorSettings.tabSize,
      wordWrap: editorSettings.wordWrap,
      minimap: { enabled: editorSettings.minimap },
      lineNumbers: editorSettings.lineNumbers,
      fontFamily: editorSettings.fontFamily,
    });
  }, [editorSettings]);

  return <div ref={containerRef} className="editor-container" />;
}
