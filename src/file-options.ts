import { escape, icon } from './ui'

export function formats(name: string, paired: boolean) {
  const files = [
    ['download', 'PDF', 'Keep this layout when you send or print it.'],
    ['word', 'Word', 'Edit in Word. Columns and page breaks may change.'],
    ['txt', 'Plain text', 'Paste your words into an application form.'],
  ]
  return `<div class="file-choices">
    <label>File name<input id="export-name" value="${escape(name)}" maxlength="120" autocomplete="off" spellcheck="false" translate="no"></label>
    ${files
      .map(
        ([key, label, hint]) => `<button data-action="export-file" data-format="${key}">
      <b aria-hidden="true" translate="no">${key === 'download' ? 'PDF' : key === 'word' ? 'DOCX' : 'TXT'}</b>
      <span>${label}<small>${hint}</small></span>${icon('download')}</button>`,
      )
      .join('')}
    <hr>
    <button data-shortcut="backup">${icon('library')}<span>Download editable backup<small>${paired ? 'Includes both documents, hidden details and photos.' : 'Includes hidden details and photos. Open it in ResumeSuper.'}</small></span>${icon('download')}</button>
    <button data-shortcut="print">${icon('print')}Print or save as PDF</button>
  </div>`
}
