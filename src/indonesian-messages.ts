// Only interface strings are downloaded. Never include the current page,
// document name or any applicant content in the resource address.
let id: Record<string, string>
export async function indonesian() {
  if (!id) {
    const response = await fetch(import.meta.env.ID_COPY, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
    if (!response.ok) throw new Error('Language unavailable')
    const copy = await response.json()
    if (!copy || typeof copy !== 'object' || typeof copy['My documents'] !== 'string')
      throw new Error('Language unavailable')
    id = copy
  }
  return message
}

const label = (text: string) => (Object.hasOwn(id, text) ? id[text] : text)
// Dynamic labels carry the original entry names and counts separately from the UI copy.
function message(text: string): string {
  if (Object.hasOwn(id, text)) return id[text]
  if (text.endsWith('. Storage and backup'))
    return label(text.split('. ')[0]) + '. ' + label('Storage and backup')
  if (text.endsWith(' Your library is unchanged.'))
    return (
      label(text.slice(0, -' Your library is unchanged.'.length)) + ' ' + label('Your library is unchanged.')
    )
  // Local migration and storage warnings can appear together on the dashboard.
  if (text.startsWith('Browser settings prevented') || text.startsWith('Your original draft is still'))
    return text
      .split(/ (?=Local saving is unavailable\.|Some local (?:documents|resumes) could not be read\.)/)
      .map(label)
      .join(' ')
  const bulk = /^This file contains (\d+) saved documents?, including any in Trash\.(?: (.+))?$/.exec(text)
  if (bulk)
    return [
      label('This file contains'),
      bulk[1],
      label('saved documents, including any in Trash.'),
      label(bulk[2] ?? ''),
    ]
      .filter(Boolean)
      .join(' ')
  const restore =
    /^Restore (\d+) documents? as separate copies\. No existing document will be replaced\.$/.exec(text)
  if (restore)
    return [
      label('Restore'),
      restore[1],
      label('documents as separate copies. No existing document will be replaced.'),
    ].join(' ')
  if (text.startsWith('Write your ')) {
    const name = text.slice(11)
    const heading = ['Summary', 'Skills', 'Languages', 'Custom Section'].find(
      (key) => key.toLowerCase() === name,
    )
    return 'Tulis ' + (heading ? label(heading).toLowerCase() : name)
  }
  if (text.includes(', entry ')) {
    return text
      .replace(/, entry (\d+)$/, ', entri $1')
      .replace(/^Add a highlight, bullet (\d+) in /, 'Tambahkan pencapaian, poin $1 di ')
      .replace(/^Manage bullet (\d+) in /, 'Kelola poin $1 di ')
      .replace(/^([^,]+), (.+), entri /, (_, a, b) => label(a) + ', ' + label(b) + ', entri ')
      .replace(/ di (.+), entri /, (_, a) => ' di ' + label(a) + ', entri ')
  }
  if (text.startsWith('· ') && text.includes(' → '))
    return text
      .replace(/ pages?/, ' halaman')
      .replace('Section spacing', 'Jarak antarbagian')
      .replace('Margins', 'Margin')
      .replace('Type', 'Huruf')
  if (text.includes(' · ') || text.startsWith('· '))
    return text
      .replace(/^Example · /, 'Contoh · ')
      .replaceAll('· Cover letter', '· Surat lamaran')
      .replaceAll('· Same name', '· Nama sama')
      .replaceAll('· Trash', '· Sampah')
      .replaceAll('· Example', '· Contoh')
  return text
    .replace(/^Page (\d+) of (\d+)$/, 'Halaman $1 dari $2')
    .replace(/^Page (\d+) starts with$/, 'Halaman $1 dimulai dengan')
    .replace(/^(\d+) pages$/, '$1 halaman')
    .replace(/^Bullet (\d+)$/, 'Poin $1')
    .replace(/^Trash \(/, 'Sampah (')
    .replace(/^Move (.*) to trash$/, 'Pindahkan $1 ke Sampah')
    .replace(/^Tailor a copy of /, 'Sesuaikan salinan ')
    .replace(/^Restore /, 'Pulihkan ')
    .replace(/^Start with /, 'Mulai dengan ')
    .replace(/^Choose /, 'Pilih ')
    .replace(/^Preview /, 'Pratinjau ')
    .replace(/^Manage entry (\d+) in (.+)$/, (_, n, kind) => 'Kelola entri ' + n + ' di ' + label(kind))
    .replace(/^Add entry to /, 'Tambah entri ke ')
    .replace(/^Move or manage /, 'Pindahkan atau kelola ')
    .replace(/^Manage /, 'Kelola ')
    .replace(/^Show /, 'Tampilkan ')
    .replace(/^Hide /, 'Sembunyikan ')
    .replace(/ hidden\.$/, ' disembunyikan.')
    .replace(/ shown\.$/, ' ditampilkan.')
    .replace(/ moved up\.$/, ' dipindah ke atas.')
    .replace(/ moved down\.$/, ' dipindah ke bawah.')
}
