import { defineConfig, normalizePath } from 'vite'
import { editorIconSheet } from './src/editor-icons.ts'

export default defineConfig({
  // These two routes share one application shell, including the file dialogs
  // and the session that must finish saving before the user changes views.
  plugins: [
    {
      name: 'dashboard-entry',
      enforce: 'post',
      transformIndexHtml(_html, { filename }) {
        if (!normalizePath(filename).endsWith('/editor/index.html')) return
        return [
          { tag: 'template', attrs: { id: 'editor-icons' }, children: editorIconSheet(), injectTo: 'body' },
        ]
      },
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          req.url = req.url?.replace(/^\/dashboard(?:\/(?:index\.html)?)?(?=\?|$)/, '/editor/')
          next()
        })
      },
      generateBundle(_, bundle) {
        const editor = bundle['editor/index.html']
        if (editor?.type !== 'asset') this.error('Editor shell is missing')
        this.emitFile({ type: 'asset', fileName: 'dashboard/index.html', source: editor.source })
      },
    },
  ],
  // Pre-bundle document tools during development. Otherwise the
  // first export can trigger Vite's dependency discovery reload.
  optimizeDeps: { include: ['@pdf-lib/fontkit', 'pdf-lib', 'fflate', 'docx', 'pdfjs-dist'] },
  build: { rolldownOptions: { input: { home: 'index.html', editor: 'editor/index.html' } } },
  server: { watch: { ignored: ['**/tmp/**', '**/test-results/**', '**/site/**'] } },
})
