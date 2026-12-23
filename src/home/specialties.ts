// Pocket-sized illustrations introduce the kinds of work a layout can hold.
export const symbols: Record<string, string> = {
  engineering:
    '<path fill="#2b4894" d="M22 1 41 11v22L22 43 3 33V11z"/><path fill="#bcd6fa" d="m22 4 16 8-16 9L6 12z"/><path fill="#4aaac6" d="m24 23 14-8v16l-14 8z"/><path fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" d="M8 20l5 6-4 2m6 3 4 2"/><path fill="#f9cb76" d="m25 13 7-4 4 2-7 4z"/>',
  community:
    '<circle cx="22" cy="9" r="6" fill="#da7848"/><path d="M11 28v-3a11 10 0 0 1 22 0v3Z" fill="#f7ac71"/><circle cx="9" cy="21" r="5.5" fill="#145e59"/><path fill="#29897b" d="M0 35a10 9 0 0 1 20 0v5H4z"/><circle cx="35" cy="21" r="5.5" fill="#623876"/><path fill="#9964ab" d="M24 35a10 9 0 0 1 20 0l-4 5H24z"/><path fill="#fff1cb" d="M22 29c-5-7-13 0 0 8 13-8 5-15 0-8"/>',
  craft:
    '<g transform="rotate(-32 22 22)"><rect x="6" y="4" width="13" height="37" rx="2" fill="#efbc59" stroke="#7a441f" stroke-width="1.4"/><path d="M7 10h7m-7 5h4m-4 5h7m-7 5h4m-4 5h7m-7 5h4" stroke="#7a441f" stroke-width="1.7"/></g><g transform="rotate(39 22 22)"><path fill="#ab4829" d="M17 5h10v26l-5 10-5-10z"/><path fill="#ffcdaa" d="M17 30h10l-5 10z"/><path fill="#422943" d="m20 36 2 5 2-5zm-3-26h10v3H17z"/><path d="M20 14v15" stroke="#ffd4ad" stroke-width="2"/></g>',
  editorial:
    '<g transform="rotate(-11 24 22)"><rect x="6" y="6" width="28" height="31" rx="2" fill="#684053"/><rect x="10" y="7" width="28" height="32" rx="2" fill="#ffceb7" stroke="#9f493e" stroke-width="1.5"/><path fill="#9f4036" d="M15 12h18v5H15zm0 9h8v9h-8z"/><path stroke="#9f4036" stroke-width="1.7" d="M26 22h7m-7 4h7m-7 4h7m-18 4h18"/></g>',
  portfolio:
    '<g transform="rotate(-11 22 22)"><rect x="2" y="8" width="29" height="24" rx="1.5" fill="#7757af"/><circle cx="10" cy="16" r="4" fill="#ffdf62"/></g><g transform="rotate(9 30 28)"><rect x="10" y="13" width="32" height="26" rx="2" fill="#fcfaff" stroke="#7654a0" stroke-width="1.6"/><path fill="#f5ae92" d="M14 17h24v18H14z"/><circle cx="30" cy="22" r="4" fill="#fff5e2"/><path fill="#6543a4" d="M14 35v-7l8-5 10 7 6-2v7z"/></g>',
  academic:
    '<path fill="#166864" d="m7 22 15 5 14-5v10q-12 10-29 0z"/><path fill="#61c4a4" stroke="#125653" stroke-width="1.7" d="m2 16 20-10 20 10-20 10z"/><path fill="none" stroke="#104f4e" stroke-width="2" d="m22 15 16 4v13"/><circle cx="38" cy="33" r="3" fill="#ef9158"/>',
  executive:
    '<path stroke="#866024" stroke-width="3" fill="none" d="M15 14v-4q0-3 3-3h8q3 0 3 3v4"/><rect x="4" y="13" width="36" height="24" rx="4" fill="#523f39"/><path d="M3 17q0-5 5-5h28q5 0 5 5v4L22 28 3 21z" fill="#e9a647"/><rect x="19" y="22" width="6" height="8" rx="1" fill="#fff1c8"/>',
  international:
    '<circle cx="20" cy="21" r="17" fill="#9fd9f6" stroke="#19547a" stroke-width="1.6"/><g fill="none" stroke="#19547a" stroke-width="1.6" transform="rotate(17 20 21)"><ellipse cx="20" cy="21" rx="8" ry="17"/><path d="M3 21h34M6 12q14 4 28 0M6 30q14-4 28 0"/></g><path fill="#164e90" d="M15 32 43 19l-6 21-7-8-6 5-1-4 13-10-16 10z"/>',
  entertainment:
    '<g transform="rotate(-9 22 22)"><rect x="4" y="16" width="36" height="21" rx="3" fill="#233765"/><path fill="#c6cdef" d="M8 22h28v2H8zm0 5h15v2H8zm18 0h10v2H26z"/><g transform="rotate(-10 4 14)"><path fill="#233765" d="M4 9h36v7H4z"/><path stroke="#f2bd52" stroke-width="4" d="m8 9 4 7m5-7 4 7m5-7 4 7m5-7 4 7"/></g></g>',
}
export const introductions: Record<string, [string, string]> = {
  engineering: [
    'Lead with projects, then show the tools, methods and systems you used.',
    'Awali dengan proyek, lalu tampilkan alat, metode, dan sistem yang Anda gunakan.',
  ],
  community: [
    'Connect your experience to the people and programs you served.',
    'Ceritakan pengalaman Anda mendampingi masyarakat dan menjalankan program sosial.',
  ],
  craft: [
    'Show what you made, the tools you work with and where you trained.',
    'Tampilkan hasil karya, alat yang digunakan, dan pelatihan yang Anda ikuti.',
  ],
  editorial: [
    'Put bylines, publications and selected stories up front.',
    'Tampilkan artikel pilihan dan media yang menerbitkan tulisan Anda.',
  ],
  portfolio: [
    'Pair selected projects with images and links to your work.',
    'Lengkapi proyek pilihan dengan gambar dan tautan karya Anda.',
  ],
  academic: [
    'Make space for degrees, publications, teaching and grants.',
    'Susun pendidikan, publikasi, pengalaman mengajar, dan hibah.',
  ],
  executive: [
    'Lead with results, leadership roles and board appointments.',
    'Tonjolkan hasil, pengalaman memimpin, dan jabatan dewan.',
  ],
  international: [
    'Highlight languages and qualifications in globally inspired layouts.',
    'Tampilkan bahasa dan kualifikasi dalam desain dari berbagai belahan dunia.',
  ],
  entertainment: [
    'List productions, roles and collaborators in a credits section.',
    'Susun produksi, peran, dan kolaborator dalam bagian kredit.',
  ],
}
