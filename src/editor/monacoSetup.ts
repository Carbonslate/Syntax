let initialized = false;

/** Configures Monaco Editor web workers for Vite bundling. */
export function setupMonacoEnvironment(): void {
  if (initialized) {
    return;
  }

  self.MonacoEnvironment = {
    getWorker(_workerId: string, label: string): Worker {
      switch (label) {
        case 'json':
          return new Worker(
            new URL('../../node_modules/monaco-editor/esm/vs/language/json/json.worker.js', import.meta.url),
            { type: 'module' }
          );
        case 'css':
        case 'scss':
        case 'less':
          return new Worker(
            new URL('../../node_modules/monaco-editor/esm/vs/language/css/css.worker.js', import.meta.url),
            { type: 'module' }
          );
        case 'html':
        case 'handlebars':
        case 'razor':
          return new Worker(
            new URL('../../node_modules/monaco-editor/esm/vs/language/html/html.worker.js', import.meta.url),
            { type: 'module' }
          );
        case 'typescript':
        case 'javascript':
          return new Worker(
            new URL('../../node_modules/monaco-editor/esm/vs/language/typescript/ts.worker.js', import.meta.url),
            { type: 'module' }
          );
        default:
          return new Worker(
            new URL('../../node_modules/monaco-editor/esm/vs/editor/editor.worker.js', import.meta.url),
            { type: 'module' }
          );
      }
    },
  };

  initialized = true;
}
