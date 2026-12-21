import './dashboard.css'
import { $, escape, guide, icon } from './ui'
import { t } from './locale'
import { hasLetter } from './backup'
import type { initialize } from './storage'

const root = $('#dashboard')
const lang = () => document.documentElement.lang
export type View = 'all' | 'resumes' | 'letters'

function start(letters: boolean, shown: number) {
  const welcome = shown === 0
  // When a single document is on display, give Open the primary treatment.
  const main = ' desk-new' + (welcome ? ' ui-primary ui-large' : shown > 1 ? ' ui-primary' : '')
  const create = `<button class="ui-button${main}" data-action="new">${icon('plus')}New resume</button>`
  const letter = `<button class="ui-button${letters ? main : welcome ? ' ui-quiet' : ''}" data-action="new-letter">${icon('email')}New cover letter</button>`
  const importFile = `<button class="ui-button${welcome ? ' ui-quiet' : ''}" data-action="import-file">${icon('upload')}Import PDF or Word</button>`
  if (letters) return `<div class="desk-actions">${letter}</div>`
  if (!welcome) return `<div class="desk-actions">${create}${letter}${importFile}</div>`
  return `<div class="desk-actions">${create}<button class="ui-button ui-large" data-action="guide" aria-haspopup="dialog">${icon('pencil')}Guide me</button></div>
    <div class="welcome-files">${importFile}${letter}</div>`
}

function paths(welcome = false) {
  return `<div class="desk-paths">
    ${(
      [
        ['guide', 'pencil', 'Guide me', 'Build a resume one question at a time'],
        ['studio', 'design', 'Template studio', 'Explore designs by profession'],
        ['profile', 'profile', 'My profile', 'Keep all your experience in one resume'],
        ['ai-tailor', 'spark', 'Tailor for a job', 'Match a copy to a job posting'],
      ] as const
    )
      .filter(([action]) => !welcome || action !== 'guide')
      .map(
        ([
          action,
          key,
          title,
          hint,
        ]) => `<button data-action="${action}" aria-haspopup="dialog" aria-labelledby="path-${action}" aria-describedby="hint-${action}">
    ${icon(key)}<span><b id="path-${action}">${title}</b><span id="hint-${action}">${hint}</span></span>${icon('next')}</button>`,
      )
      .join('')}
  </div>`
}

export async function prepareDashboard(
  { drafts, warning, snapshot }: Awaited<ReturnType<typeof initialize>>,
  trash: boolean,
  view: View,
  focusId?: string,
) {
  const count = drafts.filter((d) => d.trashed).length
  const hasResumes = drafts.some((d) => !d.trashed && !d.kind && !d.sample && !d.needsReview)
  const letters = !trash && view === 'letters'
  const visible = drafts.filter(
    (d) => d.trashed === trash && (trash || view === 'all' || (letters ? hasLetter(d) : !d.kind)),
  )
  const title = trash ? 'Trash' : letters ? 'Cover letters' : view === 'resumes' ? 'Resumes' : 'My documents'
  const empty = !visible.length && !trash
  const restore = `<button class="ui-button ui-quiet" data-action="restore">${icon('reset')}Restore backup</button>`
  // Resolve the relevant controls before leaving the editor. A failed load
  // must keep the current document and its recovery actions accessible.
  const section = visible.length
    ? (await import('./dashboard-documents')).documents
    : empty && !letters
      ? (await import('./dashboard-templates')).starter
      : undefined
  return (legacy: boolean) => {
    const panel = section?.(visible, letters, snapshot?.profile, focusId)
    const local = snapshot ? `<span class="desk-local">${icon('lock')}Drafts stay in this browser</span>` : ''
    const tabs =
      trash || (!drafts.length && view === 'all')
        ? ''
        : `<div class="desk-views ui-tabs" role="group" aria-label="Document type">${(['all', 'resumes', 'letters'] as const).map((tab) => `<button data-action="document-view" data-view="${tab}" aria-pressed="${tab === view}">${tab === 'all' ? 'All' : tab === 'letters' ? 'Cover letters' : 'Resumes'}</button>`).join('')}</div>`
    root.innerHTML = `<div class="desk-nav"><div class="desk-width">
    <a href="/" aria-label="ResumeSuper home"><img src="/mark.svg" width="34" height="34" alt=""><span translate="no">Resume<b>Super</b></span></a>
    <nav aria-label="Documents">
      <button class="ui-button ui-quiet" data-action="library" ${trash ? '' : 'aria-current="page"'}>${icon('library')}My documents</button>
      <button class="ui-button ui-quiet" data-action="saved-content" aria-haspopup="dialog">${icon('project')}Saved content</button>
      <button class="ui-button ui-quiet" data-action="trashed" ${trash ? 'aria-current="page"' : ''}>${icon('delete')}Trash${count ? `<span>${count}</span>` : ''}</button>
    </nav>
    <button class="ui-button ui-quiet" data-action="language" aria-label="Language">${icon('website')}<span>${lang().toUpperCase()}</span></button>
  </div></div>
  <div class="desk-width desk-body">
    ${warning ? `<div class="desk-alert" role="alert">${icon('warning')}<div>${escape(warning)}</div>${legacy ? '<button class="ui-button ui-quiet" data-action="legacy">Save original Phase 1 file</button>' : ''}<button class="ui-button ui-quiet" data-action="library">Try again</button></div>` : ''}
    ${
      empty
        ? `${tabs}<div class="desk-welcome empty-list">
        <div>
          <h1 tabindex="-1">${letters ? 'Write a cover letter' : warning ? title : count ? 'Start a new resume' : 'Create your first resume'}</h1>
          <p>${letters ? (!hasResumes ? 'Start a letter on its own. You can add a matching letter to any resume you create later.' : 'Start with a blank letter or match a resume you’ve already written. You can download each one separately.') : count ? 'Your previous work is in Trash. You can restore it at any time.' : 'Start with a blank page or answer a few questions to build your resume.'}</p>
          ${start(letters, 0)}
          ${letters ? `<div class="welcome-files"><button class="ui-button ui-quiet" data-action="new">${icon('plus')}New resume</button></div>` : ''}
        </div><img class="desk-art" src="${letters ? guide('letter') : '/desk.svg'}" alt="">
      </div><div class="desk-recovery">${local}${restore}</div>${letters ? '' : paths(true) + panel!.html}`
        : `<div class="desk-line desk-title"><div><h1 tabindex="-1">${title}</h1>${local}</div>${trash ? '' : start(letters, visible.length)}</div>${tabs}
        ${trash ? '<p>Open a document to restore it. Items stay here until you delete them permanently.</p>' : ''}
        ${panel?.html ?? `<div class="desk-none empty-list">${icon('delete')}Trash is empty.<button class="ui-button" data-action="library">Back to documents</button></div>`}
        ${trash || letters ? '' : paths()}`
    }
    <div class="desk-footer" tabindex="-1"><div>${icon('lock')}<span>${snapshot ? 'Stored in this browser. Back up your work before clearing site data or changing devices.' : 'Local saving is unavailable. Download an editable backup before leaving.'}</span></div>
      ${drafts.length && snapshot ? `<button class="ui-button ui-quiet" data-action="all-backups">${icon('download')}${warning ? 'Back up readable documents' : 'Back up all'}</button>` : ''}
      ${empty ? '' : restore}
      ${snapshot && (drafts.length || warning || snapshot.achievements) ? '<button class="ui-button ui-quiet ui-danger" data-action="clear-local">Clear device</button>' : ''}
    </div>
  </div>`
    document.title = t(title) + ' | ResumeSuper'
    return panel?.connect()
  }
}
