import { defineConfig } from '@playwright/test'
import base from './playwright.config'

// Direct downloads work across all engines. Chrome-only print comparisons
// remain in the main suite because page.pdf() uses Chromium's print driver.
export default defineConfig({
  ...base,
  outputDir: 'test-results/engines',
  testMatch: [
    'ai-*.spec.ts',
    'refine-*.spec.ts',
    'studio.spec.ts',
    'specialties.spec.ts',
    'creative.spec.ts',
    'career-profile.spec.ts',
    'interview.spec.ts',
    'import.spec.ts',
    'storage.spec.ts',
    'phase3-storage.spec.ts',
    'versions.spec.ts',
    'workflows.spec.ts',
    'home-*.spec.ts',
    'dashboard*.spec.ts',
    'editor-*-v2.spec.ts',
    'editor-sidebar.spec.ts',
    'editor-toolbar.spec.ts',
    'editor-writing.spec.ts',
    'editor-paths.spec.ts',
    'workbench.spec.ts',
    'page-controls.spec.ts',
    'interface.spec.ts',
    'saved-content.spec.ts',
    'productivity.spec.ts',
    'review-tools.spec.ts',
    'phase4-design.spec.ts',
    'phase4-mobile.spec.ts',
    'phase4-editor.spec.ts',
    'phase4-welcome.spec.ts',
    'phase4-access.spec.ts',
    'phase4-reliability.spec.ts',
  ],
  use: { baseURL: base.use?.baseURL, viewport: base.use?.viewport },
  projects: [
    { name: 'webkit', use: { browserName: 'webkit' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
})
