import { $, escape, icon } from './ui'
import type { Resume } from './model'
import { renderPaper } from './paper-preview'
import { standardDesign } from './templates'
import './file-options.css'

export function formats(name: string, paired: boolean) {
  const files = [
    ['word', 'Word', 'Edit in Word. Columns and page breaks may change.'],
    ['txt', 'Plain text', 'Paste your words into an application form.'],
  ]
  const pdf = (
    key: string,
    label: string,
    note: string,
  ) => `<button data-action="export-file" data-format="${key}">
    <span class="output-paper" aria-hidden="true"></span>
    <span class="output-label">${label}${icon('download')}</span><small>${note}</small></button>`
  return `<div class="file-choices">
    <label>File name<input id="export-name" value="${escape(name)}" maxlength="120" autocomplete="off" spellcheck="false" translate="no"></label>
    <div class="pdf-options">
      ${pdf('download', 'My design PDF', 'Your current design, including any visible images.')}
      ${pdf('standard', 'Standard PDF', 'Same text and links in one column, without images.')}
    </div>
    ${files
      .map(
        ([key, label, hint]) => `<button data-action="export-file" data-format="${key}">
      <b aria-hidden="true" translate="no">${key === 'word' ? 'DOCX' : 'TXT'}</b>
      <span>${label}<small>${hint}</small></span>${icon('download')}</button>`,
      )
      .join('')}
    <button data-shortcut="print">${icon('print')}Print or save as PDF</button>
    <h3 class="review-heading">Private backup</h3>
    <button data-shortcut="backup">${icon('library')}<span>Download editable backup<small>${paired ? 'Includes both documents, hidden details and photos.' : 'Includes hidden details and photos. Open it in ResumeSuper.'}</small></span>${icon('download')}</button>
  </div>`
}

// Use personal previews only. Neither option should fetch a fictional example.
export function showPapers(dialog: HTMLDialogElement, data: Resume, cover: boolean) {
  const creative = $('[data-format=download] .output-paper', dialog)
  const standard = $('[data-format=standard] .output-paper', dialog)
  const design = standardDesign(data.design)
  if (
    !renderPaper(creative, data, data.design.template, cover) ||
    !renderPaper(standard, { ...data, design }, design.template, cover)
  ) {
    creative.hidden = standard.hidden = true
  }
}
