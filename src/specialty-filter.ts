// Shared by the document rail, the editor chooser and the template studio.
export const families = [
  ['editorial', 'Editorial', 'Editorial'],
  ['portfolio', 'Portfolio', 'Portofolio'],
  ['academic', 'Academic', 'Akademik'],
  ['executive', 'Executive', 'Eksekutif'],
  ['international', 'International', 'Internasional'],
  ['entertainment', 'Entertainment', 'Hiburan'],
  ['engineering', 'Engineering', 'Teknik'],
  ['community', 'Community', 'Sosial'],
  ['craft', 'Craft & trades', 'Kerajinan'],
] as const
export function familySelect() {
  const id = document.documentElement.lang === 'id'
  return `<select class="ui-input family-select" aria-label="${id ? 'Bidang templat' : 'Template field'}">
 <option value="">${id ? 'Semua bidang' : 'All fields'}</option>
 ${families.map(([key, en, label]) => `<option value="${key}">${id ? label : en}</option>`).join('')}
 </select>`
}
