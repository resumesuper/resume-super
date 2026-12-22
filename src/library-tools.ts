import { clearTemplatePreferences } from './template-preferences'
import { t } from './locale'
import { $, choice, escape, icon } from './ui'
import {
  clearAll,
  decodeBackup,
  encodeBackup,
  importDrafts,
  legacyBackup,
  listDrafts,
  MAX_BACKUP_BYTES,
  type Draft,
} from './storage'
import type { Session } from './session'

type Tools = {
  modal: (title: string, body: string) => void
  fileDownload: (name: string, json: string) => void
  getTemplate: (id: string) => { name: string }
  legacyAction: () => string
  session: Session
  recovery: () => void
  openSaved: (saved: Draft) => void
}

// Keep pending snapshots scoped to this library. The native picker and
// download run directly from the clicks on the already loaded dialogs.
export function libraryTools({
  modal,
  fileDownload,
  getTemplate,
  legacyAction,
  session,
  recovery,
  openSaved,
}: Tools) {
  let pending: Draft[] = []
  let legacyToClear: string | null = null
  function reset() {
    pending = []
    legacyToClear = null
  }
  function storageInfo() {
    if (session.state === 'failed' || session.state === 'conflict') return recovery()
    modal(
      session.state === 'saved' ? 'Saved in this browser' : 'Storage and backup',
      '<p>Editing on another device? Take an editable backup with you. Clearing browser data removes local documents.</p>' +
        choice('versions', 'reset', 'Version history') +
        choice('backup', 'download', 'Download editable backup') +
        choice('restore', 'upload', 'Restore from backup') +
        choice('library', 'library', 'My documents') +
        legacyAction(),
    )
  }

  async function reviewSaved(revision?: number) {
    modal('Review saved version', '<p id="loading-review" role="status">Opening…</p>')
    const loading = $('#loading-review')
    const saved = (await listDrafts()).find((d) => d.id === session.draft.id && !d.trashed)
    if (!loading.closest('dialog[open]')) return
    if (saved && saved.revision === revision) {
      loading.closest('dialog')!.close()
      openSaved(saved)
      return
    }
    // Never discard local edits for a different revision or a deleted draft.
    // A new write between preview and confirmation needs a fresh decision.
    const preview = saved ? (await import('./versions')).conflictPreview(saved, session.draft) : ''
    if (!loading.closest('dialog[open]')) return
    const message = !saved
      ? 'This document was removed in another tab. Your edits are still here.'
      : revision === undefined
        ? 'Compare the saved document with your edits before deciding which to keep.'
        : 'The saved document changed again. Review it before discarding your edits.'
    modal(
      'Review saved version',
      `<p role="status">${message}</p>${preview}` +
        choice('rescue', 'copy', 'Save these edits as a copy') +
        choice('backup', 'download', 'Download editable backup') +
        (saved
          ? choice(
              'confirm-latest',
              'reset',
              'Discard and open saved document',
              `data-revision="${saved.revision}"`,
            )
          : choice('latest-removed', 'reset', 'Discard unsaved changes…')),
    )
  }

  function discardPrompt() {
    modal(
      'Discard this tab’s edits?',
      '<p>Only continue if you have saved a backup or no longer need these changes.</p>' +
        choice('backup', 'download', 'Download editable backup') +
        (session.draft.revision && session.state === 'failed'
          ? choice('review-latest', 'reset', 'Review saved version')
          : '') +
        choice('discard-edits', 'library', 'Discard and return to My documents'),
    )
  }

  function backup(docs: Draft[], bulk: boolean, partial = false) {
    if (!docs.length)
      throw new Error('No readable documents remain. Reopen My documents to check your library.')
    pending = structuredClone(docs)
    const summary = bulk
      ? `This file contains ${docs.length} saved document${docs.length === 1 ? '' : 's'}, including any in Trash.`
      : `<span translate="no">${escape(docs[0].data.name)}</span> · <span>Edit this document in another browser.</span>`
    modal(
      'Download editable backup',
      `<p>${summary} Keep it private. It can include personal details, hidden entries and photos. Send employers the PDF instead.</p>
      <p>Version history and saved content stay in this browser.</p>
      ${partial ? '<p>Some local data could not be read and will be missing from this backup. Keep your browser data until you recover it.</p>' + legacyAction() : ''}
      <button class="btn primary wide" data-action="save-json" data-bulk="${bulk}">${icon('download')} Download backup</button>`,
    )
  }
  function restoreDialog() {
    modal(
      'Restore from backup',
      '<p>Choose a ResumeSuper JSON backup. You can check the file before adding any documents. Existing drafts stay unchanged.</p>' +
        `<button class="btn primary wide" data-action="choose-backup">${icon('upload')}Choose backup file</button><p class="fine">JSON files up to ${MAX_BACKUP_BYTES / 1048576} MB. Processed on your device.</p>`,
    )
  }
  async function reviewFile(chosen: File) {
    modal('Review backup', '<p id="reading-backup" role="status">Reading backup…</p>')
    const reading = $('#reading-backup')
    try {
      if (chosen.size > MAX_BACKUP_BYTES) throw new Error('This file exceeds the backup size limit.')
      const json = await chosen.text()
      // A canceled read must not replace a later preview or download.
      if (!reading.closest('dialog[open]')) return
      const incoming = decodeBackup(json)
      const existing = await listDrafts()
      if (!reading.closest('dialog[open]')) return
      pending = incoming
      const names = new Set(existing.map((d) => d.data.name))
      const items = pending.map((d) => {
        const duplicate = names.has(d.data.name)
        names.add(d.data.name)
        return `<li><span translate="no">${escape(d.data.name)}</span> · ${d.kind ? t('Cover letter') : getTemplate(d.data.design.template).name}${duplicate ? ' · Same name' : ''}${d.trashed ? ' · Trash' : ''}${d.sample ? ' · Example' : ''}</li>`
      })
      modal(
        'Review backup',
        `<p>Restore ${items.length} document${items.length === 1 ? '' : 's'} as separate copies. No existing document will be replaced.</p>
        <ul class="backup-list">${items.join('')}</ul>
        <button class="btn primary wide" data-action="confirm-restore">Restore copies</button>`,
      )
    } catch (error) {
      if (!reading.closest('dialog[open]')) return
      modal(
        'Unable to restore',
        `<p>${escape(error instanceof Error ? error.message : 'Invalid backup.')} Your library is unchanged.</p>` +
          choice('restore', 'upload', 'Choose another backup'),
      )
    }
  }
  function download(bulk: boolean) {
    fileDownload(bulk ? 'ResumeSuper library' : pending[0].data.name, encodeBackup(pending))
    pending = []
  }
  async function confirmRestore() {
    const saved = await importDrafts(pending)
    pending = []
    return saved
  }
  function clearPrompt(listed: { drafts: Draft[]; warning?: string }) {
    legacyToClear = legacyBackup()
    modal(
      'Clear this device?',
      '<p>This permanently removes all resumes, letters, photos, Trash, version history, saved content and original migration data in this browser. Downloaded files stay on your device.</p>' +
        (listed.warning
          ? '<p>Some local documents are unreadable. Clearing this device also deletes those records.</p>'
          : '') +
        legacyAction() +
        (listed.drafts.length
          ? choice(
              'all-backups',
              'download',
              listed.warning ? 'Back up readable documents' : 'Back up all first',
            )
          : '') +
        choice('forget', 'delete', 'Permanently clear local data'),
    )
  }
  async function forget(snapshot: Parameters<typeof clearAll>[0]) {
    await clearAll(snapshot, legacyToClear)
    clearTemplatePreferences()
    reset()
  }
  return {
    reset,
    storageInfo,
    reviewSaved,
    discardPrompt,
    backup,
    restoreDialog,
    reviewFile,
    download,
    confirmRestore,
    clearPrompt,
    forget,
  }
}
