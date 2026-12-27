import { count } from './usage'
import { portfolio } from './catalog'
import { createResume, section, type Resume } from './model'
import { includesExample, validateDraft } from './backup'
import { t } from './locale'
import type { Caret } from './selection'
import { $, choice, escape, guide, icon } from './ui'
import {
  copyDraft,
  type Draft,
  deleteDraft,
  initialize,
  legacyBackup,
  listDrafts,
  makeDraft,
  readLibrary,
  restoreVersion,
  saveDraft,
  ConflictError,
} from './storage'
import { Session, type SaveState } from './session'
import { templates } from './templates'

export const getTemplate = (id: string) => templates.find((t) => t.id === id) ?? templates[0]
type Hooks = {
  prepare: () => Promise<void>
  exportCopy: (standard: boolean) => void
  importFile: () => void
  modal: (title: string, html: string) => void
  toast: (message: string) => void
  open: (data: Resume, focus?: boolean, letter?: boolean) => void
  leave: () => void
  canLeave: () => boolean
  target: () => { field: HTMLElement; caret?: Caret } | undefined
  insert: (field: HTMLElement, caret: Caret | undefined, text: string) => void
}

function fileDownload(filename: string, body: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([body], { type: 'application/json' }))
  link.download = filename.replace(/[/\\:*?"<>|]/g, '-') + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
function stateMessage(state: SaveState) {
  const status = $('#status')
  const labels = {
    saved: 'Saved locally',
    saving: 'Saving…',
    sample: 'Storage & backup',
    conflict: 'Resolve conflict',
    failed: 'Not saved',
  }
  const error = state === 'conflict' || state === 'failed'
  status.classList.toggle('error', error)
  status.innerHTML =
    icon(error ? 'warning' : state === 'sample' ? 'tip' : 'saved') + '<span>' + labels[state] + '</span>'
  status.setAttribute('aria-label', labels[state] + '. Storage and backup')
  status.title = error ? 'Save a copy or download a backup' : 'Storage and editable backup'
  const notice = $('#notice')
  notice.hidden = !error
  notice.innerHTML = error
    ? `<span>${state === 'conflict' ? 'Another tab changed this document. Your edits are still here.' : 'Storage unavailable. Keep this page open until you save a backup.'}</span><button data-action="storage">${state === 'conflict' ? 'Resolve' : 'Back up now'}</button>`
    : ''
}

export function library(hooks: Hooks) {
  const { modal, toast } = hooks
  const session = new Session(stateMessage)
  const editor = $('main')
  function setBusy(value: boolean) {
    busy = value
    editor.inert = value
    const bar = $('#return-job')
    if (bar) bar.inert = value
    editor.setAttribute('aria-busy', String(value))
  }
  const file = $<HTMLInputElement>('#backup-file')
  const desk = $('#dashboard')
  const account = $('#ai-access')
  let listed: Awaited<ReturnType<typeof initialize>> = { drafts: [] }
  let trash = false
  let view: 'all' | 'letters' | 'resumes' = 'all'
  let currentLetter = false
  let dispose: (() => void) | undefined
  let navigating = false
  let started = false
  let currentPath = ''
  let currentId: string | undefined
  let returnJob: import('./tailor-return').FollowSetup | undefined
  // Browser history stores only an internal key and navigation state. Back must resolve a fresh,
  // live revision, even if another tab has switched the active document.
  function route(id?: string, letter = false, fresh = false) {
    returnJob?.(id, letter, fresh)
    const path = id ? '/editor/' : '/dashboard/'
    const push = started && !navigating && currentPath !== path
    history[push ? 'pushState' : 'replaceState']({ id, view, trash, letter }, '', path)
    currentLetter = letter
    currentPath = path
    currentId = id
    document.body.classList.remove('opening')
    desk.hidden = !!id
    if (id) {
      $('.bar .actions').prepend(account)
      dispose?.()
      tools?.reset()
      desk.replaceChildren()
      listed = { drafts: [] }
      document.title = t('Free Resume Builder & PDF Editor | ResumeSuper')
    }
  }
  type Tools = ReturnType<typeof import('./library-tools').libraryTools>
  let tools: Tools | undefined
  let selected = 'classic'
  let busy = false

  const open = (doc: Draft, focus = false, letter = false, fresh = false) => {
    letter ||= doc.kind === 'letter'
    if ((view === 'letters' && !letter) || (view === 'resumes' && doc.kind)) view = 'all'
    route(doc.id, letter, fresh)
    setBusy(false)
    session.attach(doc)
    $('#example').hidden = !doc.sample
    document.body.classList.toggle('example-mode', doc.sample)
    hooks.open(doc.data, focus, letter)
    if (import.meta.env.MODE === 'pages') count('editor')
  }
  const suggested: Record<string, string> = {
    editorial: 'Stories and publications',
    portfolio: 'Projects and tools',
    academic: 'Publications and research',
    executive: 'Leadership and board roles',
    international: 'Languages and qualifications',
    entertainment: 'Credits and training',
    engineering: 'Engineering projects and technical skills',
    community: 'Community experience and programs',
    craft: 'Selected work, training and tools',
  }
  function newResume(template = 'classic') {
    const design = getTemplate(template)
    selected = design.id
    modal(
      'Start a new resume',
      `<p class="start-note">You’ll start with no example text or photo. Your other resumes stay here.</p>
      <div class="start-summary">
        <div class="start-setup">
          <div class="start-options" role="group" aria-labelledby="start-title" aria-describedby="start-tip">
            <h3 id="start-title">Choose your starting sections</h3>
            <p id="start-tip">You can rearrange the sections later.</p>
            ${design.family ? choice('start-skip', 'page', 'Suggested sections', `data-note="${suggested[design.family]}"`) : ''}
            ${choice('start-first', 'school', 'First job', 'data-note="Education and projects"')}
            ${choice('start-work', 'work', 'Experienced', 'data-note="Work and achievements"')}
            ${choice('start-freelance', 'project', 'Freelancer', 'data-note="Client projects and skills"')}
            ${design.family ? '' : choice('start-skip', 'page', 'Start with default sections')}
          </div>
          <button type="button" data-action="browse-start" aria-label="Change template" aria-describedby="start-design" aria-haspopup="dialog">
            <img src="${guide(selected)}" alt="">
            <span><strong id="start-design">${design.name}</strong><span class="change-link">Change template</span></span>
          </button>
        </div>
        <details class="start-more">
          <summary>Other ways to start</summary>
          <div class="start-alternatives">
            <button type="button" data-action="guide" data-template="${selected}">${icon('tip')}Guide me</button>
            <button type="button" data-action="studio" data-template="${selected}">${icon('design')}Template studio</button>
            <button type="button" data-writing-help aria-haspopup="dialog">${icon('page')}See examples</button>
            <button type="button" data-action="import-file">${icon('upload')}Import PDF or Word</button>
          </div>
        </details>
      </div>`,
    )
  }
  function recovery() {
    const conflict = session.state === 'conflict'
    modal(
      conflict ? 'Changes in another tab' : 'Keep your work safe',
      `<p>${conflict ? 'The other version is safe. Save these changes as a separate copy or download them before switching.' : 'This browser could not save the draft. You can keep editing here. Download an editable backup before leaving.'}</p>` +
        (conflict
          ? choice('rescue', 'copy', 'Save these edits as a copy')
          : choice('retry', 'reset', 'Try saving again')) +
        choice('backup', 'download', 'Download editable backup') +
        choice('latest', 'reset', conflict ? 'Review saved version' : 'Discard unsaved changes…') +
        legacyAction(),
    )
  }
  function legacyAction() {
    return legacyBackup() ? choice('legacy', 'download', 'Save original Phase 1 file') : ''
  }
  async function ready(edit = false) {
    if (edit) await hooks.prepare()
    if (await session.flush()) return true
    recovery()
    return false
  }
  async function saveNew(doc: Draft, focus = false) {
    // A missing editor bundle must never leave a half-created document.
    await hooks.prepare()
    // On a new private-browsing session editing is still possible without storage.
    let saved
    try {
      saved = await saveDraft(doc)
    } catch (error) {
      if (session.unsaved || error instanceof ConflictError) throw error
      open(doc)
      recovery()
      return
    }
    open(saved, focus, false, true)
  }
  async function importResume(data: Resume) {
    if (busy) return false
    setBusy(true)
    try {
      if (!(await ready())) return false
      const doc = validateDraft(makeDraft(data))
      if (includesExample(doc.data)) doc.needsReview = true
      const names = new Set((await listDrafts().catch(() => [])).map((d) => d.data.name))
      const base = doc.data.name.trim() || t('My Resume')
      doc.data.name = base
      let number = 2
      while (names.has(doc.data.name)) doc.data.name = base + ' ' + number++
      await saveNew(doc)
      if (session.state !== 'saved') return false
      toast('Imported as a separate resume.')
      return true
    } catch {
      modal('Unable to import', '<p>Check your file and try again. Your existing resumes are unchanged.</p>')
      return false
    } finally {
      if (busy) setBusy(false)
    }
  }
  type DashboardOptions = {
    tab?: import('./dashboard').View
    trash?: boolean
    collection?: typeof listed
    focusId?: string
    discard?: boolean
    current?: () => boolean
  }
  async function showLibrary({
    trash: bin = false,
    tab = view,
    collection: initial,
    focusId,
    discard = false,
    current,
  }: DashboardOptions = {}) {
    if (!discard && !(await ready())) return
    const [{ prepareDashboard }, collection] = await Promise.all([
      import('./dashboard'),
      initial ?? initialize(),
    ])
    const render = await prepareDashboard(collection, bin, tab, focusId)
    // A background refresh can outlive its dashboard while a module loads.
    // Recheck before detaching a session or replacing any visible controls.
    if (current && !current()) return
    dispose?.()
    if (currentPath === '/editor/') {
      session.detach()
      hooks.leave()
    }
    const switching = desk.hidden || trash !== bin || tab !== view
    view = tab
    if (switching) desk.replaceChildren()
    trash = bin
    listed = collection
    tools?.reset()
    route()
    dispose = render(legacyBackup() !== null)
    $('.desk-nav .desk-width', desk).append(account)
    if (switching) desk.scrollTop = 0
    if (!started) return
    const target = focusId
      ? desk.querySelector<HTMLElement>('.doc-main[data-doc="' + CSS.escape(focusId) + '"]')
      : null
    const focus = target ?? $('h1', desk)
    focus.focus()
  }
  function storageDialog(show: (tools: Tools) => void | Promise<void>) {
    if (tools) return show(tools)
    modal('Storage and backup', '<p id="loading-storage" role="status">Opening…</p>')
    const loading = $('#loading-storage')
    // Leave the dialog dismissible while fetching. A canceled request must
    // never replace a newer dialog or revive an earlier selection.
    void import('./library-tools').then(
      ({ libraryTools }) => {
        if (!loading.closest('dialog[open]')) return
        const loaded = libraryTools({
          modal,
          fileDownload,
          getTemplate,
          legacyAction,
          session,
          recovery,
          openSaved: (saved) => open(saved, false, currentLetter),
        })
        tools = loaded
        task(async () => show(loaded))
      },
      () => {
        if (loading.closest('dialog[open]'))
          loading.textContent = 'Could not load this tool. Close and try again.'
      },
    )
  }
  // Capture the file even if it arrives while the restore dialog is loading.
  // Reading it must leave the editor free to cancel or start another backup.
  file.onchange = () => {
    const chosen = file.files?.[0]
    file.value = ''
    if (chosen) storageDialog((dialogs) => void dialogs.reviewFile(chosen))
  }
  async function perform(action: string, el: HTMLElement) {
    const doc = listed.drafts.find((d) => d.id === el.dataset.doc)
    switch (action) {
      case 'import-file':
        if (await ready()) hooks.importFile()
        return
      case 'ai-tailor':
        if (await ready(true)) {
          const { startTailor } = await import('./tailor-copy')
          startTailor(desk.hidden ? [session.draft] : listed.drafts, open, el, hooks.exportCopy, (follow) => {
            returnJob = follow
          })
        }
        return
      case 'profile':
      case 'studio':
      case 'guide':
        if (await ready()) await feature(action, el.dataset.template)
        return
      case 'versions':
        if (await ready()) await (await import('./versions')).showVersions(session.draft, modal)
        return
      case 'restore-version':
        if (await ready()) {
          open(await restoreVersion(session.draft, Number(el.dataset.revision)), false, currentLetter)
          toast('Version restored. Your previous edits are in Version history.')
        }
        return
      case 'achievements': {
        const target = hooks.target()
        await (await import('./versions')).showAchievements(target, hooks)
        return
      }
      case 'browse-start': {
        modal('Choose a starting template', '<p role="status">Opening…</p>')
        const current = $('dialog[open] [role=status]')
        const { gallery, filterPicker } = await import('./template-picker')
        if (!current.isConnected || !current.closest('dialog[open]')) return
        modal(
          'Choose a starting template',
          '<p>Classic works for most resumes. Pick any design and change it later.</p>' +
            gallery(selected, true),
        )
        filterPicker()
        return
      }
      case 'select-template':
        newResume(el.dataset.template)
        return
      case 'new':
      case 'blank':
        newResume(desk.hidden ? session.draft.data.design.template : 'classic')
        return
      case 'sample':
        if (await ready(true)) open(makeDraft(createResume(true), true))
        return
      case 'start-first':
      case 'start-work':
      case 'start-freelance':
      case 'start-skip': {
        if (!(await ready())) return
        const data = createResume(false)
        data.design.template = selected
        data.design.color = getTemplate(selected).accent ?? data.design.color
        if (action === 'start-first' || (action === 'start-skip' && selected === 'graduate'))
          data.sections = [section('school'), section('project'), section('skills'), section('volunteer')]
        if (action === 'start-freelance')
          data.sections = [section('project'), section('skills'), section('work'), section('summary')]
        if (action === 'start-work')
          data.sections = [section('work'), section('skills'), section('school'), section('summary')]
        if (portfolio(selected) && !data.sections.some((s) => s.kind === 'project'))
          data.sections.unshift(section('project'))
        for (const s of data.sections) s.label = t(s.label)
        const family = getTemplate(selected).family
        if (family && action === 'start-skip') {
          data.sections = (await import('./specialty')).specialtySections(family)
        }
        data.name = t('My Resume')
        const names = new Set((await listDrafts().catch(() => [])).map((d) => d.data.name))
        let i = 2
        while (names.has(data.name)) data.name = t('My Resume') + ' ' + i++
        await saveNew(makeDraft(data), true)
        return
      }
      case 'saved-content': {
        const dialog = $<HTMLDialogElement>('dialog')
        await (await import('./versions')).showSavedContent(modal)
        if (dialog.open) dialog.addEventListener('close', () => void refreshDashboard(), { once: true })
        else void refreshDashboard()
        return
      }
      case 'inspect-layout': {
        const { inspectLayout } = await import('./document-tools')
        modal('Template preview', '<div class="layout-inspector"></div>')
        inspectLayout(
          el.dataset.layout!,
          Array.from(
            desk.querySelectorAll<HTMLElement>('.desk-rail [data-template]'),
            (b) => b.dataset.template!,
          ),
        )
        return
      }
      case 'new-letter':
        modal('New cover letter', (await import('./document-tools')).letterPicker(listed.drafts))
        return
      case 'separate-letter':
        if (doc && !doc.kind && doc.data.letter && (await ready(true))) {
          open(await copyDraft({ ...doc, kind: 'letter', data: { ...doc.data, sections: [] } }))
          toast('Copy created. The original is unchanged.')
        }
        return
      case 'blank-letter': {
        if (!(await ready())) return
        const { standaloneLetter } = await import('./document-tools')
        view = 'letters'
        await saveNew(standaloneLetter(listed.drafts), true)
        return
      }
      case 'document-view':
        return showLibrary({
          tab: el.dataset.view === 'letters' ? 'letters' : el.dataset.view === 'resumes' ? 'resumes' : 'all',
        })
      case 'library':
      case 'trashed': {
        const tab = desk.hidden ? view : 'all'
        await showLibrary({ trash: action === 'trashed', tab })
        return
      }
      case 'edit-tags': {
        if (!doc) return
        const tools = await import('./document-tools')
        modal('Edit tags', tools.editTags(doc, listed.drafts))
        tools.tagInput()
        return
      }
      case 'save-tags': {
        if (!doc) return
        const tags = (await import('./document-tools')).tagInput()
        if (!$<HTMLInputElement>('#rename-input').reportValidity()) return
        await saveDraft({ ...doc, tags })
        $<HTMLDialogElement>('dialog').close()
        return showLibrary({ focusId: doc.id })
      }
      case 'storage':
        if (session.state === 'failed' || session.state === 'conflict') return recovery()
        return storageDialog((t) => t.storageInfo())
      case 'retry':
        if (!(await session.flush())) recovery()
        else toast('Saved locally')
        return
      case 'rescue':
        open(await copyDraft(session.draft, true), false, currentLetter)
        toast('Your changes are saved in a separate copy.')
        return
      case 'latest':
        return storageDialog((t) => (session.state === 'conflict' ? t.reviewSaved() : t.discardPrompt()))
      case 'latest-removed':
        return storageDialog((t) => t.discardPrompt())
      case 'review-latest':
        return storageDialog((t) => t.reviewSaved())
      case 'discard-edits':
        return showLibrary({ discard: true })
      case 'confirm-latest':
        return storageDialog((t) => t.reviewSaved(Number(el.dataset.revision)))
      case 'refresh-language':
        await showLibrary({ trash, collection: listed })
        $('[data-action=language]', desk).focus()
        return
      case 'doc-actions':
        if (doc)
          modal(
            doc.kind || view === 'letters' ? 'Letter options' : 'Resume options',
            (await import('./document-tools')).documentActions(doc, view === 'letters' && !doc.kind),
          )
        return
      case 'rename-doc':
        if (doc) {
          modal(
            doc.kind ? 'Rename letter' : 'Rename resume',
            `<form data-doc="${escape(doc.id)}"><input id="rename-input" aria-label="${doc.kind ? 'Letter name' : 'Resume name'}"  required maxlength="80" value="${escape(doc.data.name)}"><button class="btn primary wide">Save name</button></form>`,
          )
          $<HTMLInputElement>('#rename-input').select()
        }
        return
      case 'save-title': {
        const input = $<HTMLInputElement>('#rename-input')
        const name = input.value.trim()
        if (!doc || !name) return input.focus()
        if (name !== doc.data.name) await saveDraft({ ...doc, data: { ...doc.data, name } })
        $<HTMLDialogElement>('dialog').close()
        return showLibrary({ focusId: doc.id })
      }
      case 'doc-backup':
      case 'open-letter':
      case 'open-doc':
        if (doc && (await ready(action !== 'doc-backup'))) {
          const current = doc.revision ? (await listDrafts()).find((d) => d.id === doc.id && !d.trashed) : doc
          if (!current) return showLibrary()
          if (action === 'doc-backup') return storageDialog((t) => t.backup([current], false))
          open(current, false, action === 'open-letter')
        }
        return
      case 'tailor':
      case 'copy':
        if ((doc || desk.hidden) && (await ready(true))) {
          open(await copyDraft(doc ?? session.draft), false, action === 'tailor' && currentLetter)
          toast('Copy created. The original is unchanged.')
        }
        return
      case 'trash':
      case 'recover':
      case 'permanent':
      case 'purge': {
        if (!doc || !(await ready())) return
        if (action === 'permanent') {
          modal(
            'Delete permanently?',
            `<p><b translate="no">${escape(doc.data.name)}</b></p><p>This permanently deletes this document, any matching letter and its version history.</p>` +
              choice('purge', 'delete', 'Delete permanently', `data-doc="${doc.id}"`),
          )
          return
        }
        if (action === 'purge') await deleteDraft(doc)
        else await saveDraft({ ...doc, trashed: action === 'trash' })
        await showLibrary({ trash: action === 'purge', focusId: action === 'recover' ? doc.id : undefined })
        if (action === 'trash') toast('Moved to Trash.')
        if (action === 'recover') toast('Restored to My documents.')
        if (action === 'purge') toast('Permanently deleted.')
        return
      }
      case 'backup':
        return storageDialog((t) => t.backup([session.draft], false))
      case 'all-backups': {
        const library = await readLibrary()
        return storageDialog((t) =>
          t.backup(library.drafts, true, !!library.warning || legacyBackup() !== null),
        )
      }
      case 'save-json':
        return tools!.download(el.dataset.bulk === 'true')
      case 'legacy': {
        const raw = legacyBackup()
        if (raw) fileDownload('ResumeSuper original', raw)
        return
      }
      case 'restore':
        return storageDialog((t) => t.restoreDialog())
      case 'choose-backup':
        file.click()
        return
      case 'confirm-restore': {
        if (!(await ready())) return
        const saved = await tools!.confirmRestore()
        const first = saved.find((d) => !d.trashed)
        try {
          if (first && saved.length === 1) {
            await hooks.prepare()
            open(first)
          } else await showLibrary({ tab: 'all', trash: !first, focusId: (first ?? saved[0]).id })
        } catch {
          // The transaction has committed. Repeating it would duplicate the copies.
          modal(
            'Backup restored',
            '<p>Your data was saved. Reload My documents to see the restored copies.</p>',
          )
          return
        }
        toast(
          saved.length === 1 ? 'Backup restored as a separate copy.' : 'Backup restored as separate copies.',
        )
        return
      }
      case 'clear-local':
        return storageDialog((t) => t.clearPrompt(listed))
      case 'forget':
        if (!listed.snapshot) return
        await tools!.forget(listed.snapshot)
        returnJob?.(undefined, true)
        listed = { drafts: [], snapshot: { drafts: [] } }
        await showLibrary({ tab: 'all' })
        toast('Local data cleared.')
        return
    }
  }
  async function feature(action: string, template?: string, role?: string) {
    const [{ launch }] = await Promise.all([import('./launch'), hooks.prepare()])
    await launch(
      action,
      { open, saveNew, task, toast, setup: newResume, refresh: () => showLibrary() },
      template,
      role,
    )
  }
  function run(action: string, el: HTMLElement) {
    task(() => perform(action, el))
  }
  function task(work: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    void work()
      .catch((error) => {
        modal(
          'Could not finish',
          `<p>${escape(error instanceof ConflictError ? 'Another tab changed this document. Reopen the library for the latest version.' : error instanceof Error ? error.message : 'Local storage is unavailable.')}</p>` +
            (desk.hidden
              ? choice('backup', 'download', 'Download current backup')
              : choice('library', 'reset', 'Refresh documents')),
        )
      })
      .finally(() => {
        if (busy) setBusy(false)
      })
  }
  async function start() {
    const params = new URLSearchParams(location.search)
    const collection = await initialize()
    const { drafts, activeId, warning } = collection
    const live = drafts.filter((d) => !d.trashed)
    const requested = history.state?.id
    // Preserve a deliberately edited example on reload. A fresh visit should
    // only resume personal work, even when the last active file was a demo.
    const last = requested
      ? live.find((d) => d.id === requested)
      : (live.find((d) => d.id === activeId && !d.sample) ?? live.find((d) => !d.sample))
    const tool = ['studio', 'guide', 'profile'].find((key) => params.has(key))
    const setup = params.has('template') || params.has('start')
    const dashboard =
      location.pathname.startsWith('/dashboard') ||
      params.has('library') ||
      tool ||
      setup ||
      params.has('import') ||
      params.has('restore')
    const tab = history.state?.view
    if (tab === 'resumes' || tab === 'letters' || params.has('letters'))
      view = params.has('letters') ? 'letters' : tab
    if (!dashboard && (params.has('example') || last)) await hooks.prepare()
    if (!dashboard && params.has('example')) open(makeDraft(createResume(true), true))
    else if (dashboard || !last) {
      await showLibrary({ collection })
      if (params.has('import')) hooks.importFile()
      else if (params.has('restore')) storageDialog((t) => t.restoreDialog())
      else if (tool) {
        // A direct link has no opener. Give the native dialog a useful
        // return destination on the dashboard when dismissed with Escape.
        desk.querySelector<HTMLElement>(`[data-action="${tool}"]`)?.focus({ preventScroll: true })
        task(() => feature(tool, params.get('template') ?? undefined, params.get('role') ?? undefined))
      } else if (setup) newResume(params.get('template') || 'classic')
    } else open(last, false, !!history.state?.letter)
    if (warning && desk.hidden)
      modal(
        'Check your saved work',
        `<p>${escape(warning)}</p>` + legacyAction() + choice('close', 'check', 'Continue editing'),
      )
    started = true
  }

  window.addEventListener('popstate', async (event) => {
    const id = event.state?.id
    const restore = () =>
      history.pushState({ id: currentId, view, trash, letter: currentLetter }, '', currentPath)
    if (!started) return
    if (busy || !hooks.canLeave()) return restore()
    // Dismiss transient tools through their own cancellation paths.
    for (const dialog of [...document.querySelectorAll('dialog[open]')].reverse()) {
      if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) {
        ;(dialog as HTMLDialogElement).close()
      } else if (dialog.matches('[open]')) return restore()
    }
    navigating = true
    setBusy(true)
    try {
      if (!(await ready())) return restore()
      const collection = await initialize()
      const doc = collection.drafts.find((d) => d.id === id && !d.trashed)
      const tab = event.state?.view
      view = tab === 'letters' || tab === 'resumes' ? tab : 'all'
      if (doc) {
        await hooks.prepare()
        open(doc, false, !!event.state?.letter)
      } else await showLibrary({ collection, trash: !!event.state?.trash })
    } catch {
      restore()
      toast('Could not finish')
    } finally {
      navigating = false
      setBusy(false)
    }
  })
  // A restored tab can hold an old list. Never refresh through a dialog:
  // its action must commit against the exact revisions the person reviewed.
  async function refreshDashboard() {
    const previous = listed
    const available = () => started && !busy && !desk.hidden && !document.hidden && !$('dialog[open]')
    if (!available()) return
    const collection = await initialize()
    if (
      !available() ||
      listed !== previous ||
      (collection.warning === previous.warning &&
        JSON.stringify(collection.snapshot) === JSON.stringify(previous.snapshot))
    )
      return
    const focusId = (document.activeElement as HTMLElement)?.dataset.doc
    const current = () => available() && listed === previous
    try {
      await showLibrary({ collection, trash, focusId, current })
    } catch {
      if (current()) toast('Could not refresh documents. Reload to try again.')
    }
  }
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) void refreshDashboard()
  })
  window.addEventListener('pagehide', () => {
    if (session.unsaved) void session.flush()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && session.unsaved) void session.flush()
    else if (!document.hidden) void refreshDashboard()
  })
  window.addEventListener('beforeunload', (e) => {
    if (!session.unsaved) return
    void session.flush()
    e.preventDefault()
    e.returnValue = true
  })
  return {
    session,
    start,
    run,
    importResume,
    setLetter(letter: boolean) {
      if (letter) returnJob?.(undefined, true)
      currentLetter = letter
      history.replaceState({ ...history.state, letter }, '', currentPath)
    },
    get onDashboard() {
      return !desk.hidden
    },
    get busy() {
      return busy
    },
  }
}
