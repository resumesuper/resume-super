import { portfolio } from './catalog'
import { type Draft } from './storage'
import { canBeProfile } from './profile-store'
import { kinds, type Resume } from './model'
import { t } from './locale'
import { $, escape, icon } from './ui'
import { terms } from './job-match'
import { renderPaper } from './paper-preview'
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

  // Discard job text on dismissal, including Escape. A queued close from
  // the previous view may arrive after this dialog has already reopened.
  function cleanup() {
    if (dialog.open && dialog.contains(active)) return
    dialog.removeEventListener('close', cleanup)
    active.remove()
  }

  function show(root: HTMLElement) {
    active = root
    dialog.replaceChildren(root)
    $('.career-close', root).onclick = () => dialog.close()
    if (!dialog.open) dialog.showModal()
    $('#dialog-title', root).focus({ preventScroll: true })
    dialog.addEventListener('close', cleanup)
  }

  function picker(back?: () => void) {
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
          <h3>${say('One profile for every application', 'Satu profil untuk setiap lamaran')}</h3>
          <p>${say('Keep all your experience in one resume. Pick what fits each job and save a separate copy.', 'Simpan semua pengalaman dalam satu CV. Pilih yang relevan untuk tiap lowongan dan simpan salinan terpisah.')}</p>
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
        dialog.close()
        actions.choose(resumes[i].id)
      }
    })
    $('[data-guided]', root).onclick = () => {
      dialog.close()
      actions.create(true)
    }
    $('[data-blank]', root).onclick = () => {
      dialog.close()
      actions.create(false)
    }
    if (master)
      $('[data-forget]', root).onclick = () => {
        dialog.close()
        actions.choose(undefined)
      }
    if (back) $('[data-return]', root).onclick = back
    show(root)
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
    root.innerHTML = `${title(say('Tailor a resume', 'Sesuaikan CV'))}
      <div class="career-columns">
        <div class="career-pane">
          <div class="career-source">
            <span><small>${say('Source resume', 'CV utama')}</small><strong>${nameOf(source)}</strong></span>
            <button class="ui-button" type="button" data-edit>${icon('pencil')}${say('Edit profile', 'Edit profil')}</button>
            <button class="ui-button ui-quiet" type="button" data-switch>${say('Change', 'Ganti')}</button>
          </div>
          <p>${say('Only the new copy changes. Your profile stays as it is.', 'Hanya salinan baru yang berubah. Profil tetap seperti semula.')}</p>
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
              <textarea class="ui-input" autocomplete="off" spellcheck="false" rows="4" maxlength="20000"></textarea>
            </label>
            <small>${say('Checked on this device. The posting is never saved.', 'Diperiksa di perangkat ini. Teks lowongan tidak disimpan.')}</small>
            <div class="career-match-buttons">
              <button class="ui-button" type="button" data-find>${say('Find matches', 'Cari kecocokan')}</button>
              <button class="ui-button ui-primary" type="button" data-only hidden>${say('Keep only matches', 'Pilih yang cocok saja')}</button>
            </div>
            <p role="status"></p>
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
    const restore = () => show(root)
    $('[data-edit]', root).onclick = () => {
      dialog.close()
      actions.edit(source.id)
    }
    $('[data-switch]', root).onclick = () => picker(restore)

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
    if (groups.length) choices(root, groups, update)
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

  function sync() {
    for (const { item, box } of rows) box.checked = item.included
    for (const { box, items } of sections) {
      box.checked = items.every((item) => item.included)
      box.indeterminate = !box.checked && items.some((item) => item.included)
    }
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

  const matches = new Set<Item>()
  const description = $<HTMLTextAreaElement>('textarea', root)
  const status = $('.career-match [role=status]', root)
  const only = $('[data-only]', root)
  function clear() {
    only.hidden = true
    status.textContent = ''
    matches.clear()
    for (const { badge } of rows) {
      badge.hidden = true
      badge.textContent = ''
    }
  }
  description.oninput = () => {
    if (status.textContent) clear()
  }
  $('[data-find]', root).onclick = () => {
    clear()
    const wanted = new Set(Array.from(terms(description.value, true), (term) => term.key))
    for (const { item, badge } of rows) {
      for (const term of terms(item.text, false)) {
        if (!wanted.has(term.key)) continue
        matches.add(item)
        badge.textContent = term.label
        badge.hidden = false
        break
      }
    }
    only.hidden = !matches.size
    status.textContent = matches.size
      ? say(
          `Shared words in ${matches.size} items. Review the highlights below before choosing.`,
          `Ada kata yang sama di ${matches.size} item. Periksa hasil di bawah sebelum memilih.`,
        )
      : description.value.trim()
        ? say(
            'No shared keywords found. Pick the most relevant items yourself.',
            'Tidak ada kata kunci yang sama. Pilih sendiri item yang paling relevan.',
          )
        : say('Paste a job description first.', 'Tempel deskripsi pekerjaan terlebih dahulu.')
  }
  only.onclick = () => {
    for (const { item, parent } of rows) {
      item.included = matches.has(item)
      if (parent && item.included) parent.included = true
    }
    sync()
    status.textContent = say(
      'Matching items selected. You can add anything else below.',
      'Item yang cocok dipilih. Anda bisa menambahkan item lain di bawah.',
    )
  }
  $('[data-all]', root).onclick = () => {
    for (const { item } of rows) item.included = true
    sync()
    if (matches.size) status.textContent = say('All items selected.', 'Semua item dipilih.')
  }
}
