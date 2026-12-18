import { defineConfig } from 'vite'

export default defineConfig({
  // Pre-bundle document tools during development. Otherwise the
  // first export can trigger Vite's dependency discovery reload.
  optimizeDeps: { include: ['@pdf-lib/fontkit', 'pdf-lib', 'fflate', 'docx', 'pdfjs-dist'] },
  build: { rolldownOptions: { input: { home: 'index.html', editor: 'editor/index.html' } } },
  server: { watch: { ignored: ['**/tmp/**', '**/test-results/**', '**/site/**'] } },
})
