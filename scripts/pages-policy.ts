import { createHash } from 'node:crypto'
import type { Plugin } from 'vite'

const api = 'https://resumesuper-api.resumesuper.workers.dev'
const boards = [
  'https://boards-api.greenhouse.io',
  'https://api.lever.co',
  'https://api.eu.lever.co',
  'https://api.smartrecruiters.com',
]

// Only the dedicated Pages build links to the public repository. The static
// ZIP, Docker image, local developer server and browser fixtures stay separate.
export function pagesPolicy(): Plugin {
  let enabled = false
  let ai = false
  return {
    name: 'pages-policy',
    enforce: 'post',
    apply: 'build',
    configResolved({ mode }) {
      ai = mode === 'pages'
      enabled = ai || mode === 'pages-local'
    },
    generateBundle(_, bundle) {
      if (!enabled) return
      for (const name of ['index.html', 'dashboard/index.html', 'editor/index.html']) {
        const page = bundle[name]
        if (page?.type !== 'asset' || typeof page.source !== 'string') this.error('Missing page ' + name)
        const html = page.source.replace(
          '<!-- pages-links -->',
          '<a href="https://github.com/resumesuper/resume-super" data-id="Kode sumber di GitHub">Source on GitHub</a> · ' +
            '<a href="/LICENSE.txt" data-id="Lisensi MIT">MIT license</a> · ' +
            '<a href="https://github.com/resumesuper/resume-super/blob/main/PRIVACY.md" data-id="Privasi">Privacy</a>',
        )
        // The early language switch is the only inline script. Hash the
        // final bytes so the policy doesn't need to allow arbitrary scripts.
        const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
        if (inline.length !== (name === 'index.html' ? 1 : 0)) this.error('Unexpected inline script count')
        const hashes = inline.map(
          ([, code]) =>
            "'sha256-" + createHash('sha256').update(code.replace(/\r\n/g, '\n')).digest('base64') + "'",
        )
        const policy = [
          "default-src 'self'",
          "object-src 'none'",
          "base-uri 'none'",
          "form-action 'none'",
          ["script-src 'self'", ...hashes].join(' '),
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob:",
          "font-src 'self' data:",
          "worker-src 'self' blob:",
          'frame-src ' + (ai ? api : "'none'"),
          ["connect-src 'self' blob: data:", ...boards, ...(ai ? [api] : [])].join(' '),
        ].join('; ')
        page.source = html.replace(
          /<meta charset="utf-8"\s*\/?>/i,
          (charset) =>
            charset +
            '<meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="' +
            policy +
            '">',
        )
        if (!page.source.includes('Content-Security-Policy')) this.error('Missing Pages security policy')
      }
    },
  }
}
