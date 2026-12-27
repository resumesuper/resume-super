import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { id } from './src/indonesian.ts'
import { defineConfig, normalizePath } from 'vite'
import { pagesPolicy } from './scripts/pages-policy.ts'
import { templates } from './src/catalog.ts'
import { creativeArt } from './src/creative-art.ts'
import { editorIconSheet } from './src/editor-icons.ts'

// Compile the translated UI vocabulary into a cacheable, same-origin data
// file. English sessions never request it. Both routes use the same catalog.
const copy = JSON.stringify(id)
const copyPath = 'assets/id-' + createHash('sha256').update(copy).digest('hex').slice(0, 12) + '.json'

export default defineConfig({
  define: { 'import.meta.env.ID_COPY': JSON.stringify('/' + copyPath) },
  // These two routes share one application shell, including the file dialogs
  // and the session that must finish saving before the user changes views.
  plugins: [
    {
      name: 'project-license',
      generateBundle() {
        const source = readFileSync(new URL('./LICENSE', import.meta.url))
        this.emitFile({ type: 'asset', fileName: 'LICENSE.txt', source })
      },
    },
    {
      name: 'indonesian-copy',
      configureServer(server) {
        server.middlewares.use('/' + copyPath, (_req, res) => {
          res.setHeader('Content-Type', 'application/json')
          res.end(copy)
        })
      },
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: copyPath, source: copy })
      },
    },
    {
      name: 'dashboard-entry',
      enforce: 'post',
      transformIndexHtml(_html, { filename }) {
        if (!normalizePath(filename).endsWith('/editor/index.html')) return
        // Inert, original SVG artwork. The active design clones only its own illustration.
        const art = templates.flatMap(({ id }) => {
          const children = creativeArt(id)
          return children
            ? [{ tag: 'template', attrs: { id: 'art-' + id }, children, injectTo: 'body' as const }]
            : []
        })
        return [
          ...art,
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
    pagesPolicy(),
  ],
  // Pre-bundle document tools during development. Otherwise the
  // first export can trigger Vite's dependency discovery reload.
  optimizeDeps: { include: ['@pdf-lib/fontkit', 'pdf-lib', 'fflate', 'docx', 'pdfjs-dist'] },
  build: { rolldownOptions: { input: { home: 'index.html', editor: 'editor/index.html' } } },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    watch: { ignored: ['**/tmp/**', '**/test-results/**', '**/site/**'] },
  },
})
