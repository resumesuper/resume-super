import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { firefox, webkit } from '@playwright/test'

// The local development machine has a project-only Firefox and WebKit cache.
// Respect explicit Playwright settings and prefer a complete standard install.
const local = fileURLToPath(new URL('../tmp/browsers', import.meta.url))
const env = { ...process.env }
if (
  !env.PLAYWRIGHT_BROWSERS_PATH &&
  ![firefox, webkit].every((engine) => existsSync(engine.executablePath())) &&
  existsSync(local)
) {
  env.PLAYWRIGHT_BROWSERS_PATH = local
}
const cli = fileURLToPath(import.meta.resolve('@playwright/test/cli'))
const result = spawnSync(
  process.execPath,
  [cli, 'test', '-c', 'playwright.engines.config.ts', ...process.argv.slice(2)],
  { stdio: 'inherit', env },
)
if (result.error) throw result.error
process.exitCode = result.status ?? 1
