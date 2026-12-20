export type AIField = {
  key: string
  label: string
  options: [string, string][]
  initial?: string
}

export function coachFields(id: boolean): AIField[] {
  return [
    {
      key: 'topic',
      label: id ? 'Kegiatan' : 'Task',
      options: [
        ['orders', id ? 'Menerima pesanan' : 'Taking orders'],
        ['customers', id ? 'Melayani pelanggan' : 'Helping customers'],
        ['inventory', id ? 'Memeriksa stok' : 'Checking stock'],
        ['records', id ? 'Mencatat data' : 'Keeping records'],
        ['teamwork', id ? 'Membagi tugas' : 'Sharing tasks'],
        ['research', id ? 'Mengumpulkan informasi' : 'Gathering information'],
        ['events', id ? 'Mengatur acara' : 'Organizing events'],
        ['teaching', id ? 'Mengajarkan keterampilan' : 'Teaching a skill'],
      ],
    },
    {
      key: 'setting',
      label: id ? 'Konteks' : 'Setting',
      options: [
        ['work', id ? 'Pekerjaan atau magang' : 'Job or internship'],
        ['family', id ? 'Usaha keluarga' : 'Family business'],
        ['volunteer', id ? 'Kerja sukarela' : 'Volunteering'],
        ['project', id ? 'Proyek sekolah atau pribadi' : 'School or personal project'],
        ['study', id ? 'Tugas kelas' : 'Class assignment'],
      ],
    },
  ]
}
