import { chromium, defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'

export default defineConfig({
  testDir: './tests',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4180',
    channel: process.env.BROWSER_CHANNEL || (existsSync(chromium.executablePath()) ? undefined : 'chrome'),
    viewport: { width: 1440, height: 980 },
  },
  webServer: {
    command: 'npm run preview -- --outDir tmp/browser-build --host 127.0.0.1 --port 4180 --strictPort',
    url: 'http://127.0.0.1:4180',
  },
})
