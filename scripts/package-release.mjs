// Build from the committed tree. Untracked files in public/ or an old dist/
// must never find their way into a release archive.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { unzipSync, zipSync } from 'fflate'

const git = (...args) => execFileSync('git', args, { maxBuffer: 128 * 1024 * 1024 })
assert.equal(git('status', '--porcelain', '--untracked-files=no').length, 0, 'Commit tracked edits first')
const commit = git('rev-parse', 'HEAD').toString().trim()
const mtime = new Date(Number(git('show', '-s', '--format=%ct', commit)) * 1000)
const version = JSON.parse(readFileSync('package.json', 'utf8')).version
assert.match(version, /^\d+\.\d+\.\d+$/)
const name = 'resumesuper-' + version
const root = 'tmp/releases'
mkdirSync(root, { recursive: true })
const work = mkdtempSync(join(root, 'build-'))
const output = join(root, name + '-' + commit.slice(0, 12))
const checksums = []
function save(suffix, bytes) {
  const filename = name + '-' + suffix + '.zip'
  writeFileSync(join(output, filename), bytes)
  checksums.push(createHash('sha256').update(bytes).digest('hex') + '  ' + filename)
}

try {
  // Both ZIPs use the commit time, so repeating a local build doesn't change
  // their checksums just because the clock advanced.
  const archive = git('archive', '--format=zip', '--prefix=' + name + '/', commit)
  for (const [path, data] of Object.entries(unzipSync(archive))) {
    if (path.endsWith('/')) continue
    assert.ok(path.startsWith(name + '/') && !path.split('/').includes('..'))
    const file = join(work, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, data)
  }
  const cwd = join(work, name)
  const npm = (...args) =>
    execFileSync(process.execPath, [process.env.npm_execpath, ...args], { cwd, stdio: 'inherit' })
  npm('ci', '--prefer-offline', '--no-audit', '--no-fund')
  npm('run', 'check:notices')
  npm('run', 'build')
  const site = {}
  function collect(folder, prefix = '') {
    for (const item of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, item.name)
      if (item.isDirectory()) collect(path, prefix + item.name + '/')
      else {
        assert.ok(item.isFile() && !item.name.startsWith('.') && !item.name.endsWith('.map'))
        site[prefix + item.name] = readFileSync(path)
      }
    }
  }
  collect(join(cwd, 'dist'))
  for (const path of ['index.html', 'editor/index.html', 'dashboard/index.html']) assert.ok(site[path], path)
  assert.deepEqual(site['LICENSE.txt'], readFileSync(join(cwd, 'LICENSE')))
  assert.deepEqual(site['third-party-notices.txt'], readFileSync(join(cwd, 'public/third-party-notices.txt')))
  mkdirSync(output, { recursive: true })
  save('source', archive)
  save('static', zipSync(site, { level: 6, mtime }))
  writeFileSync(join(output, 'SHA256SUMS'), checksums.join('\n') + '\n')
  console.log('Local archives for ' + commit + ' in ' + output)
} finally {
  rmSync(work, { recursive: true, force: true })
}
