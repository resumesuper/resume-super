// Catch dependency changes that need a fresh review of the static distribution.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n').trim()
const notices = read('public/third-party-notices.txt')
const lock = JSON.parse(read('package-lock.json'))
const normalized = (text) => text.replace(/\s+/g, ' ').trim()
const all = normalized(notices)

for (const [path, entry] of Object.entries(lock.packages)) {
  // The two type-only packages come through docx. Optional platform tools
  // (such as the PDF.js native canvas) aren't shipped by the browser build.
  if (!path || entry.dev || entry.optional) continue
  const name = path.slice('node_modules/'.length)
  if (name === '@types/node' || name === 'undici-types') continue
  if (name === '@pdf-lib/fontkit') {
    // The npm tarball declares MIT but doesn't include the upstream license file.
    assert.ok(notices.includes(name + ' ' + entry.version + ' (' + entry.license + ')'))
    assert.ok(notices.includes('Copyright (c) 2014-present Devon Govett'))
    continue
  }
  const files = notices
    .split('\n')
    .filter((line) => line.startsWith(name + '/LICENSE') || line === name + '/CopyrightNotice.txt')
  assert.ok(files.length, 'Review third-party notices for ' + name)
  for (const line of files) {
    const file = line.split(' ')[0]
    assert.ok(all.includes(normalized(read('node_modules/' + file))), 'Update ' + file)
  }
}
const zlib = read('node_modules/pako/lib/zlib/deflate.js')
  .split('\n\n')[1]
  .replace(/^\/\/ ?/gm, '')
assert.ok(notices.includes(zlib) && zlib.includes('Gailly'), 'Review pako zlib terms')
