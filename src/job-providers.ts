type PublicJob = {
  provider: 'Greenhouse' | 'Lever' | 'SmartRecruiters'
  board: string
  id: string
  url: string
}

// Accept only known posting paths. Validate the raw path before any URL
// normalization and rebuild one GET from a fixed API origin and two IDs.
// Never pass through a slug, tracking query, callback or fragment.
export function publicJob(input: string): PublicJob | null {
  const link = input.trim()
  if (link.length > 4096 || /[\s\\\u0000-\u001f\u007f]/.test(link)) return null
  const path = link.split(/[?#]/, 1)[0]
  const greenhouse = /^https:\/\/(?:job-)?boards(?:\.eu)?\.greenhouse\.io\/(.+?)\/?$/i.exec(path)
  if (greenhouse) {
    let [board, route, id, extra] = greenhouse[1].split('/')
    if (greenhouse[1] === 'embed/job_app') {
      const params = new URL(link).searchParams
      if (params.getAll('for').length !== 1 || params.getAll('token').length !== 1) return null
      board = params.get('for')!
      id = params.get('token')!
    } else if (route !== 'jobs' || extra !== undefined) return null
    if (!/^[a-z0-9_-]{1,80}$/i.test(board) || !/^[1-9]\d{0,14}$/.test(id)) return null
    return {
      provider: 'Greenhouse',
      board,
      id,
      url: 'https://boards-api.greenhouse.io/v1/boards/' + board + '/jobs/' + id,
    }
  }
  const lever =
    /^https:\/\/jobs(\.eu)?\.lever\.co\/([a-z0-9_-]{1,80})\/([a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12})(?:\/apply)?\/?$/i.exec(
      path,
    )
  if (lever) {
    const [, eu, board, uuid] = lever
    const base = eu ? 'https://api.eu.lever.co' : 'https://api.lever.co'
    const id = uuid.toLowerCase()
    return { provider: 'Lever', board, id, url: base + '/v0/postings/' + board + '/' + id + '?mode=json' }
  }
  const smart =
    /^https:\/\/jobs\.smartrecruiters\.com\/([a-z0-9_-]{1,80})\/([1-9]\d{0,17})(?:-([^/]*))?\/?$/i.exec(path)
  if (smart) {
    const [, board, id, slug = ''] = smart
    try {
      if (!/^[\p{L}\p{M}\d._-]{0,300}$/u.test(decodeURIComponent(slug))) return null
    } catch {
      return null
    }
    return {
      provider: 'SmartRecruiters',
      board,
      id,
      url: 'https://api.smartrecruiters.com/v1/companies/' + board + '/postings/' + id,
    }
  }
  return null
}

function cleanText(text: unknown) {
  if (typeof text !== 'string') throw Error()
  // Greenhouse encodes the HTML in JSON. Decode entities without creating
  // an HTML document, loading images or running any code from the posting.
  const names: Record<string, string> = {
    amp: '&',
    quot: '"',
    lt: '<',
    gt: '>',
    apos: "'",
    nbsp: ' ',
    ndash: '–',
    mdash: '—',
    rsquo: '’',
    lsquo: '‘',
    bull: '•',
  }
  function decode(value: string) {
    return value.replace(/&(#\d{1,7}|#x[0-9a-f]{1,6}|[a-z]{2,10});/gi, (whole, key: string) => {
      if (key[0] !== '#') return Object.hasOwn(names, key) ? names[key] : whole
      const n = Number(key.slice(1).replace(/^x/i, '0x'))
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ' '
    })
  }
  return decode(decode(text))
    .replace(/<(script|style)\b[^<>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi, ' ')
    .replace(/<\/?(?:p|li|h[1-6]|br|div|ul|ol|tr)\b[^<>]*>/gi, '\n')
    .replace(/<\/?[a-z][^<>]*>/gi, '')
    .replace(/[\u0000-\u0009\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')
}

function section(heading: unknown, content: unknown) {
  const text = cleanText(content)
  if (!text || !heading) return text
  const title = cleanText(heading)
  return title + (title.endsWith(':') ? '' : ':') + '\n' + text
}

// Read only public posting fields. Treat the entire response as untrusted,
// including the advertised URLs and IDs. No URL from a response is fetched.
function posting(job: PublicJob, raw: string) {
  const data = JSON.parse(raw)
  if (data.id !== job.id && !(Number.isSafeInteger(data.id) && String(data.id) === job.id)) throw Error()
  let title: string
  const body: string[] = []
  if (job.provider === 'Greenhouse') {
    title = cleanText(data.title)
    body.push(cleanText(data.content))
  } else if (job.provider === 'Lever') {
    if (
      data.hostedUrl !== undefined &&
      (typeof data.hostedUrl !== 'string' || publicJob(data.hostedUrl)?.url !== job.url)
    )
      throw Error()
    title = cleanText(data.text)
    body.push(cleanText(data.descriptionPlain ?? data.description ?? ''))
    const lists = data.lists ?? []
    if (!Array.isArray(lists)) throw Error()
    for (const list of lists) body.push(section(list.text, list.content))
    body.push(cleanText(data.additionalPlain ?? data.additional ?? ''))
  } else {
    if (
      data.active !== true ||
      (data.visibility !== undefined && data.visibility !== 'PUBLIC') ||
      data.company?.identifier !== job.board
    )
      throw Error()
    title = cleanText(data.name)
    const sections = data.jobAd.sections
    for (const name of ['jobDescription', 'qualifications', 'additionalInformation']) {
      const part = sections[name]
      if (part) body.push(section(part.title, part.text))
    }
  }
  if (!title || !body.some(Boolean)) throw Error()
  return [title, ...body].filter(Boolean).join('\n')
}

export async function getJob(job: PublicJob, signal: AbortSignal) {
  const r = await fetch(job.url, {
    signal,
    redirect: 'error',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
  })
  if (
    !r.ok ||
    r.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json' ||
    !r.body
  )
    throw Error()
  const reader = r.body.getReader()
  let raw = '',
    size = 0
  const decoder = new TextDecoder('utf-8', { fatal: true })
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.length
      if (size > 512_000) throw Error()
      raw += decoder.decode(value, { stream: true })
    }
  } finally {
    await reader.cancel()
  }
  return posting(job, raw + decoder.decode())
}
