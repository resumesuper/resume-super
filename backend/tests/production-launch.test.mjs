import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

// No real CLI, user home, Git checkout or network access in this fixture.
test(
  'owner commands require a single pinned account and an explicit reviewed release',
  { skip: process.platform === 'win32' },
  (t) => {
    const root = mkdtempSync(join(tmpdir(), 'resumesuper-prod-'))
    t.after(() => rmSync(root, { recursive: true, force: true }))
    const home = join(root, '.config/resumesuper')
    const cli = join(root, 'node_modules/wrangler/bin')
    const script = join(root, 'scripts/production.mjs')
    const bindings = join(home, 'production.json')
    const marker = join(home, 'attempted')
    const account = { name: 'ResumeSuper', id: 'b'.repeat(32) }
    const revision = 'a'.repeat(40)
    const publish = ['publish', '--verified-free', revision]
    const client = '1234-fictional.apps.googleusercontent.com'
    mkdirSync(cli, { recursive: true })
    mkdirSync(join(root, 'scripts'))
    copyFileSync(new URL('../scripts/production.mjs', import.meta.url), script)
    copyFileSync(
      new URL('../wrangler.production.jsonc', import.meta.url),
      join(root, 'wrangler.production.jsonc'),
    )
    symlinkSync(
      new URL('../node_modules/typescript', import.meta.url),
      join(root, 'node_modules/typescript'),
      'dir',
    )
    writeFileSync(
      join(root, 'git'),
      `#!/bin/sh
case "$1" in
  rev-parse) echo ${revision} ;;
  status) if [ -f dirty ]; then echo ' M script'; fi ;;
  *) exit 1 ;;
esac
`,
      { mode: 0o700 },
    )
    writeFileSync(
      join(cli, 'wrangler.js'),
      `
    const assert = require('node:assert/strict')
    const { readFileSync, writeFileSync } = require('node:fs')
    const args = process.argv.slice(2)
    if(args[0] !== 'whoami') writeFileSync('attempted', args[0])
    const flag = name => args[args.indexOf(name)+1]
    for(const name of ['CLOUDFLARE_API_TOKEN','CLOUDFLARE_API_KEY','CF_API_TOKEN'])
      assert.equal(process.env[name], undefined)
    assert.equal(process.env.CLOUDFLARE_AUTH_PROFILE,'resumesuper')
    assert.equal(process.env.CLOUDFLARE_ACCOUNT_ID,'${account.id}')
    assert.equal(process.env.XDG_CONFIG_HOME,process.env.HOME+'/.config')
    assert.equal(flag('--env-file'),'/dev/null')
    if(args[0] === 'whoami') {
      assert.equal(args[1],'--json')
      console.log(readFileSync('identity','utf8'))
    } else {
      assert.equal(flag('--profile'),'resumesuper')
      assert.ok(flag('--config').endsWith('/wrangler.production.jsonc'))
      if(args[0] === 'secret') {
        assert.deepEqual(args.slice(1,3),['put','ENABLE_COACHING'])
        assert.equal(readFileSync(0,'utf8'),'false')
      } else {
        assert.equal(args[0],'deploy')
        assert.ok(args.includes('--strict'))
        assert.equal(flag('--secrets-file'),process.env.HOME+'/production.json')
      }
      console.log('checked '+args[0])
    }
  `,
    )
    const run = (args, input = '') =>
      spawnSync(process.execPath, [script, ...args], {
        cwd: root,
        encoding: 'utf8',
        input,
        env: {
          HOME: root,
          PATH: root,
          CLOUDFLARE_AUTH_PROFILE: 'other',
          CLOUDFLARE_ACCOUNT_ID: 'f'.repeat(32),
          CLOUDFLARE_API_TOKEN: 'unrelated',
          CLOUDFLARE_API_KEY: 'unrelated',
          CF_API_TOKEN: 'unrelated',
        },
      })
    const denied = (args, pattern, input) => {
      const result = run(args, input)
      assert.notEqual(result.status, 0)
      assert.match(result.stderr, pattern)
      assert.ok(!existsSync(marker))
    }
    denied(['publish', revision], /Explicit action/)
    denied(['disable'], /Missing or insecure/)
    mkdirSync(join(home, '.config/.wrangler/config'), { recursive: true, mode: 0o700 })
    writeFileSync(join(home, '.config/.wrangler/config/resumesuper.toml'), '', { mode: 0o600 })
    writeFileSync(join(home, 'account.json'), JSON.stringify({ account_id: account.id }), { mode: 0o600 })
    denied(['setup'], /Invalid Google/, 'invalid\n')
    const setup = run(['setup'], client + '\n')
    assert.equal(setup.status, 0, setup.stderr)
    const contents = readFileSync(bindings, 'utf8')
    const values = JSON.parse(contents)
    assert.match(values.QUOTA_SECRET, /^[0-9a-f]{64}$/)
    assert.equal(values.GOOGLE_CLIENT_ID, client)
    assert.equal(values.ENABLE_COACHING, 'true')
    assert.ok(!setup.stdout.includes(values.QUOTA_SECRET))
    assert.equal(statSync(bindings).mode & 0o777, 0o600)
    denied(['setup'], /EEXIST/, client + '\n')
    assert.equal(readFileSync(bindings, 'utf8'), contents)
    denied(['publish', '--verified-free', 'c'.repeat(40)], /exact reviewed/)
    writeFileSync(join(root, 'dirty'), '')
    denied(publish, /exact reviewed/)
    rmSync(join(root, 'dirty'))
    chmodSync(bindings, 0o644)
    denied(publish, /Missing or insecure/)
    chmodSync(bindings, 0o600)
    writeFileSync(bindings, JSON.stringify({ ...values, EXTRA: 'unexpected' }))
    denied(publish, /Unexpected production bindings/)
    writeFileSync(bindings, contents)
    const identify = (accounts) =>
      writeFileSync(
        join(home, 'identity'),
        JSON.stringify({ loggedIn: true, authType: 'OAuth Token', accounts }),
      )
    identify([{ ...account, name: 'Other' }])
    denied(publish, /dedicated personal account/)
    identify([{ ...account, id: 'e'.repeat(32) }])
    denied(['disable'], /dedicated personal account/)
    identify([account, account])
    denied(publish, /dedicated personal account/)
    identify([account])
    for (const [args, command] of [
      [publish, 'deploy'],
      [['disable'], 'secret'],
    ]) {
      const result = run(args)
      assert.equal(result.status, 0, result.stderr)
      assert.equal(result.stdout.trim(), 'checked ' + command)
      assert.equal(readFileSync(marker, 'utf8'), command)
    }
  },
)
