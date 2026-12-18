import { defineConfig } from '@playwright/test'
import base from './playwright.config'

// Direct downloads work across all engines. Chrome-only print comparisons
// remain in the main suite because page.pdf() uses Chromium's print driver.
export default defineConfig({
  ...base,
  outputDir: 'test-results/engines',
  testMatch: ['workflows.spec.ts', 'productivity.spec.ts', 'review-tools.spec.ts'],
  use: { baseURL: base.use?.baseURL, viewport: base.use?.viewport },
  projects: [
    { name: 'webkit', use: { browserName: 'webkit' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
})
