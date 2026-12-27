import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

const api = 'https://resumesuper-api.resumesuper.workers.dev'
const stats = 'https://resumesuper-stats.resumesuper.workers.dev'
const boards = [
  'https://boards-api.greenhouse.io',
  'https://api.lever.co',
  'https://api.eu.lever.co',
  'https://api.smartrecruiters.com',
]

// Only the dedicated Pages builds have the hosted policy and license links.
export function pagesPolicy(): Plugin {
  let enabled = false
  let ai = false
  return {
    name: 'pages-policy',
    enforce: 'post',
    apply: 'build',
    // Modern browsers preload modules natively. Older ones can load each
    // dependency on demand without shipping the optional preload polyfill.
    config(_, { mode }) {
      if (mode === 'pages') return { build: { modulePreload: { polyfill: false } } }
    },
    configResolved({ mode }) {
      ai = mode === 'pages'
      enabled = ai || mode === 'pages-local'
    },
    generateBundle(_, bundle) {
      if (!enabled) return
      // The Google consent screen and homepage link to the same public policy.
      this.emitFile({
        type: 'asset',
        fileName: 'privacy/index.html',
        source: readFileSync(new URL('../deploy/privacy.html', import.meta.url), 'utf8').replace(
          /<!-- counts -->([\s\S]*?)<!-- end counts -->/g,
          ai ? '$1' : '',
        ),
      })
      for (const name of ['index.html', 'dashboard/index.html', 'editor/index.html']) {
        const page = bundle[name]
        if (page?.type !== 'asset' || typeof page.source !== 'string') this.error('Missing page ' + name)
        if (ai && name === 'index.html') {
          page.source = page.source.replace(
            '<!-- usage-preference -->',
            '<div id="counts" hidden style="scroll-margin-top:8rem">' +
              '<label style="display:flex;gap:9px;align-items:center;min-height:44px;cursor:pointer">' +
              '<input type="checkbox" autocomplete="off" style="accent-color:#087767;flex:none;width:17px;height:17px;margin:0">' +
              '<span data-id="Izinkan statistik anonim di peramban ini">Allow anonymous usage counts in this browser</span></label></div>',
          )
        }
        const linked = page.source.replace(
          '<!-- pages-links -->',
          '<a href="/LICENSE.txt" data-id="Lisensi MIT">MIT license</a>' +
            '<a href="/privacy/" data-id="Privasi">Privacy</a>',
        )
        // Pages cannot set the frame-ancestors HTTP header via a meta tag.
        // Hide the UI until the top-level document can opt in to displaying it.
        const html = linked.replace(
          /<meta charset="utf-8"\s*\/?>/i,
          '$&<style>html:not([data-top]){display:none!important}</style>' +
            '<script>if(self===top)document.documentElement.dataset.top=""</script>',
        )
        // Hash the guard and early language switch after Vite's transforms.
        const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
        if (inline.length !== (name === 'index.html' ? 2 : 1)) this.error('Unexpected inline script count')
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
          ["connect-src 'self' blob: data:", ...boards, ...(ai ? [api, stats] : [])].join(' '),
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
