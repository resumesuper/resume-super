import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Both local checks are isolated from developer credentials. No inherited
// Cloudflare token, default profile, shell env files, login or remote bindings.
const dryRun = process.argv[2] === '--production-dry-run'
const root = fileURLToPath(new URL('..', import.meta.url))
const home = mkdtempSync(join(tmpdir(), 'resumesuper-types-'))
try {
  const empty = join(home, 'empty.env')
  writeFileSync(empty, '')
  const result = spawnSync(
    process.execPath,
    [
      join(root, 'node_modules/wrangler/bin/wrangler.js'),
      ...(dryRun ? ['deploy', '--dry-run', '--outdir', join(home, 'output')] : ['types']),
      '--config',
      dryRun ? 'wrangler.production.jsonc' : 'wrangler.jsonc',
      '--env-file',
      empty,
    ],
    {
      cwd: root,
      stdio: 'inherit',
      env: {
        HOME: home,
        USERPROFILE: home,
        XDG_CONFIG_HOME: home,
        XDG_CACHE_HOME: home,
        WRANGLER_LOG_PATH: home,
        CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false',
        WRANGLER_SEND_METRICS: 'false',
        CI: '1',
        PATH: process.env.PATH,
        SystemRoot: process.env.SystemRoot,
      },
    },
  )
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
} finally {
  rmSync(home, { recursive: true, force: true })
}
