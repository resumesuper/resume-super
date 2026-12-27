// Manual, owner-only commands. Normal builds, dry runs and CI do not import
// this file. Keep Wrangler's personal project profile separate from other work.
import { execFileSync, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { lstatSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createInterface } from 'node:readline/promises'
import ts from 'typescript'

const args = process.argv.slice(2)
const action = args[0]
if (
  process.platform === 'win32' ||
  !(
    (args.length === 1 && ['setup', 'disable'].includes(action)) ||
    (action === 'publish' &&
      args.length === 3 &&
      args[1] === '--verified-free' &&
      /^[0-9a-f]{40}$/.test(args[2]))
  )
)
  throw Error('Explicit action required. See docs/LAUNCH.md.')
process.umask(0o077)
const root = fileURLToPath(new URL('..', import.meta.url))
const home = join(homedir(), '.config', 'resumesuper')
const cfg = join(home, '.config')
const profile = join(cfg, '.wrangler', 'config', 'resumesuper.toml')
const privatePath = join(home, 'production.json')
const cli = join(root, 'node_modules/wrangler/bin/wrangler.js')
const conf = join(root, 'wrangler.production.jsonc')
function privateFile(path, directory = false) {
  const s = lstatSync(path, { throwIfNoEntry: false })
  if (
    !s ||
    !(directory ? s.isDirectory() : s.isFile()) ||
    s.uid !== process.getuid() ||
    (s.mode & 0o077) !== 0
  )
    throw Error('Missing or insecure private ResumeSuper profile.')
}
function readPrivate(path) {
  privateFile(path)
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    throw Error('Invalid private JSON. Check the launch guide.')
  }
}
privateFile(home, true)
const { account_id } = readPrivate(join(home, 'account.json'))
if (typeof account_id !== 'string' || !/^[0-9a-f]{32}$/.test(account_id))
  throw Error('Missing pinned personal account.')
const clientPattern = /^[0-9]+-[a-z0-9-]+\.apps\.googleusercontent\.com$/
if (action === 'setup') {
  const prompt = createInterface({ input: process.stdin, output: process.stdout })
  const client = (await prompt.question('Production Google web client ID (public ID only) ')).trim()
  prompt.close()
  if (!clientPattern.test(client)) throw Error('Invalid Google web client ID.')
  const bindings = {
    GOOGLE_CLIENT_ID: client,
    QUOTA_SECRET: randomBytes(32).toString('hex'),
    ENABLE_COACHING: 'true',
  }
  writeFileSync(privatePath, JSON.stringify(bindings) + '\n', { mode: 0o600, flag: 'wx' })
  console.log('Created a private production settings file. Nothing was uploaded.')
  process.exit(0)
}
privateFile(profile)
if (action === 'publish') {
  const git = (...params) => execFileSync('git', params, { cwd: root, encoding: 'utf8' }).trim()
  if (git('rev-parse', 'HEAD') !== args[2] || git('status', '--porcelain', '--untracked-files=normal'))
    throw Error('Use the exact reviewed, clean source commit.')
  const values = readPrivate(privatePath)
  if (
    Object.keys(values).sort().join(',') !== 'ENABLE_COACHING,GOOGLE_CLIENT_ID,QUOTA_SECRET' ||
    typeof values.GOOGLE_CLIENT_ID !== 'string' ||
    !clientPattern.test(values.GOOGLE_CLIENT_ID) ||
    typeof values.QUOTA_SECRET !== 'string' ||
    !/^[0-9a-f]{64}$/.test(values.QUOTA_SECRET) ||
    values.ENABLE_COACHING !== 'true'
  )
    throw Error('Unexpected production bindings.')
}
const { config, error } = ts.parseConfigFileTextToJson(conf, readFileSync(conf, 'utf8'))
if (
  error ||
  config.name !== 'resumesuper-api' ||
  config.account_id ||
  config.vars?.APP_ORIGIN !== 'https://resumesuper.github.io' ||
  config.workers_dev !== true ||
  config.observability?.enabled !== false ||
  config.preview_urls !== false ||
  config.routes ||
  config.route
)
  throw Error('Unexpected production target.')
const env = {
  HOME: home,
  USERPROFILE: home,
  XDG_CONFIG_HOME: cfg,
  XDG_CACHE_HOME: join(home, '.cache'),
  CLOUDFLARE_ACCOUNT_ID: account_id,
  CLOUDFLARE_AUTH_PROFILE: 'resumesuper',
  CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false',
  WRANGLER_LOG_PATH: join(home, 'logs'),
  WRANGLER_SEND_METRICS: 'false',
  BROWSER: 'none',
  CI: '1',
  PATH: process.env.PATH,
}
// whoami uses the active profile environment variable, not a --profile flag.
const noEnv = ['--env-file', '/dev/null']
const identity = spawnSync(process.execPath, [cli, 'whoami', '--json', ...noEnv], {
  cwd: home,
  env,
  encoding: 'utf8',
})
let user
try {
  user = JSON.parse(identity.stdout)
} catch {
  throw Error('Could not verify the dedicated account.')
}
if (
  identity.status !== 0 ||
  user?.loggedIn !== true ||
  user.authType !== 'OAuth Token' ||
  user.accounts?.length !== 1 ||
  user.accounts[0].id !== account_id ||
  user.accounts[0].name !== 'ResumeSuper'
)
  throw Error('The dedicated personal account is not the only active account.')
const flags = ['--profile', 'resumesuper', '--config', conf, ...noEnv]
const disabling = action === 'disable'
const command = disabling
  ? ['secret', 'put', 'ENABLE_COACHING', ...flags]
  : ['deploy', ...flags, '--strict', '--secrets-file', privatePath]
const result = spawnSync(process.execPath, [cli, ...command], {
  cwd: home,
  env,
  stdio: ['pipe', 'inherit', 'inherit'],
  input: disabling ? 'false' : undefined,
})
if (result.error) throw result.error
process.exitCode = result.status ?? 1
