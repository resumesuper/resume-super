import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

// Exercise the launcher in an empty home with a stand-in CLI. This test
// cannot start Wrangler, discover a real profile or make an inference call.
test(
  'live development refuses an unconfigured home and ignores ambient account credentials',
  { skip: process.platform === 'win32' },
  (t) => {
    const root = mkdtempSync(join(tmpdir(), 'resumesuper-launcher-'))
    t.after(() => rmSync(root, { recursive: true, force: true }))
    const home = join(root, '.config', 'resumesuper')
    const script = join(root, 'scripts/live.mjs')
    const cli = join(root, 'node_modules/wrangler/bin')
    mkdirSync(cli, { recursive: true })
    mkdirSync(join(root, 'scripts'))
    copyFileSync(new URL('../wrangler.jsonc', import.meta.url), join(root, 'wrangler.jsonc'))
    copyFileSync(new URL('../scripts/live.mjs', import.meta.url), script)
    symlinkSync(
      new URL('../node_modules/typescript', import.meta.url),
      join(root, 'node_modules/typescript'),
      'dir',
    )
    const id = 'f'.repeat(32)
    writeFileSync(
      join(cli, 'wrangler.js'),
      `
    const {readFileSync} = require('node:fs')
    const assert = require('node:assert/strict')
    const env = process.env
    const args = process.argv.slice(2)
    const flag = name => args[args.indexOf(name)+1]
    assert.deepEqual(args.slice(0,3),['dev','--profile','resumesuper'])
    assert.equal(flag('--ip'),'127.0.0.1')
    assert.equal(flag('--env-file'),env.HOME+'/dev/.dev.vars')
    assert.equal(env.CLOUDFLARE_AUTH_PROFILE,'resumesuper')
    assert.equal(env.CLOUDFLARE_ACCOUNT_ID,'${id}')
    assert.equal(env.CLOUDFLARE_API_TOKEN,undefined)
    assert.equal(env.CLOUDFLARE_API_KEY,undefined)
    assert.equal(env.XDG_CONFIG_HOME,env.HOME+'/.config')
    const config = JSON.parse(readFileSync(flag('--config')))
    assert.equal(config.account_id,env.CLOUDFLARE_ACCOUNT_ID)
    assert.equal(config.ai.remote,true)
    assert.equal(config.workers_dev,false)
    assert.equal(config.preview_urls,false)
    assert.equal(config.routes,undefined)
    assert.equal(config.durable_objects.bindings[0].remote,undefined)
    console.log('checked')
  `,
    )
    const run = () =>
      spawnSync(process.execPath, [script], {
        cwd: root,
        encoding: 'utf8',
        env: {
          HOME: root,
          XDG_CONFIG_HOME: root,
          CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32),
          CLOUDFLARE_API_KEY: 'fake-key',
          CLOUDFLARE_API_TOKEN: 'fake-token',
          CLOUDFLARE_AUTH_PROFILE: 'unrelated',
        },
      })
    assert.match(run().stderr, /Missing or insecure/)
    mkdirSync(join(home, '.config/.wrangler/config'), { recursive: true, mode: 0o700 })
    mkdirSync(join(home, 'dev'))
    for (const file of ['.config/.wrangler/config/resumesuper.toml', 'dev/.dev.vars', 'account.json'])
      writeFileSync(join(home, file), '{}', { mode: 0o600 })
    assert.match(run().stderr, /invalid pinned/)
    writeFileSync(join(home, 'account.json'), JSON.stringify({ account_id: id }))
    const result = run()
    assert.equal(result.status, 0, result.stderr)
    assert.equal(result.stdout.trim(), 'checked')
  },
)
