import { notes } from './design-copy'
import { createResume, emptyLetter } from './model'
import { hasLetter, makeDraft, type Draft } from './backup'
import { $, choice, escape, guide, icon } from './ui'
import { t } from './locale'
import { templates } from './catalog'

export function letterPicker(drafts: Draft[]) {
  const resumes = drafts.filter((d) => !d.trashed && !d.kind && !d.sample && !d.needsReview)
  return (
    `<div class="letter-start"><img src="${guide('letter')}" alt="">
  <div><h3>Standalone letter</h3><p>Write a letter with its own contact details and design.</p>
  <button class="ui-button ui-primary" data-action="blank-letter">${icon('plus')}Start a blank letter</button></div></div>` +
    (resumes.length
      ? `<h3>Match a resume</h3><p>Share contact details and design. If a letter already exists, it will open for editing.</p>` +
        resumes
          .map(
            (
              doc,
            ) => `<button class="choice letter-match" data-action="open-letter" data-doc="${escape(doc.id)}">
    ${icon('page')}<span><b translate="no">${escape(doc.data.name)}</b><small>${hasLetter(doc) ? 'Open existing letter' : 'Create matching letter'}</small></span>${icon('next')}</button>`,
          )
          .join('')
      : '')
  )
}

export function standaloneLetter(drafts: Draft[]) {
  const data = createResume(false)
  data.sections = []
  data.letter ??= emptyLetter()
  const title = t('My cover letter')
  const names = new Set(drafts.map((d) => d.data.name))
  data.name = title
  let i = 2
  while (names.has(data.name)) data.name = title + ' ' + i++
  const draft = makeDraft(data)
  draft.kind = 'letter'
  return draft
}

export function documentActions(doc: Draft, paired: boolean) {
  const attrs = `data-doc="${escape(doc.id)}"`
  const letter = doc.kind === 'letter'
  return (
    `<p translate="no">${escape(doc.data.name)}</p>` +
    (paired
      ? '<p>This letter shares a name, tags and backup with its resume. Make a separate copy to edit it independently.</p>' +
        choice('separate-letter', 'copy', 'Save letter as a separate copy', attrs)
      : choice('rename-doc', 'pencil', letter ? 'Rename letter' : 'Rename resume', attrs) +
        choice('copy', 'copy', letter ? 'Duplicate letter' : 'Tailor a copy', attrs)) +
    choice('edit-tags', 'project', 'Edit tags', attrs) +
    choice(
      'doc-backup',
      'download',
      paired ? 'Back up resume and letter' : 'Download editable backup',
      attrs,
    ) +
    (paired
      ? ''
      : choice(
          'trash',
          'delete',
          !letter && hasLetter(doc) ? 'Move resume and letter to Trash' : 'Move to Trash',
          attrs,
        ))
  )
}

export function editTags(doc: Draft, drafts: Draft[]) {
  const labels = new Set(drafts.filter((d) => !d.trashed).flatMap((d) => d.tags ?? []))
  return `<form data-doc="${escape(doc.id)}" data-submit="save-tags">
  <p id="tags-tip">Separate tags with commas. Use up to 8 tags, each up to 30 characters.</p>
  <input id="rename-input" aria-label="Tags" aria-describedby="tags-tip" autocomplete="off" value="${escape(doc.tags?.join(', ') ?? '')}">
  <div class="known-tags">${[...labels].map((label) => `<button class="ui-button" type="button" translate="no">${escape(label)}</button>`).join('')}</div>
  <button class="btn primary wide">Save tags</button></form>`
}
export function tagInput() {
  const input = $<HTMLInputElement>('#rename-input')
  function read() {
    const tags = new Map<string, string>()
    for (const raw of input.value.split(',')) {
      const name = raw.trim()
      if (name) tags.set(name.toLowerCase(), name)
    }
    const invalid = tags.size > 8 || [...tags.values()].some((tag) => tag.length > 30)
    input.setCustomValidity(invalid ? t('Use up to 8 tags of 30 characters each.') : '')
    for (const button of document.querySelectorAll('.known-tags button'))
      button.setAttribute('aria-pressed', String(tags.has(button.textContent!.toLowerCase())))
    return tags
  }
  input.oninput = read
  $('.known-tags').onclick = (e) => {
    const button = (e.target as HTMLElement).closest('button')
    if (!button) return
    const name = button.textContent!
    const tags = read()
    if (!tags.delete(name.toLowerCase())) tags.set(name.toLowerCase(), name)
    input.value = [...tags.values()].join(', ')
    read()
  }
  input.focus()
  return [...read().values()]
}

export function inspectLayout(id: string, order: string[]) {
  const list = order.map((key) => templates.find((item) => item.id === key)!)
  let index = list.findIndex((item) => item.id === id)
  const paint = () => {
    const item = list[index]
    const dialog = $('.layout-inspector')
    const image = $<HTMLImageElement>('img', dialog)
    image.src = guide(item.id)
    $('b', dialog).textContent = item.name
    $('p', dialog).textContent = notes[item.id]
    $('[data-action=select-template]', dialog).dataset.template = item.id
    $('small', dialog).textContent = `${index + 1} / ${list.length}`
  }
  $('.layout-inspector').innerHTML =
    `<div><button class="ui-icon" aria-label="Previous template">${icon('back')}</button>
  <div aria-live="polite"><b></b> <small></small></div><button class="ui-icon" aria-label="Next template">${icon('next')}</button></div>
  <img alt=""><p></p><button class="btn primary wide" data-action="select-template">Use this template</button>`
  const [prev, next] = document.querySelectorAll<HTMLButtonElement>('.layout-inspector > div button')
  prev.onclick = () => {
    index = (index + list.length - 1) % list.length
    paint()
  }
  next.onclick = () => {
    index = (index + 1) % list.length
    paint()
  }
  paint()
}
