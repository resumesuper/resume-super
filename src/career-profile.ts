import { portfolio } from './catalog'
import { type Draft } from './storage'
import { canBeProfile } from './profile-store'
import { kinds, type Resume } from './model'
import { t } from './locale'
import { $, escape, icon } from './ui'
import { terms } from './job-terms'
import { tailor } from './ai-tailor'
import { negated } from './job-evidence'
import { renderPaper } from './paper-preview'
import { reviewExit } from './review-exit'
import { applicationCopy, profileSelection, type Selection } from './career-copy'
import './career-profile.css'

type Actions = {
  choose: (id: string | undefined) => void
  create: (guided: boolean) => void
  edit: (id: string) => void
  apply: (source: Draft, data: Resume) => void
  studio: (source: Draft, data: Resume, restore: () => void) => void
}

const say = (en: string, id: string) => (document.documentElement.lang === 'id' ? id : en)
const nameOf = (draft: Draft) => escape(draft.data.name || t('My Resume'))
const title = (heading: string) => `<header>
  <span class="career-mark">${icon('profile')}</span>
  <h2 id="dialog-title" tabindex="-1">${heading}</h2>
  <button type="button" class="ui-icon career-close" aria-label="${say('Close', 'Tutup')}">${icon('x')}</button>
</header>`

export function careerProfile(
  dialog: HTMLDialogElement,
  drafts: Draft[],
  masterId: string | undefined,
  actions: Actions,
) {
  const resumes = drafts.filter(canBeProfile)
  const master = resumes.find((d) => d.id === masterId)
  let active: HTMLElement
  let comparison: ReturnType<typeof tailor> | undefined
  let guard: ReturnType<typeof reviewExit>
  let openingStudio = false
  function leave() {
    comparison?.clear()
    if (dialog.contains(active)) dialog.close()
  }

  // Discard job text on dismissal, including Escape. A queued close from
  // the previous view may arrive after this dialog has already reopened.
  function cleanup() {
    if (dialog.open && dialog.contains(active)) return
    if (openingStudio) {
      openingStudio = false
      active.remove()
      return
    }
    dialog.removeEventListener('close', cleanup)
    window.removeEventListener('pagehide', leave)
    comparison?.clear()
    active.remove()
  }

  function show(root: HTMLElement, changed = () => false) {
    active = root
    dialog.replaceChildren(root)
    guard?.dispose()
    guard = reviewExit(dialog, root, changed, {
      question: say('Discard your changes to this copy?', 'Buang perubahan pada salinan ini?'),
      keep: say('Keep editing', 'Lanjutkan mengedit'),
      discard: say('Discard changes', 'Buang perubahan'),
    })
    $('.career-close', root).onclick = () => guard.exit()
    if (!dialog.open) dialog.showModal()
    $('#dialog-title', root).focus({ preventScroll: true })
    dialog.addEventListener('close', cleanup)
  }

  function leaveCopy(next: () => void) {
    guard.exit(() => {
      dialog.close()
      next()
    })
  }

  function picker(back?: () => void, changed?: () => boolean) {
    const dates = new Intl.DateTimeFormat(document.documentElement.lang, {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
    const root = document.createElement('div')
    root.className = 'career career-picker'
    root.translate = false
    root.innerHTML = `${title(say('My profile', 'Profil saya'))}
      <div class="career-pane">
        <div class="career-intro">
          <h3>${say('One resume to reuse', 'Satu CV untuk berbagai lamaran')}</h3>
          <p>${say('Your profile is a resume in this browser. Choose which details to copy for each job. No sign-in needed.', 'Profil Anda adalah CV yang tersimpan di peramban ini. Pilih bagian yang ingin disalin untuk tiap lowongan. Tidak perlu masuk.')}</p>
        </div>
        ${
          resumes.length
            ? `<h4>${say('Choose a resume as your profile', 'Pilih CV untuk dijadikan profil')}</h4>
        ${resumes
          .map((doc, i) => {
            const edited = doc.updatedAt <= 8640000000000000 ? dates.format(doc.updatedAt) : ''
            const summary = [doc.data.profile.fullName, doc.data.profile.role, edited]
              .filter(Boolean)
              .join(' · ')
            return `<button type="button" class="ui-button career-document" data-candidate="${i}">
            ${icon('page')} <span><strong>${nameOf(doc)}</strong>${summary ? `<small>${escape(summary)}</small>` : ''}</span>
            ${doc === master ? `<small>${say('Current', 'Aktif')}</small>${icon('check')}` : icon('next')}
          </button>`
          })
          .join('')}`
            : ''
        }
        <h4>${say('Create a new profile', 'Buat profil baru')}</h4>
        <div class="career-start">
          <button class="ui-button ui-primary" type="button" data-guided>${icon('next')}${say('Guide me', 'Pandu saya')}</button>
          <button class="ui-button" type="button" data-blank>${icon('fresh')}${say('Start blank', 'Mulai dari awal')}</button>
        </div>
        ${
          master
            ? `<div class="career-unlink">
          <button class="ui-button ui-quiet" type="button" data-forget>${say('Unlink profile', 'Lepas profil')}</button>
          <small>${say('Keeps all your resumes.', 'Semua CV tetap tersimpan.')}</small>
        </div>`
            : ''
        }
      </div>
      ${back ? `<div class="career-foot"><button type="button" class="ui-button" data-return>${icon('back')}${say('Back to application', 'Kembali ke lamaran')}</button></div>` : ''}`
    root.querySelectorAll<HTMLButtonElement>('[data-candidate]').forEach((button, i) => {
      button.onclick = () => {
        if (master === resumes[i] && back) return back()
        leaveCopy(() => actions.choose(resumes[i].id))
      }
    })
    $('[data-guided]', root).onclick = () => leaveCopy(() => actions.create(true))
    $('[data-blank]', root).onclick = () => leaveCopy(() => actions.create(false))
    if (master) $('[data-forget]', root).onclick = () => leaveCopy(() => actions.choose(undefined))
    if (back) $('[data-return]', root).onclick = back
    show(root, changed)
  }

  function compose(source: Draft) {
    const root = document.createElement('div')
    root.translate = false
    root.className = 'career career-compose'
    const data = source.data
    const groups = profileSelection(data)
    const hasImages =
      portfolio(data.design.template) &&
      groups.some((g) => g.records.some((r) => r.heading && r.source.image))
    const hasPhoto = !data.design.hidePhoto && data.photo.startsWith('data:')
    root.innerHTML = `${title(say('Tailor my resume', 'Sesuaikan CV saya'))}
      <div class="career-columns">
        <div class="career-pane">
          <div class="career-source">
            <span><small>${say('My profile · Source resume', 'Profil saya · CV utama')}</small><strong>${nameOf(source)}</strong></span>
            <button class="ui-button" type="button" data-edit>${icon('pencil')}${say('Edit profile', 'Edit profil')}</button>
            <button class="ui-button ui-quiet" type="button" data-switch>${say('Change', 'Ganti')}</button>
          </div>
          <p>${say('Choose what to copy. Your source resume stays unchanged.', 'Pilih yang ingin disalin. CV utama Anda tidak akan berubah.')}</p>
          <div class="career-fields">
            <label>${say('Job title', 'Posisi')}<input class="ui-input" autocomplete="off" data-role maxlength="240" value="${escape(data.profile.role)}"></label>
            <label>${say('Company (optional)', 'Perusahaan (opsional)')}<input class="ui-input" autocomplete="off" data-company maxlength="160"></label>
          </div>
          <label class="career-choice"><input type="checkbox" data-letter>${say('Add a matching cover letter', 'Tambahkan surat lamaran senada')}</label>
          <small data-letter-note></small>
          ${hasImages ? `<label class="career-choice"><input type="checkbox" data-project-images>${say('Include project images', 'Sertakan gambar proyek')}</label>` : ''}
          ${hasPhoto ? `<label class="career-choice"><input type="checkbox" checked data-photo>${say('Include my photo', 'Sertakan foto saya')}</label>` : ''}
          ${
            groups.length
              ? `<details class="career-match">
            <summary>${icon('tip')}${say('Find matches in a job posting', 'Cari kecocokan dengan lowongan')}${icon('down')}</summary>
            <label>${say('Paste the job description', 'Tempel deskripsi pekerjaan')}
              <textarea class="ui-input" autocomplete="off" autocorrect="off" spellcheck="false" rows="4"></textarea>
            </label>
            <small>${say('Find matches for one role on this device. The posting is never saved.', 'Cari kecocokan untuk satu posisi di perangkat ini. Teks lowongan tidak disimpan.')}</small>
            <div data-job-import></div>
            <div data-job-scope></div>
            <div class="career-match-buttons">
              <button class="ui-button" type="button" data-find>${say('Find matches', 'Cari kecocokan')}</button>
            </div>
            <div data-job-ai></div>
            <p role="status" data-job-status></p>
            <div data-job-local></div>
            <div data-exclusions></div>
            <div class="career-match-buttons">
              <button class="ui-button ui-primary" type="button" data-only hidden>${say('Keep only matches', 'Pilih yang cocok saja')}</button>
              <button class="ui-button" type="button" data-undo-filter hidden>${say('Undo filter', 'Urungkan filter')}</button>
            </div>
          </details>
          <div class="career-select">
            <h3>${say('What to include', 'Pilih isi CV')}</h3>
            <button type="button" class="ui-button ui-quiet" data-all>${say('Select all', 'Pilih semua')}</button>
          </div>
          <p>${say('Your contact details carry over. Hidden items and previous letters stay out of this copy.', 'Detail kontak Anda ikut disalin. Item tersembunyi dan surat lama tidak disalin.')}</p>
          <div data-groups></div>`
              : `<p class="career-intro">${say('Edit your profile to add experience or skills, then come back to choose what to include.', 'Edit profil untuk menambahkan pengalaman atau keterampilan, lalu kembali untuk memilih isi CV.')}</p>`
          }
        </div>
        <div class="career-preview">
          <div class="ui-tabs">
            <button type="button" aria-pressed="true" data-resume-tab>${say('Resume', 'CV')}</button>
            <button type="button" aria-pressed="false" data-letter-tab hidden>${say('Cover letter', 'Surat lamaran')}</button>
          </div>
          <div class="career-paper"></div>
          <small>${say('First page preview · Check page breaks in the editor', 'Pratinjau halaman pertama · Periksa batas halaman di editor')}</small>
        </div>
      </div>
      <div class="career-foot">
        <div class="career-destination"><strong data-name></strong><small class="career-status" role="status"></small></div>
        <button type="button" class="ui-icon" data-preview aria-label="${say('Preview', 'Pratinjau')}" aria-pressed="false">${icon('eye')}</button>
        <button type="button" class="ui-button" data-design>${icon('design')}${say('Choose design', 'Pilih desain')}</button>
        <button type="button" class="ui-button ui-primary" data-copy>${icon('copy')}${say('Create copy', 'Buat salinan')}</button>
      </div>`
    // This selection is temporary until the writer creates a copy. Keep it
    // through the source picker and studio, including a canceled dismissal.
    const changed = () =>
      role.value !== initialRole ||
      !!company.value.trim() ||
      letter.checked ||
      !!images?.checked ||
      photo?.checked === false ||
      !!root.querySelector('[data-groups] input:not(:checked)')
    const restore = () => {
      openingStudio = false
      show(root, changed)
      comparison?.attach()
    }
    $('[data-edit]', root).onclick = () => leaveCopy(() => actions.edit(source.id))
    $('[data-switch]', root).onclick = () => {
      comparison?.detach()
      picker(restore, changed)
    }

    const role = $<HTMLInputElement>('[data-role]', root)
    const initialRole = role.value
    const company = $<HTMLInputElement>('[data-company]', root)
    const letter = $<HTMLInputElement>('[data-letter]', root)
    const images = $<HTMLInputElement>('[data-project-images]', root)
    const photo = $<HTMLInputElement>('[data-photo]', root)
    const resumeTab = $('[data-resume-tab]', root)
    const letterTab = $('[data-letter-tab]', root)
    const preview = $('[data-preview]', root)
    const paper = $('.career-paper', root)
    const design = $<HTMLButtonElement>('[data-design]', root)
    const copy = $<HTMLButtonElement>('[data-copy]', root)
    let letterView = false

    function result() {
      return applicationCopy(data, groups, {
        role: role.value === initialRole ? data.profile.role : role.value.trim(),
        company: company.value.trim(),
        photo: !!photo?.checked,
        projectImages: !!images?.checked,
        letter: letter.checked,
        fallbackName: say('Resume copy', 'Salinan CV'),
      })
    }

    function update() {
      letter.disabled = !company.value.trim() && !role.value.trim()
      if (letter.disabled) letter.checked = false
      $('[data-letter-note]', root).textContent = letter.disabled
        ? say('Enter a job title or company first.', 'Isi posisi atau perusahaan terlebih dahulu.')
        : letter.checked
          ? say(
              'Only the job title and company are filled in. Write the rest in the editor.',
              'Hanya posisi dan perusahaan yang diisi. Tulis sisanya di editor.',
            )
          : ''
      const next = result()
      if (!next.letter) letterView = false
      letterTab.hidden = !next.letter
      letterTab.parentElement!.hidden = !next.letter
      resumeTab.setAttribute('aria-pressed', String(!letterView))
      letterTab.setAttribute('aria-pressed', String(letterView))
      const rendered = renderPaper(paper, next, next.design.template, letterView)
      if (!rendered) paper.replaceChildren()
      const empty = !rendered || (groups.length > 0 && !next.sections.length)
      copy.disabled = design.disabled = empty
      $('[data-name]', root).textContent = empty ? '' : next.name
      $('.career-status', root).textContent = empty
        ? say('Include some content first.', 'Pilih isi CV terlebih dahulu.')
        : !groups.length
          ? say('Personal details only', 'Hanya detail pribadi')
          : say(
              `${next.sections.length} of ${groups.length} ${groups.length === 1 ? 'section' : 'sections'}`,
              `${next.sections.length} dari ${groups.length} bagian`,
            )
    }
    if (groups.length) {
      comparison = choices(root, groups, update)
      window.addEventListener('pagehide', leave)
    }
    role.oninput = company.oninput = letter.onchange = update
    if (images) images.onchange = update
    if (photo) photo.onchange = update
    resumeTab.onclick = () => {
      letterView = false
      update()
    }
    letterTab.onclick = () => {
      letterView = true
      update()
    }
    preview.onclick = () => {
      const visible = root.classList.toggle('career-show-preview')
      preview.setAttribute('aria-pressed', String(visible))
      preview.innerHTML = visible ? icon('back') : icon('eye')
      preview.setAttribute(
        'aria-label',
        visible ? say('Back to selection', 'Kembali ke pilihan') : say('Preview', 'Pratinjau'),
      )
    }
    design.onclick = () => {
      openingStudio = true
      comparison?.detach()
      dialog.close()
      actions.studio(source, structuredClone(result()), () => {
        restore()
        design.focus()
      })
    }
    copy.onclick = () => {
      dialog.close()
      actions.apply(source, structuredClone(result()))
    }
    update()
    restore()
  }

  if (master) compose(master)
  else picker()
}

type Item = { text: string; included: boolean }

function choices(root: HTMLElement, groups: Selection[], update: () => void) {
  const host = $('[data-groups]', root)
  const rows: { item: Item; parent?: Item; box: HTMLInputElement; badge: HTMLElement }[] = []
  const sections: { box: HTMLInputElement; items: Item[] }[] = []
  const headings = new Set<Item>()
  const matches = new Set<Item>()
  const keep = new Set<Item>()
  const description = $<HTMLTextAreaElement>('textarea', root)
  const status = $('[data-job-status]', root)
  const only = $('[data-only]', root)
  const undo = $('[data-undo-filter]', root)
  const exclusions = $('[data-exclusions]', root)
  let previous: Set<Item> | undefined
  let compared = false

  function sync() {
    for (const { item, box } of rows) box.checked = item.included
    for (const { box, items } of sections) {
      box.checked = items.every((item) => item.included)
      box.indeterminate = !box.checked && items.some((item) => item.included)
    }
    renderFilter()
    update()
  }

  function row(container: HTMLElement, item: Item, parent?: Item) {
    const label = document.createElement('label')
    label.className = 'career-choice'
    label.innerHTML = `<input type="checkbox" checked><span></span><small hidden></small>`
    $('span', label).textContent = item.text
    const box = $<HTMLInputElement>('input', label)
    rows.push({ item, parent, box, badge: $('small', label) })
    container.append(label)
    box.onchange = () => {
      item.included = box.checked
      if (parent && box.checked) parent.included = true
      sync()
    }
    return box
  }

  for (const { source, records } of groups) {
    const group = document.createElement('fieldset')
    const label = source.label || kinds[source.kind]
    const title = label === kinds[source.kind] ? t(label) : label
    group.innerHTML = `<legend><label class="career-choice"><input type="checkbox" checked>${icon(source.kind)}${escape(title)}</label></legend>`
    const box = $<HTMLInputElement>('input', group)
    const items: Item[] = []
    for (const { heading, lines } of records) {
      const entry = document.createElement('div')
      entry.className = 'career-entry'
      if (heading) {
        headings.add(heading)
        const select = row(entry, heading)
        select.parentElement!.classList.add('career-heading')
        items.push(heading)
        select.onchange = () => {
          heading.included = select.checked
          for (const line of lines) for (const part of line.parts) part.included = select.checked
          sync()
        }
      }
      for (const line of lines) {
        const content = document.createElement('div')
        if (line.parts.length > 1) content.className = 'career-skills'
        for (const part of line.parts) {
          row(content, part, heading)
          items.push(part)
        }
        entry.append(content)
      }
      group.append(entry)
    }
    sections.push({ box, items })
    box.onchange = () => {
      for (const item of items) item.included = box.checked
      sync()
    }
    host.append(group)
  }

  function planned() {
    const items = new Set<Item>()
    for (const { item, parent } of rows) {
      if (!item.included || (!matches.has(item) && !keep.has(item))) continue
      items.add(item)
      if (parent) items.add(parent)
    }
    return items
  }

  function retain(line: { text: string }) {
    const row = rows.find(({ item }) => item === line)
    if (!row) return
    row.item.included = true
    if (row.parent) row.parent.included = true
    keep.add(row.item)
    sync()
  }

  function renderFilter() {
    exclusions.replaceChildren()
    undo.hidden = !previous
    const next = planned()
    const omitted = rows.filter(({ item }) => item.included && !next.has(item))
    only.hidden = !compared || !next.size || !omitted.length
    if (only.hidden) return
    const card = document.createElement('div')
    card.className = 'tailor-plan'
    card.innerHTML =
      '<strong>' +
      say(
        `Filtering will leave out ${omitted.length} ${omitted.length === 1 ? 'item' : 'items'}`,
        `${omitted.length} item akan dikecualikan dari salinan`,
      ) +
      '</strong>'
    const list = document.createElement('div')
    const more = document.createElement('button')
    more.type = 'button'
    more.className = 'ui-button ui-quiet'
    more.textContent = say('Show all exclusions', 'Lihat semua pengecualian')
    const show = (limit: number) => {
      for (const { item } of omitted.slice(list.childElementCount, limit)) {
        const entry = document.createElement('div')
        entry.setAttribute('role', 'group')
        entry.setAttribute('aria-label', item.text)
        entry.innerHTML =
          '<span>' +
          escape(item.text) +
          '</span><button type="button" class="ui-button">' +
          say('Keep', 'Sertakan') +
          '</button>'
        $('button', entry).onclick = () => {
          retain(item)
          const target = exclusions.querySelector('button') ?? (only.hidden ? $('[data-find]', root) : only)
          target.focus()
        }
        list.append(entry)
      }
    }
    show(3)
    card.append(list)
    if (omitted.length > 3) {
      more.onclick = () => {
        show(omitted.length)
        more.remove()
        list.querySelectorAll('button')[3]?.focus()
      }
      card.append(more)
    }
    exclusions.append(card)
  }

  function clear() {
    if (!compared && !keep.size && !status.textContent) return
    compared = false
    previous = undefined
    undo.hidden = true
    exclusions.replaceChildren()
    only.hidden = true
    status.textContent = ''
    matches.clear()
    keep.clear()
    for (const { badge } of rows) {
      badge.hidden = true
      badge.textContent = ''
    }
  }
  const comparison = tailor(root, description, {
    reset: clear,
    lines: () => rows.map(({ item }) => item).filter((item) => !headings.has(item)),
    keep: retain,
  })
  $('[data-find]', root).onclick = () => {
    if (comparison.focusImport()) return
    const excerpt = comparison.inScope()
    if (!excerpt) {
      const selector = comparison.chooseRole()
      status.textContent = selector
        ? say('Choose one role to compare.', 'Pilih satu posisi untuk dibandingkan.')
        : say('Paste a job description first.', 'Tempel deskripsi pekerjaan terlebih dahulu.')
      const target = selector ?? description
      target.focus()
      return
    }
    if (excerpt.length > 30_000) {
      status.textContent = say(
        'Highlight a passage of up to 30,000 characters.',
        'Sorot kutipan hingga 30.000 karakter.',
      )
      description.focus()
      return
    }
    comparison.compare()
    compared = true
    const wanted = new Set(Array.from(terms(excerpt, true), (term) => term.key))
    for (const { item, badge } of rows) {
      if (negated(item.text)) continue
      for (const term of terms(item.text, false)) {
        if (!wanted.has(term.key)) continue
        matches.add(item)
        badge.textContent = term.label
        badge.hidden = false
        break
      }
    }
    renderFilter()
    status.textContent = matches.size
      ? say(
          `Shared words in ${matches.size} items. Review the highlights below before choosing.`,
          `Ada kata yang sama di ${matches.size} item. Periksa hasil di bawah sebelum memilih.`,
        )
      : say(
          'No shared keywords found. Pick the most relevant items yourself.',
          'Tidak ada kata kunci yang sama. Pilih sendiri item yang paling relevan.',
        )
  }
  only.onclick = () => {
    const next = planned()
    if (!next.size) return
    previous = new Set(rows.filter(({ item }) => item.included).map(({ item }) => item))
    for (const { item } of rows) item.included = next.has(item)
    sync()
    status.textContent = say(
      'Matching items selected. You can add anything else below.',
      'Item yang cocok dipilih. Anda bisa menambahkan item lain di bawah.',
    )
    undo.focus()
  }
  undo.onclick = () => {
    if (!previous) return
    for (const { item } of rows) item.included = previous.has(item)
    previous = undefined
    sync()
    status.textContent = say('Previous selection restored.', 'Pilihan sebelumnya dipulihkan.')
    only.focus()
  }
  $('[data-all]', root).onclick = () => {
    for (const { item } of rows) item.included = true
    previous = undefined
    sync()
    if (matches.size) status.textContent = say('All items selected.', 'Semua item dipilih.')
  }
  return comparison
}
