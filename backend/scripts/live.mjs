import { spawnSync } from 'node:child_process'
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = fileURLToPath(new URL('..', import.meta.url))
const home = join(homedir(), '.config', 'resumesuper')
const configHome = join(home, '.config')
const profile = join(configHome, '.wrangler', 'config', 'resumesuper.toml')
const settings = join(home, 'account.json')
const secrets = join(home, 'dev', '.dev.vars')

// Only the named, account-scoped profile may provide credentials. Never read
// the user's default profile, the checkout's .env, or inherited API tokens.
process.umask(0o077)
for (const file of [home, profile, settings, secrets]) {
  const stat = lstatSync(file, { throwIfNoEntry: false })
  if (!stat || !(file === home ? stat.isDirectory() : stat.isFile()) || (stat.mode & 0o077) !== 0) {
    throw new Error('Missing or insecure private ResumeSuper profile. See backend/README.md.')
  }
}
const { account_id } = JSON.parse(readFileSync(settings, 'utf8'))
if (typeof account_id !== 'string' || !/^[a-f0-9]{32}$/.test(account_id)) {
  throw new Error('Missing or invalid pinned Cloudflare account.')
}
const { config, error } = ts.parseConfigFileTextToJson(
  'wrangler.jsonc',
  readFileSync(join(root, 'wrangler.jsonc'), 'utf8'),
)
if (error || config.ai?.binding !== 'AI' || config.vars?.APP_ORIGIN !== 'http://127.0.0.1:5173') {
  throw new Error('Unexpected local Worker configuration.')
}

// Keep a single generated local configuration beside the isolated dev state.
// Rebuild it from this checkout on every run, including after worktree moves.
const dir = join(home, 'runtime')
mkdirSync(dir, { recursive: true })
const path = join(dir, 'wrangler.json')
writeFileSync(
  path,
  JSON.stringify({
    name: config.name,
    main: join(root, 'src/index.ts'),
    account_id,
    compatibility_date: config.compatibility_date,
    compatibility_flags: config.compatibility_flags,
    workers_dev: false,
    preview_urls: false,
    send_metrics: false,
    observability: { enabled: false },
    vars: config.vars,
    secrets: config.secrets,
    ai: { binding: 'AI', remote: true },
    durable_objects: config.durable_objects,
    migrations: config.migrations,
    ratelimits: config.ratelimits,
  }),
)
const result = spawnSync(
  process.execPath,
  [
    join(root, 'node_modules/wrangler/bin/wrangler.js'),
    'dev',
    '--profile',
    'resumesuper',
    '--config',
    path,
    '--ip',
    '127.0.0.1',
    '--port',
    '18787',
    '--inspector-port',
    '19236',
    '--persist-to',
    join(home, 'dev', 'state'),
    '--no-show-interactive-dev-session',
    '--env-file',
    secrets,
  ],
  {
    cwd: dir,
    stdio: 'inherit',
    env: {
      HOME: home,
      USERPROFILE: home,
      XDG_CONFIG_HOME: configHome,
      XDG_CACHE_HOME: join(home, '.cache'),
      CLOUDFLARE_ACCOUNT_ID: account_id,
      CLOUDFLARE_AUTH_PROFILE: 'resumesuper',
      WRANGLER_LOG_PATH: join(home, 'logs'),
      WRANGLER_SEND_METRICS: 'false',
      BROWSER: 'none',
      PATH: process.env.PATH,
    },
  },
)
if (result.error) throw result.error
process.exitCode = result.status ?? 1
