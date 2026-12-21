import { expect, test } from '@playwright/test'
import { localRequirements, reviewedRequirements, type Requirement } from '../src/job-requirements'

function check(level: Requirement['level'], quotes: string[]) {
  for (const quote of quotes) {
    expect(localRequirements(quote), quote).toEqual([{ quote, level }])
    // A bad model label cannot turn a duty into an instruction or vice versa.
    const wrong = level === 'instruction' ? 'required' : 'instruction'
    const reviewed = reviewedRequirements(quote, [{ quote, level: wrong }])
    expect(reviewed, quote).toMatchObject([{ quote, level }])
  }
}

test('a document format, deadline or subject line can be part of the work', () => {
  check('required', [
    'You must convert invoices from DOCX to PDF.',
    'PDF editing experience is necessary.',
    'Pelamar wajib mengarsipkan faktur dalam format PDF.',
  ])
  check('unclear', [
    'Welcome visitors and schedule interviews between clients and managers.',
    'Send PDF receipts to customers before the delivery deadline.',
    'Compare email subject lines for the weekly newsletter.',
    'Share work with subject matter experts.',
    'Document customer requirements for the product team.',
    'Pantau tenggat pengiriman dan kirim dokumen ke bagian gudang.',
    'Menentukan prioritas pekerjaan antara tim desain dan percetakan.',
  ])
})

test('both short submission formats and complete application directions stay out of matching', () => {
  check('instruction', [
    'Portfolio in PDF.',
    'Please submit a single PDF before Monday.',
    'Submit a PDF with subject STOCK-25.',
    'Kirimkan PDF dengan subjek STOK-25.',
    'DOCX or PDF only.',
    'Email subject: RETAIL-7.',
    'Attach a summary of how you organized meetings and resolved scheduling issues along with a transcript.',
    'Lampirkan dua contoh foto terbaik dalam satu berkas PDF.',
    'Kirimkan rekaman singkat tentang pengalaman bekerja dengan tamu dari berbagai negara bersama CV.',
    'Cantumkan hari kerja pilihan Anda saat melamar.',
    'Sertakan tulisan yang sudah diterbitkan dalam lamaran.',
  ])
})

test('a split source cannot turn part of a submission instruction into a duty', () => {
  const start =
    'Include a summary of how you managed a project from start to finish, covering changes you made to the schedule, the way you worked with other teams, how you documented progress and the result you shared with the client'
  const end = 'along with a link to your portfolio.'
  const quote = start + ' ' + end
  expect(quote.length).toBeGreaterThan(240)
  expect(
    reviewedRequirements(quote, [
      { quote: start, level: 'required' },
      { quote: end, level: 'unclear' },
    ]),
  ).toEqual([{ quote, level: 'instruction', local: true }])
})

test('explicit priority and choice cues differ from ordinary duties and waivers', () => {
  check('preferred', [
    'We’d love some experience running group classes.',
    'It would help if you know how to calibrate a scale.',
    'Pengalaman memandu tur akan lebih dipertimbangkan.',
  ])
  check('alternative', [
    'Applicants can choose between drawing plans and building scale models.',
    'Pelamar boleh memilih antara menyiapkan pesanan dan mengantar paket.',
  ])
  check('unclear', [
    'Previous experience using a scanner is not necessary.',
    'Anda tidak perlu memiliki kendaraan untuk melamar.',
  ])
})
