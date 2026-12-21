// A subject can appear on either side of a transaction. Track who performed
// the work and whether the posting explicitly requires a channel or method.
// Keep this independent of AI wording, which can omit such details.
const duties = [
  [
    /\b(?:translat(?:e|ing|ion)|menerjemahkan|penerjemahan|mengalihbahasakan)\b/i,
    /\b(?:translat\w*|interpret\w*|versions? of|versi bahasa|menerjemahkan|penerjemahan|terjemahan|mengalihbahasakan)\b/i,
  ],
  [
    /\b(?:demonstrat(?:e|ing) (?:how|products?|equipment|use|methods?|tools?|techniques?)|memperagakan|mendemonstrasikan)\b/i,
    /\b(?:demonstrat\w*|demos?|show\w*|walked|presented|taught|trained|memperagakan|mendemonstrasikan|menunjukkan|mengajarkan|mempraktikkan|menjelaskan)\b/i,
  ],
  [
    /\b(?:obtain\w*|collect\w*|request\w*|gather\w*|chase\w*|meminta|mengumpulkan) (?:\w+ ){0,2}(?:signatures?|sign offs?|tanda tangan)\b/i,
    /\b(?:signatures?|signed|sign offs?|tanda tangan|ditandatangani|menandatangani|bukti penerimaan)\b/i,
  ],
  [
    /\b(?:mengurus pengajuan|apply for|submitting applications? for|filing for)\b/i,
    /\b(?:register\w*|appl\w*|submi\w*|filed|obtain\w*|secur\w*|mengurus|mendaftar\w*|mengajukan|pengajuan|mendapatkan|memproses)\b/i,
  ],
  [
    /\b(?:teach(?:ing)?|taught|tutoring|mengajarkan|mengajar|melatih)\b/i,
    /\b(?:teach(?:ing)?|taught|instruct\w*|tutor\w*|trained|coach\w*|led|mentored|guided|helped (?:pupils|students|children|learners)|explained|lessons?|les|bimbingan|mengajarkan|mengajar|melatih|mengajari|mendampingi|membimbing|memandu|menjelaskan|membantu|mengampu)\b/i,
  ],
]
const methods = [
  [
    /\b(?:(?:by|over|via|on|through) (?:the )?(?:phone|telephone)|phone calls?|telephone calls?|(?:lewat|melalui|via) (?:panggilan )?telepon)\b/i,
    /\b(?:phones?|telephone|telepon|menelepon|menelpon|nelpon|phoned|calling|dialed|panggilan|calls?|called|outbound|inbound)\b/i,
  ],
  [
    /\b(?:delivered (?:goods|packages|parcels)|proof of delivery|delivery signatures?|bukti pengiriman|bukti penerimaan barang)\b/i,
    /\b(?:deliver\w*|recipients?|packages?|parcels?|shipments?|consignments?|goods|drop offs?|paket|kiriman|penerima|pengiriman|barang|surat jalan)\b/i,
  ],
  [
    /\b(?:collect(?:ing)?|obtain(?:ing)?|gather(?:ing)?|mengambil|mengumpulkan) (?:[a-z]+ ){0,2}(?:samples?|specimens?|sampel|spesimen)\b/i,
    /\b(?:collect\w*|obtain\w*|gather\w*|drew|took|sampled|mengambil|mengumpulkan|sampling)\b/i,
  ],
  [
    /\b(?:recover(?:ing)?|restor(?:e|ing)|memulihkan)\b/i,
    /\b(?:retriev\w*|repair\w*|recover\w*|restor\w*|fix\w*|troublesho\w*|solved|resolved|reinstat\w*|memperbaiki|memulihkan|mengembalikan|mengatasi|membetulkan|menangani|perbaikan)\b/i,
  ],
  [
    /\b(?:grind size|coffee grind|gilingan kopi|kehalusan gilingan)\b/i,
    /\b(?:grind\w*|ground coffee|penggiling\w*|gilingan|menggiling|grinder)\b/i,
  ],
  [
    /\b(?:by fabric|fabric type|by material|jenis kain|jenis bahan)\b/i,
    /\b(?:fabrics?|materials?|cotton|wool|silk|synthetics?|linen blends?|polyester|tekstil|kain|bahan|katun|wol|sutra)\b/i,
  ],
  [
    /\b(?:tray service|using (?:a )?trays?|dengan baki|menggunakan baki|memakai baki)\b/i,
    /\b(?:trays?|baki|nampan)\b/i,
  ],
  [
    /\b(?:garnish\w*|icing|cake (?:lettering|decoration)|menghias kue)\b/i,
    /\b(?:garnish\w*|icing|frosting|decorating|piping|piped|hiasan|menghias)\b/i,
  ],
  [
    /\b(?:packaging design|desain kemasan|design(?:ing)? packaging)\b/i,
    /\b(?:design\w*|draft\w*|creat\w*|layout|desain|mendesain|merancang|menggambar|membuat|menyusun)\b/i,
  ],
  [
    /\b(?:garment patterns?|pola (?:baju|pakaian)|memotong kain)\b/i,
    /\b(?:garment\w*|cloth\w*|pattern making|fabric|sewing|menjahit|memotong|pakaian|baju|kain|rok|kemeja)\b/i,
  ],
  [
    /\b(?:raw material requirements|kebutuhan bahan|portion requirements)\b/i,
    /\b(?:required|needed|requirements?|portions?|recipe|forecast\w*|quantities|kebutuhan|bahan baku|resep|porsi|dibutuhkan|diperlukan)\b/i,
  ],
]
const conditionsList = [...duties, ...methods]

const delegation =
  /\b(?:referred|forwarded|escalated|passed|routed|asked|menyerahkan|meneruskan|mengalihkan|meminta)\b.{0,90}\b(?:manager|supervisor|colleague|finance|managerial|team|atasan|manajer|rekan|tim|bagian)\b/i
const translation =
  /\b(?:translat\w*|interpret\w*|versions? of|versi bahasa|menerjemahkan|penerjemahan|terjemahan|mengalihbahasakan)\b/i

export function conditions(text: string) {
  const target =
    translation.test(text) &&
    text.match(/\b(?:into|to|ke|dalam) (?:bahasa )?(english|inggris|indonesian|indonesia)\b/i)?.[1]
  return {
    required: conditionsList.map(([ask]) => ask.test(text)),
    evidence: conditionsList.map(([, proof]) => proof.test(text)),
    target: target ? (/^(?:english|inggris)$/i.test(target) ? 'en' : 'id') : null,
    delegated: delegation.test(text),

    issued:
      /\b(?:issu(?:e|ed|ing)|authoriz\w*|approv\w*|process(?:ing)?|menyetujui|menerbitkan|memproses|mengeluarkan)\b/i.test(
        text,
      ),
    intendedAction:
      /\b(?:prepar(?:e|ing|ed)|schedul(?:e|ing|ed)|book(?:ing|ed)?|author(?:ing|ed)?|writ(?:e|ing|ten)|wrote|design(?:ing|ed)?|creat(?:e|ed|ing)|menyusun|menjadwalkan|memesan|menulis|membuat|menyiapkan)\b/i.test(
        text,
      ),
    reproduction:
      /^(?:i )?(?:printed|photocopied|filed|archived|stored|distributed|scanned|read|mencetak|mengarsipkan|menggandakan|memindai|menyimpan|membagikan)\b/i.test(
        text.trim(),
      ),
  }
}

type Context = ReturnType<typeof conditions>
export function compatible(ask: Context, line: Context, alternative: boolean) {
  if (ask.target && line.target && ask.target !== line.target) return false
  if (ask.issued && line.delegated) return false
  if (ask.intendedAction && line.reproduction && !line.intendedAction && !ask.reproduction) return false
  // When a tool or channel is one of several choices, a single choice suffices.
  return ask.required.every(
    (required, i) => !required || (alternative && i >= duties.length) || line.evidence[i],
  )
}
