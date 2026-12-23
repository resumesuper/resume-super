export type Facts = { notes: string; context: string; result: string }

const scopePhrase =
  /^(?:for|with|in|on|at|during|across|every|untuk|di|saat|pada|dengan|setiap|selama|bagi) /i

// Only a line break the writer types should start another bullet. Keep the
// raw answers separate for Back and attach optional details to the last line
// without substituting the suggested verbs or changing the writer's facts.
export function original({ notes, context, result }: Facts) {
  let text = notes.trim()
  const detail = context.trim()
  const outcome = result.trim()
  const append = (part: string) => {
    if (!part) return
    if (text) text += /[.!?…]$/.test(text) ? ' ' : '. '
    text += part
  }
  if (text && scopePhrase.test(detail)) text = text.replace(/\.$/, '') + ' ' + detail
  else append(detail)
  append(outcome)
  return text
}

// A first answer can describe only the setting. Ask what the person
// actually did, keeping the place name in their own words.
export function setting(notes: string) {
  return notes
    .trim()
    .match(
      /^(?:(?:I )?(?:only |just )?(?:helped(?: out)?|worked|volunteered) |(?:Saya |Aku )?(?:hanya |cuma )?(?:membantu|bantu|bekerja|kerja) )((?:at|di) [^,.;!?\n]{1,90})\.?$/i,
    )?.[1]
}

// Preserve qualifications, estimates and negations. Only drop the first-person
// subject before recognizable actions. Never infer an outcome or causal link.
function action(text: string, rephrase = false) {
  if (/\b(?:not|never|didn't|didn’t|no|tidak|belum|bukan|tak)\b/i.test(text)) return text
  const phrase = text
    .replace(
      /^I (?=[a-z]+ed\b|(?:took|made|ran|wrote|gave|led|built|sold|taught|kept|set|drew|grew|sent|won|did)\b)/i,
      '',
    )
    .replace(/^(?:Saya|Aku) (?=(?:me|ber|bekerja|belajar|ikut|bantu|urus|buat|catat)\w*)/i, '')
  if (!rephrase) return phrase
  return phrase
    .replace(/^helped out with /i, 'Helped with ')
    .replace(/^took WhatsApp orders\b/i, 'Took orders via WhatsApp')
    .replace(/^menerima pesanan (?:di|lewat) WhatsApp\b/i, 'Menerima pesanan melalui WhatsApp')
    .replace(/\bchecked payments\b/g, 'verified payments')
}
function sentence(text: string) {
  if (!text) return ''
  return (
    text.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase()) + (/[\p{L}\p{N})%]$/u.test(text) ? '.' : '')
  )
}
function lines(text: string) {
  return text
    .split('\n')
    .map((s) =>
      s
        .trim()
        .replace(/^[-•]\s+/, '')
        .replace(/\s+/g, ' '),
    )
    .filter(Boolean)
}

// A time, place or audience phrase can extend the action. A separate detail
// remains a separate sentence, including any result in the applicant’s words.
export function suggestBullet({ notes, context, result }: Facts): string {
  const place = setting(notes)
  const elaborated = place && context.trim() && !context.toLowerCase().includes(place.toLowerCase())
  const tasks = lines(elaborated ? context : notes).map((task) => action(task, true))
  const scope = lines(elaborated ? place! : context)
  if (tasks.length === 1 && scope.length === 1 && scopePhrase.test(scope[0])) {
    tasks[0] =
      tasks[0].replace(/\.$/, '') + ' ' + scope[0].replace(/^[A-Z]/, (letter) => letter.toLowerCase())
    scope.pop()
  }
  const details = [...scope, ...lines(result)].map((line) => action(line))
  return [...tasks, ...details].map(sentence).join(' ')
}

// Suggest only phrases the applicant already used in an approved entry.
// Mention does not imply proficiency, so every addition needs a deliberate click.
export function mentionedSkills(lines: string[]) {
  const phrases =
    /\b(?:customer service|cash handling|food safety|inventory management|team scheduling|data analysis|event planning|public speaking|project management|first aid|digital marketing|graphic design|layanan pelanggan|manajemen stok|analisis data|perencanaan acara|manajemen proyek|desain grafis|pertolongan pertama|Microsoft Excel|Excel|Google Sheets|PowerPoint|QuickBooks|Figma|Canva|Photoshop|AutoCAD|GitHub|JavaScript|Python|SQL|WhatsApp)\b/gi
  const found = new Map<string, string>()
  for (const line of lines) {
    if (/\b(?:not|never|no|without|cannot|tidak|belum|bukan|tak|tanpa)\b|n['’]t\b/i.test(line)) continue
    for (const [phrase] of line.matchAll(phrases)) {
      found.set(phrase.toLowerCase(), phrase)
      if (found.size === 4) break
    }
    if (found.size === 4) break
  }
  return [...found.values()]
}
