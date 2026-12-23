import './interview.css'
import { LIMITS } from './backup'
import { templates, templateId } from './catalog'
import { t } from './locale'
import { entry, section, type Entry, type Resume } from './model'
import { renderPaper } from './paper-preview'
import { $, escape, guide, icon } from './ui'
import { mentionedSkills, original, setting, suggestBullet, type Facts } from './interview-writing'
import { followUp } from './ai-coach'
import { reviewExit } from './review-exit'

type Path = 'work' | 'project' | 'family' | 'volunteer'
type Story = Facts & { path: Path; item: Entry; recheck?: boolean }
type Step =
  'goal' | 'path' | 'tasks' | 'bullet' | 'details' | 'stories' | 'school' | 'skills' | 'contact' | 'review'
type Button = () => void
type Field = { value: string; update: (text: string) => void }
type Question = {
  title: string
  hint: string
  body: string
  previous: Button
  next: Button
  primary?: string
}

const say = (en: string, id: string) => (document.documentElement.lang === 'id' ? id : en)
const kind = (path: Path) => (path === 'family' ? 'work' : path)
const details = (item: Entry) =>
  [item.title, item.subtitle, item.dates, ...item.lines].filter((s) => s.trim())
const emptyStory = (): Story => ({ path: 'work', notes: '', context: '', result: '', item: entry('work') })

function toEntry({ item }: Story): Entry {
  const lines = item.lines[0].split('\n')
  return lines.length > LIMITS.lines ? item : { ...item, lines }
}

// Only completed answers become resume fields. Working notes, examples and
// suggestions are deliberately kept outside the portable document.
export function interview(
  dialog: HTMLDialogElement,
  data: Resume,
  finish: (data: Resume) => void,
  back: () => void,
  prompt?: string,
): void {
  const profile = { ...data.profile }
  const school = entry('school')
  const skills = entry('skills')
  const stories: Story[] = []
  let story = emptyStory()
  let removed: { index: number; entry: Story } | undefined
  let editing = false
  let reviewFrom: 'stories' | 'contact' = 'contact'
  let frame = 0
  const columns = [
    say('Goal', 'Tujuan'),
    say('Experience', 'Pengalaman'),
    say('Education', 'Pendidikan'),
    say('Skills', 'Keahlian'),
    say('Contact', 'Kontak'),
    say('Review', 'Periksa'),
  ]
  const stepIndex: Record<Step, number> = {
    goal: 0,
    path: 1,
    tasks: 1,
    bullet: 1,
    details: 1,
    stories: 1,
    school: 2,
    skills: 3,
    contact: 4,
    review: 5,
  }
  const experienceSteps = {
    path: say('Choose', 'Pilih'),
    tasks: say('Task', 'Tugas'),
    bullet: say('Wording', 'Kalimat'),
    details: say('Details', 'Detail'),
    stories: say('Review', 'Periksa'),
  }
  let step: Step = 'goal'
  let stopQuestions: (() => void) | undefined
  const paths = {
    work: say('A job or internship', 'Pekerjaan atau magang'),
    family: say('Helping family or a small business', 'Membantu keluarga atau usaha kecil'),
    volunteer: say('Volunteering or community work', 'Kegiatan sukarela atau komunitas'),
    project: say('A school or personal project', 'Proyek sekolah atau pribadi'),
  }
  const layout = templateId(data.design.template)
  const label = templates.find((item) => item.id === layout)!.name
  const root = document.createElement('div')
  root.className = 'interview'
  root.translate = false
  root.innerHTML = `<div class="interview-bar">
    <h2 id="dialog-title">${icon('pencil')}${say('Guide me', 'Pandu saya')}</h2>
    <button class="ui-button ui-quiet interview-toggle" type="button" aria-expanded="false" aria-controls="interview-preview">${icon('eye')}${say('Preview', 'Pratinjau')}</button>
    <button class="ui-icon" type="button" aria-label="${say('Cancel', 'Batal')}">${icon('x')}</button>
  </div>
  <form autocomplete="off" novalidate></form>
  <div id="interview-preview" class="interview-stage" aria-hidden="true">
    <div class="interview-paper"></div>
    <span><b>${escape(t(label))}</b><span class="interview-caption"></span></span>
    <span class="sr"></span>
  </div>`
  dialog.replaceChildren(root)
  const form = $<HTMLFormElement>('form', root)
  const paper = $('.interview-paper', root)
  const toggle = $('.interview-toggle', root)
  function revealAnswer() {
    const focus = document.activeElement
    if (focus instanceof HTMLElement && form.contains(focus)) {
      focus.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    }
  }
  const resize = new ResizeObserver(revealAnswer)
  resize.observe(form)
  function hasAnswers() {
    const keys = Object.keys(profile) as (keyof typeof profile)[]
    return (
      keys.some((key) => profile[key] !== data.profile[key]) ||
      stories.length > 0 ||
      [school, skills, story.item].some((item) => details(item).length) ||
      !!(story.notes.trim() || story.context.trim() || story.result.trim())
    )
  }
  const guard = reviewExit(dialog, root, hasAnswers, {
    question: say('Leave without saving your answers?', 'Keluar tanpa menyimpan jawaban Anda?'),
    keep: say('Keep writing', 'Lanjutkan menulis'),
    discard: say('Discard answers', 'Buang jawaban'),
  })
  $('.interview-bar .ui-icon', root).onclick = () => guard.exit()
  toggle.onclick = () => {
    const active = root.classList.toggle('show-paper')
    toggle.setAttribute('aria-expanded', String(active))
    $('#interview-preview', root).setAttribute('aria-hidden', String(!active))
    $('.sr', root).textContent = active ? paper.textContent : ''
    toggle.innerHTML = active
      ? icon('pencil') + say('Questions', 'Pertanyaan')
      : icon('eye') + say('Preview', 'Pratinjau')
  }
  function cleanup() {
    resize.disconnect()
    guard.dispose()
    stopQuestions?.()
    cancelAnimationFrame(frame)
    dialog.removeEventListener('close', cancel)
    root.remove()
  }
  function cancel() {
    if (!dialog.open || !root.isConnected) cleanup()
  }
  dialog.addEventListener('close', cancel)

  function documentData(): Resume {
    const sections = data.sections.map((s) => ({ ...s }))
    const list = [...stories]
    if (['tasks', 'bullet', 'details'].includes(step)) {
      const index = list.findIndex((s) => s.item.id === story.item.id)
      if (index === -1) list.push(story)
      else list[index] = story
    }
    for (const type of ['work', 'volunteer', 'project', 'school', 'skills'] as const) {
      const records =
        type === 'skills'
          ? [skills]
          : type === 'school'
            ? [school]
            : list.filter((record) => kind(record.path) === type).map(toEntry)
      const content = records.filter((item) => details(item).length)
      if (!content.length) continue
      const existing = sections.find((s) => s.kind === type)
      if (existing) {
        existing.entries = content
        existing.hidden = false
      } else {
        const block = section(type, ...content)
        block.label = t(block.label)
        sections.push(block)
      }
    }
    return { ...data, profile, sections }
  }

  function paint() {
    const preview = documentData()
    const started =
      profile.role.trim() || preview.sections.some((s) => s.entries.some((e) => details(e).length))
    const placeholder = !!started && !profile.fullName.trim() && stepIndex[step] < stepIndex.contact
    if (placeholder) preview.profile = { ...profile, fullName: say('Your name', 'Nama Anda') }
    paper.classList.toggle('interview-placeholder', placeholder)
    const rendered = renderPaper(paper, preview, layout)
    if (!rendered) {
      paper.innerHTML = `<img alt="" src="${guide(layout)}">`
    }
    const caption = rendered
      ? say('First page preview', 'Pratinjau halaman pertama')
      : say('Template guide', 'Panduan templat')
    const tag = $('.interview-caption', root)
    if (tag.textContent !== caption) tag.textContent = caption
  }

  const buttons: Button[] = []
  const fields: Field[] = []
  function button(content: string, click: Button, styles = 'ui-button', attrs = '') {
    const index = buttons.push(click) - 1
    return `<button type="button" class="${styles}" data-answer="${index}" ${attrs}>${content}</button>`
  }
  function field(
    name: string,
    label: string,
    value: string,
    update: Field['update'],
    placeholder = '',
    type = 'text',
  ) {
    fields.push({ value, update })
    const attrs = `class="ui-input" id="answer-${name}" name="${name}" placeholder="${escape(placeholder)}"`
    return `<label for="answer-${name}">${label}</label>${
      type === 'textarea'
        ? `<textarea ${attrs} rows="4" maxlength="${name === 'bullet' ? 10000 : 3000}"></textarea>`
        : `<input ${attrs} type="${type}" maxlength="240">`
    }`
  }
  function itemFields(item: Entry, title: string, org: string, example: string) {
    return (
      field('title', title, item.title, (v) => (item.title = v), example) +
      field('subtitle', org, item.subtitle, (v) => (item.subtitle = v)) +
      field(
        'dates',
        say('When', 'Periode'),
        item.dates,
        (v) => (item.dates = v),
        say('2024 – Present', '2024 – Sekarang'),
      )
    )
  }
  function summary(label: string, values: string[], open: Button) {
    const lines = values.filter((value) => value.trim()).map(escape)
    const missingContact = label === columns[4] && !profile.email.trim() && !profile.phone.trim()
    if (missingContact)
      lines.push(
        say(
          'Add an email or phone so employers can reach you.',
          'Tambahkan email atau nomor telepon agar perekrut bisa menghubungi Anda.',
        ),
      )
    return button(
      `<span><b>${label}</b><span>${lines.join('<br>') || say('Add details', 'Tambah detail')}</span></span>${icon('pencil')}`,
      open,
      'ui-button interview-line' + (missingContact ? ' needs-contact' : ''),
    )
  }
  function visit(destination: Step) {
    editing = true
    show(destination)
  }
  const progress = (destination: Step) => show(editing ? 'review' : destination)
  function reviewStory(saved: Story, destination: 'tasks' | 'details' = 'tasks') {
    story = structuredClone(saved)
    show(destination)
  }
  // Only this entry is a working copy. Keep the rest of the guide intact.
  function leaveStory(next: Button) {
    const previous = stories.find((s) => s.item.id === story.item.id)
    const values = (s: Story) => [
      s.notes,
      s.context,
      s.result,
      s.item.title,
      s.item.subtitle,
      s.item.dates,
      s.item.lines[0],
    ]
    const prior = previous && values(previous)
    const changed = values(story).some((text, i) => (prior ? text !== prior[i] : !!text.trim()))
    function leave() {
      story = emptyStory()
      next()
    }
    if (!changed) return leave()
    guard.confirm(leave, {
      question: previous
        ? say('Discard your changes to this experience?', 'Buang perubahan pada pengalaman ini?')
        : say('Discard this unfinished experience?', 'Buang pengalaman yang belum selesai ini?'),
      keep: say('Keep writing', 'Lanjutkan menulis'),
      discard: say('Discard changes', 'Buang perubahan'),
    })
  }
  function removeStory(index: number) {
    removed = { index, entry: stories.splice(index, 1)[0] }
    show('stories')
  }
  function undoRemoval() {
    if (removed) stories.splice(removed.index, 0, removed.entry)
    removed = undefined
    show('stories')
  }
  function saveStory() {
    const index = stories.findIndex((saved) => saved.item.id === story.item.id)
    if (details(story.item).length) {
      if (index < 0) stories.push(story)
      else stories[index] = story
    } else if (index >= 0) {
      story = emptyStory()
      removeStory(index)
      return
    }
    story = emptyStory()
    show('stories')
  }
  function tip(text: string) {
    return `<div class="interview-tip">${icon('tip')}<span>${escape(text)}</span></div>`
  }

  function fact(key: keyof Facts, value: string) {
    if (story[key] === value) return
    const bullet = story.item.lines[0]
    const automatic = bullet === original(story) || bullet === suggestBullet(story)
    story[key] = value
    // A correction invalidates any wording derived from the previous facts.
    // Preserve a hand edit and flag it for review instead of overwriting it.
    story.recheck = !automatic
    if (automatic) story.item.lines[0] = original(story)
  }
  function addText(name: string, text: string) {
    const input = $<HTMLTextAreaElement>(`[name=${name}]`, form)
    input.value = text
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.focus()
  }
  function skillOptions() {
    const options = mentionedSkills(stories.map((s) => s.item.lines[0]))
    if (!options.length) return ''
    return `<div class="interview-skill-options"><p>${say('You mentioned these earlier. Select only the ones you feel confident using.', 'Anda menyebutkan ini sebelumnya. Pilih hanya yang Anda kuasai.')}</p>${options
      .map((value) =>
        button(
          icon('plus') + escape(value),
          () => {
            const current = skills.lines[0]
            const separator = !current.trim() || /,\s*$/.test(current) ? '' : ', '
            addText('skills', current + separator + value)
          },
          'ui-button',
          `data-skill="${escape(value)}"`,
        ),
      )
      .join('')}</div>`
  }
  function optionalDetails() {
    const context = field(
      'context',
      say('Who, when or another detail', 'Siapa, kapan, atau detail lain'),
      story.context,
      (v) => fact('context', v),
      {
        family: say('on busy weekends', 'saat akhir pekan yang ramai'),
        volunteer: say('for children in our neighborhood', 'untuk anak-anak di lingkungan kami'),
        work: say('for the evening shift', 'untuk tim sore'),
        project: say('for the school robotics club', 'untuk klub robotika sekolah'),
      }[story.path],
    )
    const result = field(
      'result',
      say('What changed afterwards?', 'Apa yang berubah setelahnya?'),
      story.result,
      (v) => fact('result', v),
      say('Describe what you noticed.', 'Ceritakan hasil yang Anda lihat.'),
    )
    return `<details class="interview-extra" ${story.context || story.result ? 'open' : ''}>
      <summary data-details>${say('Add details or a result (optional)', 'Tambah detail atau hasil (opsional)')}</summary>
      ${context}<div data-coach></div>${result}
    </details>`
  }

  function question(): Question {
    const { item, path, notes } = story
    const saved = stories.some((s) => s.item.id === item.id)
    const editingBack = () => show('review')
    const choose = (value: Path) => {
      story.path = value
      show('tasks')
    }
    switch (step) {
      case 'goal':
        return {
          title: say('What job would you like?', 'Pekerjaan apa yang Anda inginkan?'),
          hint: say(
            'Use the title from a job post or write a role you’re interested in. You can leave it blank for now.',
            'Tulis posisi dari lowongan atau pekerjaan yang Anda minati. Boleh dikosongkan dulu.',
          ),
          body:
            field(
              'role',
              say('Job title', 'Posisi yang dituju'),
              profile.role,
              (v) => (profile.role = v),
              say('For example, Customer Service Assistant', 'Misalnya, Staf Layanan Pelanggan'),
            ) +
            tip(
              say(
                'Even if this is your first job, a school project or helping out at home can show what you can do.',
                'Meski baru pertama kali melamar, proyek sekolah atau membantu di rumah bisa menunjukkan kemampuan Anda.',
              ),
            ),
          previous: editing
            ? editingBack
            : () =>
                guard.exit(() => {
                  cleanup()
                  back()
                }),
          next: () => progress(stories.length ? 'stories' : 'path'),
        }
      case 'path':
        return {
          title: say('What have you done before?', 'Apa yang pernah Anda lakukan?'),
          hint: say(
            'Choose one to start. You can add more later.',
            'Pilih satu dulu. Anda bisa menambahkan yang lain nanti.',
          ),
          body: (Object.keys(paths) as Path[])
            .map((key) =>
              button(
                icon(key === 'family' ? 'profile' : key) + `<span>${paths[key]}</span>` + icon('next'),
                () => choose(key),
                'ui-button interview-path',
                `data-path="${key}"`,
              ),
            )
            .join(''),
          previous: () => leaveStory(() => show(stories.length || editing ? 'stories' : 'goal')),
          next: () => leaveStory(() => progress('school')),
          primary: editing
            ? say('Back to review', 'Kembali ke ulasan')
            : stories.length
              ? say('Go to education', 'Ke pendidikan')
              : say('Start with my education', 'Mulai dari pendidikan'),
        }
      case 'tasks':
        return {
          title: {
            family: say('What did they count on you for?', 'Apa yang mereka percayakan kepada Anda?'),
            work: say('What did you do at work?', 'Apa yang Anda lakukan saat bekerja?'),
            project: say('What did you make or solve?', 'Apa yang Anda buat atau selesaikan?'),
            volunteer: say('How did you help out?', 'Bagaimana Anda membantu?'),
          }[path],
          hint: say(
            'Describe one task in your own words. Only include numbers you know.',
            'Ceritakan satu tugas dengan kata-kata sendiri. Gunakan angka yang Anda ketahui saja.',
          ),
          body:
            field(
              'tasks',
              say('Your contribution', 'Kontribusi Anda'),
              notes,
              (value) => fact('notes', value),
              {
                family: say(
                  'I took WhatsApp orders, checked payments and packed food for pickup.',
                  'Saya menerima pesanan lewat WhatsApp, mengecek pembayaran, dan mengemas makanan.',
                ),
                work: say(
                  'I showed new staff how to use the booking system.',
                  'Saya mengajari staf baru cara memakai sistem reservasi.',
                ),
                volunteer: say(
                  'I planned weekend reading sessions at the local library.',
                  'Saya merencanakan sesi membaca setiap akhir pekan di perpustakaan.',
                ),
                project: say(
                  'I built a website for the school robotics club.',
                  'Saya membuat situs untuk klub robotika sekolah.',
                ),
              }[path],
              'textarea',
            ) +
            optionalDetails() +
            (prompt && data.profile.role === profile.role ? tip(prompt) : ''),
          previous: () => (saved ? leaveStory(() => show('stories')) : show('path')),
          next: () => show(original(story) || item.lines[0].trim() ? 'bullet' : 'details'),
        }
      case 'bullet': {
        const suggestion = suggestBullet(story)
        const words = original(story)
        const apply = (text: string) => addText('bullet', text)
        return {
          title: say('How should it read?', 'Bagaimana sebaiknya ditulis?'),
          hint: story.recheck
            ? say(
                'You changed an answer. Check your earlier edit. Each new line starts a bullet.',
                'Anda mengubah jawaban. Periksa suntingan sebelumnya. Tiap baris baru menjadi satu poin.',
              )
            : say(
                'Check the facts and edit the wording. Each new line starts a bullet.',
                'Periksa fakta dan sunting kalimatnya. Tiap baris baru menjadi satu poin.',
              ),
          body:
            field(
              'bullet',
              say('On your resume', 'Di CV Anda') + '<span class="interview-count" role="status"></span>',
              item.lines[0],
              (v) => {
                item.lines[0] = v
                story.recheck = false
              },
              '',
              'textarea',
            ) +
            button(
              say('Combine into one bullet', 'Gabungkan jadi satu poin'),
              () =>
                apply(
                  item.lines[0]
                    .split('\n')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .join(' '),
                ),
              'ui-button ui-quiet',
              'data-combine hidden',
            ) +
            (suggestion && (suggestion !== words || item.lines[0] !== words)
              ? `<div class="interview-suggestion"><b>${say('Suggested wording', 'Saran kalimat')}</b><p>${escape(suggestion)}</p>${button(icon('check') + say('Use suggestion', 'Gunakan saran'), () => apply(suggestion))}
              ${button(say('Use my words', 'Gunakan kalimat saya'), () => apply(words), 'ui-button ui-quiet')}</div>`
              : ''),
          previous: () => show('tasks'),
          primary: say('Confirm wording', 'Konfirmasi teks'),
          next: () => show('details'),
        }
      }
      case 'details':
        return {
          title:
            path === 'project'
              ? say('What was the project?', 'Apa nama proyeknya?')
              : say('Where did you do this?', 'Di mana Anda melakukannya?'),
          hint: say(
            'A simple description works if you didn’t have an official title. Leave out anything you’re unsure of.',
            'Jika tidak ada jabatan resmi, cukup tulis deskripsi singkat. Kosongkan yang belum pasti.',
          ),
          body: itemFields(
            item,
            path === 'project' ? say('Project name', 'Nama proyek') : say('Your role', 'Peran Anda'),
            path === 'project'
              ? say('School or team', 'Sekolah atau tim')
              : say('Business or organization', 'Usaha atau organisasi'),
            {
              family: say('Food stall assistant', 'Asisten warung makan'),
              work: say('Sales assistant', 'Staf penjualan'),
              volunteer: say('Volunteer tutor', 'Relawan pengajar'),
              project: say('Robotics club website', 'Situs klub robotika'),
            }[path],
          ),
          previous: () => show(original(story) || item.lines[0].trim() ? 'bullet' : 'tasks'),
          next: saveStory,
          primary: saved
            ? say('Update experience', 'Perbarui pengalaman')
            : say('Add experience', 'Tambah pengalaman'),
        }
      case 'stories':
        return {
          title: say('Anything else to add?', 'Ada yang ingin ditambahkan?'),
          hint:
            stories.length && !editing
              ? say(
                  'Continue to education or review now and finish in the editor.',
                  'Lanjut ke pendidikan atau periksa sekarang dan selesaikan di editor.',
                )
              : say(
                  'You can add another experience or edit an entry below.',
                  'Anda bisa menambah pengalaman lain atau menyunting entri berikut.',
                ),
          body:
            stories
              .map(
                (s, index) =>
                  `<div class="interview-row">${summary(paths[s.path], details(s.item), () => reviewStory(s))}
            ${button(
              icon('delete'),
              () => removeStory(index),
              'ui-icon',
              `aria-label="${say('Remove experience', 'Hapus pengalaman')} ${index + 1}"`,
            )}</div>`,
              )
              .join('') +
            (stories.length < LIMITS.entries
              ? button(
                  icon('plus') +
                    (stories.length
                      ? say('Add another', 'Tambah lagi')
                      : say('Add experience', 'Tambah pengalaman')),
                  () => show('path'),
                  'ui-button interview-add',
                ) +
                (removed
                  ? button(
                      icon('undo') + say('Undo removal', 'Urungkan penghapusan'),
                      undoRemoval,
                      'ui-button ui-quiet',
                    )
                  : '')
              : '') +
            (stories.length && !editing
              ? button(
                  say('Review now', 'Periksa sekarang'),
                  () => {
                    reviewFrom = 'stories'
                    show('review')
                  },
                  'ui-button',
                  'data-early-review',
                )
              : ''),
          primary: editing
            ? say('Back to review', 'Kembali ke ulasan')
            : say('Go to education', 'Ke pendidikan'),
          previous: () => {
            if (editing) editingBack()
            else if (stories.length) reviewStory(stories[stories.length - 1], 'details')
            else show('path')
          },
          next: () => progress('school'),
        }
      case 'school':
        return {
          title: say('What have you studied?', 'Apa yang Anda pelajari?'),
          hint: say(
            'Include a degree, a course or your most recent school. Still studying? Add your expected graduation year.',
            'Tuliskan gelar, kursus, atau sekolah terakhir Anda. Jika masih belajar, tambahkan perkiraan tahun kelulusan.',
          ),
          body: itemFields(
            school,
            say('Degree or course', 'Gelar atau kursus'),
            say('School or university', 'Sekolah atau universitas'),
            say('Business administration', 'Administrasi bisnis'),
          ),
          previous: editing ? editingBack : () => show(stories.length ? 'stories' : 'path'),
          next: () => progress('skills'),
        }
      case 'skills':
        return {
          title: say('What can you do well?', 'Apa yang Anda kuasai?'),
          hint: say(
            'Think of things people ask you to do. List skills, languages or tools you know, separated by commas.',
            'Pikirkan hal yang sering diminta orang lain dari Anda. Tulis keahlian, bahasa, atau alat yang Anda kuasai, pisahkan dengan koma.',
          ),
          body:
            field(
              'skills',
              say('Skills', 'Keahlian'),
              skills.lines[0],
              (v) => (skills.lines[0] = v),
              say('Customer service, Excel, scheduling', 'Layanan pelanggan, Excel, penjadwalan'),
              'textarea',
            ) + skillOptions(),
          previous: editing ? editingBack : () => show('school'),
          next: () => progress('contact'),
        }
      case 'contact':
        return {
          title: say('How can an employer reach you?', 'Bagaimana perusahaan bisa menghubungi Anda?'),
          hint: say(
            'Share only what you want on your resume. You can add links and a photo in the editor.',
            'Isi hanya yang ingin ditampilkan di CV. Anda bisa menambah tautan dan foto di editor.',
          ),
          body:
            field(
              'fullName',
              say('Full name', 'Nama lengkap'),
              profile.fullName,
              (v) => (profile.fullName = v),
            ) +
            field('email', say('Email', 'Email'), profile.email, (v) => (profile.email = v), '', 'email') +
            field('phone', say('Phone', 'Telepon'), profile.phone, (v) => (profile.phone = v), '', 'tel') +
            field(
              'address',
              say('City or region', 'Kota atau wilayah'),
              profile.address,
              (v) => (profile.address = v),
            ),
          previous: editing ? editingBack : () => show('skills'),
          next: () => {
            if (!editing) reviewFrom = 'contact'
            show('review')
          },
          primary: say('Review', 'Periksa'),
        }
      case 'review':
        return {
          title: say('Review your draft', 'Periksa draf Anda'),
          hint: say(
            'Select any answer to change it. Create your resume to save it in this browser and continue editing.',
            'Pilih jawaban untuk mengubahnya. Buat CV untuk menyimpannya di peramban ini dan lanjut menyunting.',
          ),
          body:
            summary(columns[4], [profile.fullName, profile.email, profile.phone, profile.address], () =>
              visit('contact'),
            ) +
            summary(columns[0], [profile.role], () => visit('goal')) +
            summary(
              columns[1],
              stories.map((s) => details(s.item).join('\n')),
              () => visit(stories.length ? 'stories' : 'path'),
            ) +
            summary(columns[2], details(school), () => visit('school')) +
            summary(columns[3], skills.lines, () => visit('skills')),
          previous: () => show(reviewFrom),
          next: () => {
            const result = documentData()
            cleanup()
            finish(result)
          },
          primary: say('Create resume', 'Buat CV'),
        }
    }
  }

  function show(destination: Step) {
    stopQuestions?.()
    stopQuestions = undefined
    step = destination
    if (step === 'review') editing = false
    buttons.length = 0
    fields.length = 0
    const q = question()
    const educationPath = step === 'path' && !editing
    const answered = [
      profile.role.trim(),
      stories.length,
      details(school).length,
      details(skills).length,
      profile.email.trim() || profile.phone.trim(),
    ]
    const i = stepIndex[step]
    const phases = Object.keys(experienceSteps)
    const substep = phases.indexOf(step)
    const part =
      substep >= 0 ? columns[i] + ' · ' + experienceSteps[step as keyof typeof experienceSteps] : columns[i]
    const fraction = substep >= 0 ? (substep + 1) / phases.length : 1
    const previous = button(icon('back') + say('Back', 'Kembali'), q.previous, 'ui-button ui-quiet')
    form.innerHTML = `<div id="interview-progress" class="interview-progress" style="--fraction:${fraction}">
      <b>${part}</b><span>${say('Part', 'Bagian')} ${i + 1} ${say('of', 'dari')} ${columns.length}</span>
      <div aria-hidden="true">${columns.map((_, index) => `<i class="${index === i ? 'current' : answered[index] ? 'done' : ''}"></i>`).join('')}</div>
    </div>
    <div class="interview-scroll">
      <h3 tabindex="-1" id="interview-question">${q.title}</h3>
      <p id="interview-hint">${q.hint}</p>
      ${q.body}
      ${educationPath ? `<button class="ui-button interview-path" data-path="study" type="submit">${icon('school')}<span></span>${icon('next')}</button>` : ''}
    </div>
    <div class="interview-nav">${previous}
      ${educationPath ? '' : `<button class="ui-button ${step === 'path' ? 'ui-quiet' : 'ui-primary'}" type="submit"><span></span>${icon(step === 'review' ? 'check' : 'next')}</button>`}
    </div>`
    const primary = $('button[type=submit] span', form)
    primary.textContent = q.primary ?? say('Next', 'Lanjut')
    function updateLabel() {
      if (step === 'bullet') {
        const count = toEntry(story).lines.filter((line) => line.trim()).length
        $('[data-combine]', form).hidden = count < 2
        const label = $('.interview-count', form)
        const text = say(count + (count === 1 ? ' bullet' : ' bullets'), count + ' poin')
        if (label.textContent !== text) label.textContent = text
      }
      if (step === 'skills') {
        const current = skills.lines[0].toLowerCase()
        for (const option of form.querySelectorAll<HTMLButtonElement>('button[data-skill]')) {
          const skill = option.dataset.skill!
          option.disabled = current.includes(skill.toLowerCase()) || current.length + skill.length + 2 > 3000
        }
      }
    }
    const inputs = form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('.ui-input')
    inputs.forEach((input, index) => {
      const field = fields[index]
      input.value = field.value
      input.oninput = () => {
        field.update(input.value)
        updateLabel()
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(paint)
      }
    })
    updateLabel()
    form.querySelectorAll<HTMLButtonElement>('[data-answer]').forEach((button) => {
      button.onclick = buttons[Number(button.dataset.answer)]
    })
    form.onsubmit = (event) => {
      event.preventDefault()
      event.stopPropagation()
      q.next()
    }
    if (step === 'tasks') {
      const context = $<HTMLInputElement>('#answer-context', form)
      const label = $('label[for=answer-context]', form)
      const hint = label.textContent
      const example = context.placeholder
      const promptDetail = () => {
        const placeOnly = setting(story.notes)
        label.textContent = placeOnly
          ? say('What did you handle yourself?', 'Apa yang Anda tangani sendiri?')
          : hint
        context.placeholder = placeOnly ? '' : example
      }
      promptDetail()
      inputs[0].addEventListener('input', promptDetail)
      stopQuestions = followUp($('[data-coach]', form), story.path, context)
    }
    cancelAnimationFrame(frame)
    paint()
    if (!dialog.open) dialog.showModal()
    const focus =
      step === 'contact' &&
      editing &&
      profile.fullName.trim() &&
      !profile.email.trim() &&
      !profile.phone.trim()
        ? $('#answer-email', form)
        : (inputs[0] ?? $('h3', form))
    focus.setAttribute(
      'aria-describedby',
      inputs.length
        ? 'interview-progress interview-question interview-hint'
        : 'interview-progress interview-hint',
    )
    focus.focus({ preventScroll: true })
    revealAnswer()
  }
  show('goal')
}
