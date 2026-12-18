import { createResume, section, type Resume } from './model'
import { $, choice, escape, gallery, icon, tool } from './ui'
import {
  clearAll,
  type Draft,
  decodeBackup,
  deleteDraft,
  encodeBackup,
  importDrafts,
  initialize,
  legacyBackup,
  listDrafts,
  makeDraft,
  MAX_BACKUP_BYTES,
  saveDraft,
  ConflictError,
} from './storage'
import { Session, type SaveState } from './session'
import { templates } from './templates'

export const getTemplate = (id: string) => templates.find((t) => t.id === id) ?? templates[0]
type Hooks = {
  modal: (title: string, html: string) => void
  toast: (message: string) => void
  open: (data: Resume, focus?: boolean) => void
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
    ? `<span>${state === 'conflict' ? 'Another tab changed this resume. Your edits are still here.' : 'Storage unavailable. Keep this page open until you save a backup.'}</span><button data-action="storage">${state === 'conflict' ? 'Resolve' : 'Back up now'}</button>`
    : ''
}

function documentRow(doc: Draft, active: boolean) {
  const layout = getTemplate(doc.data.design.template)
  const name = escape(doc.data.name)
  const date = new Date(doc.updatedAt).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
  const attrs = `data-doc="${escape(doc.id)}"`
  return `<div class="doc-row">
    <button class="doc-main" data-action="${doc.trashed ? 'recover' : 'open-doc'}" ${attrs}>
      <img alt="" src="/previews/${layout.id}.webp" width="42" height="60">
      <span><b>${name}</b><small>${doc.sample ? 'Example · ' : ''}${layout.name} · ${date}</small></span>
      ${active ? icon('check') : ''}
    </button>
    ${
      doc.trashed
        ? tool('recover', 'reset', 'Restore ' + doc.data.name, attrs) +
          tool('permanent', 'delete', 'Delete permanently', attrs)
        : tool('copy', 'copy', 'Tailor a copy of ' + doc.data.name, attrs) +
          tool('trash', 'delete', 'Move ' + doc.data.name + ' to trash', attrs)
    }
  </div>`
}

export function library(hooks: Hooks) {
  const { modal, toast } = hooks
  const session = new Session(stateMessage)
  const editor = $('main')
  function setBusy(value: boolean) {
    busy = value
    editor.inert = value
    editor.setAttribute('aria-busy', String(value))
  }
  const file = $<HTMLInputElement>('#backup-file')
  let listed: Draft[] = []
  let pending: Draft[] = []
  let selected = 'classic'
  let busy = false
  let oldWarning = ''

  const open = (doc: Draft, focus = false) => {
    setBusy(false)
    session.attach(doc)
    $('#example').hidden = !doc.sample
    document.body.classList.toggle('example-mode', doc.sample)
    hooks.open(doc.data, focus)
  }
  function newResume(template = 'classic') {
    selected = getTemplate(template).id
    modal(
      'Start a new resume',
      `
      <div class="start-summary"><img src="/previews/${selected}.webp" alt=""><div><strong>${getTemplate(selected).name}</strong><button class="change-link" data-action="browse-start">Change template</button></div></div>
      <p class="intro">Choose a starting order. You can rearrange sections later.</p>
      ${choice('start-first', 'school', 'First job', 'data-note="Education, projects and volunteering"')}
      ${choice('start-work', 'work', 'Experienced', 'data-note="Work history and accomplishments"')}
      ${choice('start-skip', 'page', 'Start with default sections')}
      <p class="fine">This creates a separate resume. Your existing work stays here.</p>
      <button class="change-link" data-action="restore">Restore from backup</button>`,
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
  function storageInfo() {
    if (session.state === 'failed' || session.state === 'conflict') return recovery()
    modal(
      session.state === 'saved' ? 'Saved in this browser' : 'Storage and backup',
      '<p>Editing on another device? Take an editable backup with you. Clearing browser data removes local resumes.</p>' +
        choice('backup', 'download', 'Download editable backup') +
        choice('restore', 'upload', 'Restore from backup') +
        choice('library', 'library', 'My resumes') +
        legacyAction(),
    )
  }
  async function ready() {
    if (await session.flush()) return true
    recovery()
    return false
  }
  async function saveNew(doc: Draft, focus = false) {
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
    open(saved, focus)
  }
  async function showLibrary(trash = false) {
    if (!(await ready())) return
    listed = (await listDrafts()).sort((a, b) => b.updatedAt - a.updatedAt)
    const visible = listed.filter((d) => d.trashed === trash)
    const count = listed.filter((d) => d.trashed).length
    modal(
      trash ? 'Trash' : 'My resumes',
      `
      <div class="doc-library">
        ${
          trash
            ? '<p>Open a resume to restore it. Items stay here until you delete them permanently.</p>'
            : `<div class="doc-actions"><button class="btn primary" data-action="new">${icon('plus')} New resume</button>
          <button class="btn" data-action="restore">${icon('upload')} Restore backup</button></div>`
        }
        <div class="doc-list">${visible.map((d) => documentRow(d, d.id === session.draft.id)).join('') || '<p class="empty-list">' + (trash ? 'Trash is empty.' : 'Create your first resume or restore a backup from this device.') + '</p>'}</div>
        <div class="doc-actions minor">
          ${trash ? '<button data-action="library">Back to resumes</button>' : `<button data-action="trashed">${icon('delete')}Trash (${count})</button>`}
          ${listed.length ? '<button data-action="all-backups">Back up all</button>' : ''}
          <button data-action="clear-local">Clear device</button>
        </div>
        <p class="fine">Stored in this browser on this device. Keep a backup to take your work elsewhere.</p>
      </div>`,
    )
  }
  function backup(docs: Draft[], bulk: boolean) {
    pending = structuredClone(docs)
    modal(
      'Download editable backup',
      `<p>${bulk ? 'All ' + pending.length + ' saved resumes, including any in Trash, will be in one file.' : 'This file lets you edit ' + escape(docs[0].data.name) + ' in another browser.'} It contains personal details, hidden entries and photos. Keep it private. Send employers the PDF instead.</p>
      <button class="btn primary wide" data-action="save-json" data-bulk="${bulk}">${icon('download')} Download backup</button>`,
    )
  }
  function restoreDialog() {
    modal(
      'Restore from backup',
      '<p>Choose a ResumeSuper JSON backup. You can check the file before adding any resumes. Existing drafts stay unchanged.</p>' +
        `<button class="btn primary wide" data-action="choose-backup">${icon('upload')}Choose backup file</button><p class="fine">JSON files up to ${MAX_BACKUP_BYTES / 1048576} MB. Processed on your device.</p>`,
    )
  }
  file.addEventListener('change', async () => {
    const chosen = file.files?.[0]
    file.value = ''
    if (!chosen) return
    pending = []
    try {
      if (chosen.size > MAX_BACKUP_BYTES) throw new Error('This file exceeds the backup size limit.')
      pending = decodeBackup(await chosen.text())
      const existing = await listDrafts()
      const names = new Set(existing.map((d) => d.data.name))
      const items = pending.map((d) => {
        const duplicate = names.has(d.data.name)
        names.add(d.data.name)
        return `<li>${escape(d.data.name)} · ${getTemplate(d.data.design.template).name}${duplicate ? ' · Same name' : ''}${d.trashed ? ' · Trash' : ''}${d.sample ? ' · Example' : ''}</li>`
      })
      modal(
        'Review backup',
        `<p>Restore ${items.length} resume${items.length === 1 ? '' : 's'} as separate copies. No existing resume will be replaced.</p>
        <ul class="backup-list">${items.join('')}</ul>
        <button class="btn primary wide" data-action="confirm-restore">Restore copies</button>`,
      )
    } catch (error) {
      modal(
        'Unable to restore',
        `<p>${escape(error instanceof Error ? error.message : 'Invalid backup.')} Your library is unchanged.</p>` +
          choice('restore', 'upload', 'Choose another backup'),
      )
    }
  })
  function copy(doc: Draft) {
    const cloned = makeDraft(doc.data, doc.sample)
    cloned.data.name = doc.data.name.slice(0, 73) + ' – Copy'
    if (doc.needsReview) cloned.needsReview = true
    return cloned
  }
  async function perform(action: string, el: HTMLElement) {
    const doc = listed.find((d) => d.id === el.dataset.doc)
    switch (action) {
      case 'browse-start':
        modal(
          'Choose a starting template',
          '<p>Classic works for most resumes. Pick any design and change it later.</p>' +
            gallery(selected, true),
        )
        return
      case 'select-template':
        newResume(el.dataset.template)
        return
      case 'new':
      case 'blank':
        newResume(session.draft.data.design.template)
        return
      case 'sample':
        if (await ready()) open(makeDraft(createResume(true), true))
        return
      case 'start-first':
      case 'start-work':
      case 'start-skip': {
        if (!(await ready())) return
        const data = createResume(false)
        data.design.template = selected
        if (action === 'start-first' || (action === 'start-skip' && selected === 'graduate'))
          data.sections = [section('school'), section('project'), section('skills'), section('volunteer')]
        if (action === 'start-work')
          data.sections = [section('work'), section('skills'), section('school'), section('summary')]
        const names = new Set((await listDrafts().catch(() => [])).map((d) => d.data.name))
        let i = 2
        while (names.has(data.name)) data.name = 'My Resume ' + i++
        await saveNew(makeDraft(data), true)
        return
      }
      case 'library':
      case 'trashed':
        await showLibrary(action === 'trashed')
        return
      case 'storage':
        storageInfo()
        return
      case 'retry':
        if (!(await session.flush())) recovery()
        else toast('Saved locally')
        return
      case 'rescue':
        await saveNew(copy(session.draft))
        toast('Your changes are saved in a separate copy.')
        return
      case 'latest':
        modal(
          'Discard this tab’s edits?',
          '<p>Only continue if you have saved a backup or no longer need these changes. If no saved version remains, the example will open.</p>' +
            choice('confirm-latest', 'reset', 'Discard and open saved resume') +
            choice('discard-to-example', 'fresh', 'Discard and open example'),
        )
        return
      case 'discard-to-example':
        open(makeDraft(createResume(true), true))
        return
      case 'confirm-latest': {
        const saved = (await listDrafts()).find((d) => d.id === session.draft.id && !d.trashed)
        open(saved ?? makeDraft(createResume(true), true))
        return
      }
      case 'open-doc':
        if (doc && (await ready())) {
          const current = (await listDrafts()).find((d) => d.id === doc.id && !d.trashed)
          if (current) open(current)
          else await showLibrary()
        }
        return
      case 'tailor':
      case 'copy':
        if (await ready()) {
          await saveNew(copy(doc ?? session.draft))
          if (session.state === 'saved') toast('Copy created. The original is unchanged.')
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
            `<p>${escape(doc.data.name)} will be removed from this browser. This cannot be undone.</p>` +
              choice('purge', 'delete', 'Delete permanently', `data-doc="${doc.id}"`),
          )
          return
        }
        if (action === 'purge') await deleteDraft(doc)
        else await saveDraft({ ...doc, trashed: action === 'trash' })
        if (doc.id === session.draft.id) {
          const others = (await listDrafts())
            .filter((d) => !d.trashed)
            .sort((a, b) => b.updatedAt - a.updatedAt)
          open(others[0] ?? makeDraft(createResume(true), true))
        }
        await showLibrary(action === 'purge')
        return
      }
      case 'backup':
        backup([session.draft], false)
        return
      case 'all-backups':
        backup(await listDrafts(), true)
        return
      case 'save-json':
        fileDownload(
          el.dataset.bulk === 'true' ? 'ResumeSuper library' : pending[0].data.name,
          encodeBackup(pending),
        )
        pending = []
        return
      case 'legacy': {
        const raw = legacyBackup()
        if (raw) fileDownload('ResumeSuper original', raw)
        return
      }
      case 'restore':
        restoreDialog()
        return
      case 'choose-backup':
        file.click()
        return
      case 'confirm-restore': {
        if (!(await ready())) return
        const saved = await importDrafts(pending)
        pending = []
        const first = saved.find((d) => !d.trashed)
        if (first) open(first)
        else await showLibrary(true)
        toast('Backup restored as separate copies.')
        return
      }
      case 'clear-local':
        modal(
          'Clear this device?',
          '<p>This permanently removes all drafts, photos, trash and original migration data saved by ResumeSuper in this browser. Downloaded files stay on your device.</p>' +
            choice('all-backups', 'download', 'Back up all first') +
            choice('forget', 'delete', 'Permanently clear local data'),
        )
        return
      case 'forget':
        await clearAll()
        listed = []
        pending = []
        oldWarning = ''
        open(makeDraft(createResume(true), true))
        toast('Local data cleared.')
        return
    }
  }
  function run(action: string, el: HTMLElement) {
    if (busy) return
    setBusy(true)
    void perform(action, el)
      .catch((error) => {
        modal(
          'Could not finish',
          `<p>${escape(error instanceof ConflictError ? 'Another tab changed this resume. Reopen the library for the latest version.' : error instanceof Error ? error.message : 'Local storage is unavailable.')}</p>` +
            choice('backup', 'download', 'Download current backup'),
        )
      })
      .finally(() => {
        if (busy) setBusy(false)
      })
  }
  async function start() {
    const params = new URLSearchParams(location.search)
    const { drafts, activeId, warning } = await initialize().catch(() => ({
      drafts: [] as Draft[],
      activeId: '',
      warning: 'Storage is unavailable. Use editable backups to keep your work.',
    }))
    oldWarning = warning || ''
    const live = drafts.filter((d) => !d.trashed).sort((a, b) => b.updatedAt - a.updatedAt)
    const last = live.find((d) => d.id === activeId) ?? live[0]
    const initial = last && !params.has('example') ? last : makeDraft(createResume(true), true)
    open(initial)
    if (location.search) window.history.replaceState(null, '', location.pathname)
    if (oldWarning)
      modal(
        'Check your saved work',
        `<p>${escape(oldWarning)}</p>` + legacyAction() + choice('close', 'check', 'Continue editing'),
      )
    else if (params.has('restore')) restoreDialog()
    else if (params.has('library')) await showLibrary().catch(() => recovery())
    else if (params.has('template') || params.has('start')) newResume(params.get('template') || 'classic')
  }
  window.addEventListener('pagehide', () => {
    if (session.unsaved) void session.flush()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && session.unsaved) void session.flush()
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
    get busy() {
      return busy
    },
  }
}
