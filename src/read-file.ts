import type { TextContent, TextItem } from 'pdfjs-dist/types/src/display/api'

const MB = 1024 * 1024
export const maxCharacters = 80_000
const tooLarge = 'Choose a shorter resume. Import supports up to 30 PDF pages and 80,000 characters.'
const protectedFile = 'Choose a copy without password protection.'
const invalid = 'We could not read this file. Try saving a fresh PDF or DOCX and choose it again.'

// Only these messages reach the screen. A parser exception can contain file text.
export class ImportError extends Error {}

// The same fragment may be a continuation in one job and a standalone
// bullet in another. Keep a hint for each occurrence in extraction order.
export type PdfWraps = Map<string, ({ previous: string; marked: boolean } | undefined)[]>

export async function readFile(file: File, signal: AbortSignal, wraps?: PdfWraps) {
  if (file.size > 8 * MB) throw new ImportError('Choose a PDF or DOCX up to 8 MB.')
  const bytes = new Uint8Array(await file.arrayBuffer())
  signal.throwIfAborted()
  let text: string
  if (/\.pdf$/i.test(file.name) && new TextDecoder().decode(bytes.subarray(0, 1024)).includes('%PDF-')) {
    text = await readPdf(bytes, signal, wraps)
  } else if (/\.docx$/i.test(file.name)) {
    if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new ImportError(protectedFile)
    if (bytes[0] !== 80 || bytes[1] !== 75) throw new ImportError(invalid)
    text = await readWord(bytes)
  } else {
    throw new ImportError('Choose a text PDF or a Word file ending in .docx.')
  }
  text = text.trim()
  if (!text)
    throw new ImportError('No readable text found. Scanned pages and images need text recognition first.')
  if (text.length > maxCharacters) throw new ImportError(tooLarge)
  return text
}

type PdfRow = { text: string; start: TextItem; body: number }

function continues(previous: PdfRow, row: PdfRow) {
  // A marked list body or paragraph stays together, regardless of line height or case.
  if (previous.body || row.body) return previous.body === row.body
  // Older PDFs have only physical rows. Favor a lowercase continuation
  // aligned under an unfinished line with normal leading, within one page.
  const a = previous.start
  const b = row.start
  const step = (a.transform[5] - b.transform[5]) / a.height
  return (
    step > 0.8 &&
    step < 1.6 &&
    Math.abs(a.transform[4] - b.transform[4]) < 1 &&
    Math.abs(a.height - b.height) < 0.5 &&
    !/[.!?:;]$/.test(previous.text) &&
    /^\p{Ll}/u.test(row.text)
  )
}

async function readPdf(data: Uint8Array, signal: AbortSignal, wraps?: PdfWraps) {
  const [pdf, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  signal.throwIfAborted()
  pdf.GlobalWorkerOptions.workerSrc = worker.default
  // Supply bytes directly and read the text layer only. Never open URLs,
  // evaluate embedded scripts, render images, or request external resources.
  const task = pdf.getDocument({
    data,
    verbosity: 0,
    stopAtErrors: true,
    useWorkerFetch: false,
    useWasm: false,
    disableWorkerRendering: true,
    disableFontFace: true,
    useSystemFonts: false,
  })
  const stop = () => void task.destroy().catch(() => {})
  signal.addEventListener('abort', stop, { once: true })
  try {
    const doc = await task.promise
    if (doc.numPages > 30) throw new ImportError(tooLarge)
    let text = ''
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      const stream = page.streamTextContent({ includeMarkedContent: !!wraps }).getReader()
      let line = ''
      let count = 0
      let body = 0
      let first: PdfRow | undefined
      let previous: PdfRow | undefined
      function finishLine() {
        const value = line.trim()
        if (wraps && first) {
          first.text = value
          const occurrences = wraps.get(value) ?? []
          occurrences.push(
            previous && continues(previous, first)
              ? { previous: previous.text, marked: !!first.body }
              : undefined,
          )
          wraps.set(value, occurrences)
          previous = first
          first = undefined
        }
        text += value + '\n'
        line = ''
      }
      while (true) {
        const { value, done } = await stream.read()
        if (done) break
        for (const item of (value as TextContent).items) {
          if (++count > 120_000) throw new ImportError(tooLarge)
          if (!('str' in item)) {
            if (item.type === 'endMarkedContent') body = 0
            else if ('tag' in item && (item.tag === 'LBody' || item.tag === 'P')) body = count
            continue
          }
          if (wraps && !first && item.str.trim()) first = { start: item, body, text: '' }
          // PDF.js may insert space items spanning a whole gutter, for
          // example between a job title and its right-aligned dates.
          line += item.str === ' ' && item.width > 10 ? '\t' : item.str
          if (item.hasEOL && line.trim()) finishLine()
          if (text.length + line.length > maxCharacters) throw new ImportError(tooLarge)
        }
      }
      finishLine()
      page.cleanup()
    }
    return text
  } catch (error) {
    if (error instanceof pdf.PasswordException) throw new ImportError(protectedFile)
    throw error
  } finally {
    signal.removeEventListener('abort', stop)
    stop()
  }
}

async function readWord(bytes: Uint8Array) {
  const { unzipSync, Unzip, UnzipInflate } = await import('fflate')
  const path = 'word/document.xml'
  let count = 0
  let expanded = 0
  let bodySize = 0
  // Inspect the directory without decompressing any entries.
  unzipSync(bytes, {
    filter({ name, originalSize, size }) {
      expanded += originalSize
      if (++count > 512 || expanded > 32 * MB)
        throw new ImportError('This Word file expands beyond the import limit. Try a text PDF instead.')
      if (/vbaProject\.bin$/i.test(name) || name.split(/[\\/]/).includes('..')) throw new ImportError(invalid)
      if (name !== path) return false
      if (bodySize || !originalSize) throw new ImportError(invalid)
      if (originalSize > 2 * MB || size > 2 * MB) throw new ImportError(tooLarge)
      bodySize = originalSize
      return false
    },
  })
  if (!bodySize) throw new ImportError(invalid)
  // Also enforce the actual expansion bound. Never trust the declared size
  // or inflate attached files, pictures, styles or external relationships.
  const body = new Uint8Array(bodySize)
  let length = 0
  let done = false
  const stream = new Unzip((part) => {
    if (part.name !== path) return
    if (done || (part.originalSize !== undefined && bodySize !== part.originalSize))
      throw new ImportError(invalid)
    part.ondata = (error, chunk, final) => {
      if (error || length + chunk.length > body.length) throw new ImportError(invalid)
      body.set(chunk, length)
      length += chunk.length
      done = final
    }
    part.start()
  })
  stream.register(UnzipInflate)
  for (let i = 0; i < bytes.length; i += 1024)
    stream.push(bytes.subarray(i, i + 1024), i + 1024 >= bytes.length)
  if (!done || length !== bodySize) throw new ImportError(invalid)
  const xml = new TextDecoder('utf-8', { fatal: true }).decode(body)
  if (/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(xml)) throw new ImportError(invalid)
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  const ns = doc.documentElement.namespaceURI
  if (
    doc.documentElement.localName !== 'document' ||
    ![
      'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
      'http://purl.oclc.org/ooxml/wordprocessingml/main',
    ].includes(ns || '')
  )
    throw new ImportError(invalid)
  const main = doc.getElementsByTagNameNS(ns, 'body')[0]
  if (!main) throw new ImportError(invalid)
  const walker = doc.createTreeWalker(main, NodeFilter.SHOW_ELEMENT, {
    acceptNode(node) {
      const el = node as Element
      if (
        el.namespaceURI !== ns ||
        ['del', 'moveFrom', 'drawing', 'object', 'pict', 'instrText'].includes(el.localName)
      )
        return NodeFilter.FILTER_REJECT
      if (el.localName === 'r' && el.getElementsByTagNameNS(ns, 'vanish').length)
        return NodeFilter.FILTER_REJECT
      return NodeFilter.FILTER_ACCEPT
    },
  })
  let text = ''
  while (walker.nextNode()) {
    const el = walker.currentNode as Element
    switch (el.localName) {
      case 'p':
        text += '\n'
        break
      case 'numPr':
        text += '• '
        break
      case 't':
        text += el.textContent
        break
      case 'tab':
        text += '\t'
        break
      case 'br':
      case 'cr':
        text += '\n'
        break
      case 'noBreakHyphen':
        text += '-'
        break
    }
    if (text.length > maxCharacters) throw new ImportError(tooLarge)
  }
  return text
}
