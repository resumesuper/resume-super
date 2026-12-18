import { defineConfig } from 'vite'

export default defineConfig({
  // Pre-bundle both dynamic dependencies during development. Otherwise the
  // first export can trigger Vite's dependency discovery reload.
  optimizeDeps: { include: ['@pdf-lib/fontkit', 'pdf-lib'] },
  server: { watch: { ignored: ['**/tmp/**', '**/test-results/**', '**/site/**'] } },
})
