import { actionForms } from './job-action-forms'

// Narrower than the broad related wording used for discovery. The first
// action a person describes often distinguishes doing work from receiving,
// filing, printing, translating or checking someone else's work.
const actions = `check verify review inspect monitor examine validate audit confirm assess memeriksa memverifikasi meninjau memvalidasi mengecek menilai memastikan menelusuri memindai scan
count tally total hitung menghitung menjumlahkan
calculate compute estimate work_out menghitung mengestimasi mengalkulasi memperkirakan
weigh timbang menimbang
measure gauge mengukur
balance reconcile match check verify mencocokkan merekonsiliasi
compare contrast benchmark membandingkan menyandingkan
budget allocate menganggarkan mengalokasikan
forecast predict project memprediksi memproyeksikan memperkirakan meramalkan
observe watch monitor track oversee memantau melacak mengawasi mengamati
analyse analyze study evaluate interpret menelaah menganalisis mengevaluasi meneliti
test trial experiment menguji mencoba
find detect identify flag spot locate found mencari menemukan mengidentifikasi mendeteksi menandai
repair fix resolve troubleshoot restore debug memperbaiki menyelesaikan mengatasi memulihkan
restore recover retrieve memulihkan mengembalikan
prevent protect reduce avoid mencegah melindungi mengurangi
collect gather obtain get got took take receive menghimpun mengumpulkan mengambil mendapatkan meminta menerima
ask request seek solicit meminta mengajukan
donate raise fundraise menggalang menghimpun
issue provide give gave distribute grant hand deliver pay paid memberikan menyerahkan menerbitkan membayar
process complete execute handle operate carry_out finish perform memproses menangani menuntaskan menyelesaikan melaksanakan
approve authorize authorise menyetujui mengesahkan
pay settle reimburse refund membayar melunasi mengembalikan
charge bill invoice menagih
chase follow_up remind pursue menagih mengingatkan menindaklanjuti
order purchase buy bought memesan membeli
negotiate bargain haggle menegosiasikan bernegosiasi menawar merundingkan
sell sold upsell menjual menawarkan berjualan
market promote advertise campaign memasarkan mempromosikan mengiklankan
prospect recruit source mencari menjaring merekrut
screen shortlist select assess evaluate menyeleksi menyaring memilih menilai
interview survey poll wawancara mewawancarai menyurvei
book reserve schedule arrange set_up jadwalkan memesan menjadwalkan mengatur
reschedule rearrange rebook move change update menjadwalkan_ulang mengubah memindahkan memperbarui
plan draw_up organise organize arrange schedule coordinate merencanakan menyusun mengatur merancang
host organize organise run ran arrange coordinate facilitate menyelenggarakan mengadakan mengoordinasikan memfasilitasi
lead led run ran head supervise manage direct oversee memimpin mengelola mengawasi mengarahkan
train teach taught instruct tutor coach mentor educate guide show showed mengajar mengajari mengajarkan melatih membimbing mengedukasi menunjukkan
help explain assist support guide accompany aid membantu mendampingi memandu membimbing
learn study attend take took belajar mengikuti mempelajari menghadiri
present speak spoke deliver address announce mempresentasikan menyampaikan mengumumkan
guide direct escort lead led walk show showed explain memandu membimbing memimpin mengarahkan menunjukkan menjelaskan mengantar
explain demonstrate advise describe show showed answer respond inform menjelaskan mencontohkan mendemonstrasikan memperagakan memandu memberitahu menjawab
welcome greet receive meet met menyambut menyapa menerima
answer respond reply membalas handle resolve address assist menjawab merespons menanggapi menangani melayani
contact arrange reach call ring phone notify remind text email follow_up inform menghubungi menelepon menelpon memberitahu mengingatkan mengabari
send sent mail distribute deliver share hand circulate dispatch mengirim membagikan mendistribusikan menyampaikan mengantarkan menyerahkan
pass forward escalate refer route redirect meneruskan mengeskalasi merujuk mengalihkan
register enroll enrol sign_up check_in admit record log mendaftarkan mendata mencatat memasukkan
record note log document capture enter list input compile transcribe write wrote mencatat memasukkan merekam mendata menginput merekap mendokumentasikan menulis
summarize summarise recap compile consolidate report merangkum meringkas melaporkan merekap menyusun
file archive store save upload mengarsipkan menyimpan mengunggah
sort group separate classify divide categorize organise organize memisahkan memilah menyortir membagi mengelompokkan menata
print copy photocopy reproduce mencetak menyalin memfotokopi menggandakan
scan digitize digitise convert memindai mendigitalkan mengonversi
convert transform turn digitize change mengubah mengonversi
translate localize localise interpret menerjemahkan mengalihbahasakan
write wrote draft produce compose author compile develop prepare create make made penulis menulis membuat menyiapkan merancang menyusun
check proofread edit correct review proof rewrite revise memperbaiki menyunting mengedit memeriksa mengoreksi menyeragamkan
edit trim cut splice sync synchronize synchronise caption menyelaraskan mengedit menyunting memotong menyesuaikan
publish post upload release menerbitkan memublikasikan mengunggah menayangkan
moderate review remove filter delete memoderasi menghapus meninjau menyaring
clean remove eliminate clear deduplicate merge delete hide redact anonymize mask strip membersihkan menghapus menghilangkan menyamarkan menggabungkan
create produce develop build built make made form design construct prepare implement set_up generate plan mengembangkan membuat membangun merancang menyusun menghasilkan menyiapkan membentuk
draw drew draft sketch map illustrate design render menggambar membuat merancang memetakan mendesain
arrange assemble set_up build built construct put_together lay_out menata menyusun merangkai membuat merakit
design style decorate arrange display mendesain menata menghias merancang
photograph film shoot shot record capture take took memotret merekam mengambil
code program implement develop write wrote build built design automate membuat membangun mengembangkan menulis memprogram mengimplementasikan
install set_up deploy configure connect assemble pair fit mount memasang menyiapkan merakit menghubungkan mengonfigurasi
adjust fit calibrate tune set resize menyesuaikan menyetel mengatur mengkalibrasi
operate use run ran drive drove manage menjalankan menggunakan mengoperasikan mengendarai mengemudikan
maintain service inspect clean care merawat memelihara membersihkan
update edit change revise correct modify replace refresh memperbarui memperbaharui mengubah mengganti menyesuaikan
pack package wrap box bag bundle mengemas membungkus mengepak
seal close secure tape fasten menyegel merekatkan menutup
label tag mark attach stick apply melabeli menempelkan memasang memberi
stock replenish restock refill fill put display place menambah mengisi memajang menata menempatkan
pick retrieve collect select gather mengambil memilih mengumpulkan
load unload lift carry handle move transport drive deliver bring brought take took memuat membongkar mengangkat membawa memindahkan mengantar mengirim mengangkut
wash clean scrub bathe sweep mop sanitise sanitize disinfect rinse wipe sterilize membersihkan mencuci menyikat mengepel membilas menyapu memandikan mensterilkan
cook prepare make made boil bake fry steam mix blend combine brew memasak mengolah membuat menyiapkan merebus memanggang menggoreng mencampur meracik menyeduh
pour serve dispense present give gave bring brought menuangkan menyajikan menghidangkan melayani memberikan membawa
cut trim slice chop fillet carve memotong mengiris mencincang
sew stitch tailor menjahit menyulam
solder weld menyolder mengelas
apply submit file register mengajukan mengurus mendaftar mendaftarkan
renew extend process membership_renewals memperpanjang memperbarui memperbaharui perpanjang
reduce decrease shorten cut lower mengurangi memperpendek mempersingkat menurunkan
improve grow increase raise expand memperbaiki meningkatkan menambah memperluas
remove delete erase wipe dispose discard menghapus menghilangkan membuang
connect wire link join hook memasang menghubungkan menyambung merangkai
insert sew attach install fasten fit memasang menjahit menyematkan
plant grow cultivate raise harvest merawat menumbuhkan menanam membudidayakan memanen
transport accompany drive drove guide direct memandu mendampingi mengarahkan mengantar mengemudikan
map plot outline document draw drew chart memetakan menggambar membuat menggambarkan
prepare style arrange tie tied assemble lay_out design merangkai menata menyusun merancang
respond resolve remedy follow_up replace handle solve menangani menindaklanjuti mengatasi menyelesaikan
document record produce draft develop describe design write wrote menyusun mencatat membuat merancang menulis menggambarkan`

const families = new Map<string, Set<number>>()
for (const [i, row] of actions.split('\n').entries()) {
  for (const key of row.split(' ')) {
    for (const word of [key, ...actionForms(key)]) {
      // In a candidate line "a payment" is not the same as "paid".
      if (/^(?:di\w{4,}|pe\w+an|tambah|buat|terima|tahu|jadwal|kerja)$/.test(word) && key !== word) continue
      const ids = families.get(word) ?? new Set<number>()
      ids.add(i)
      families.set(word, ids)
    }
  }
}

const filler =
  /^(?:am|been|are|need|want|seeking|hire|hiring|must|requires?|looking|comfortable|able|willing|good|skills?|applicants?|candidate|candidates|experience|new|every|have|will|could|should|would|previous|previously|work|job|duties|love|role|following|such|either|required|preferred|bonus|essential|biasa|pengalaman|penguasaan|pekerjaan|tugas|pelamar|untuk|wajib|mampu|kandidat|pernah|bertugas|bisa|telah|menjadi|kami|anda|kamu|sedang|memiliki|melakukan|berpengalaman|terbiasa|diutamakan|paham|terampil|harus|akan|yang|nilai|tambah|bersedia|mempunyai|dapat|menguasai|termasuk|dibutuhkan)$/

function englishRoots(word: string) {
  if (word.length < 4) return [word]
  const root = word.replace(/(?:ed|ing|s)$/, '')
  const choices = [word, root, root + 'e']
  if (/(.)\1$/.test(root)) choices.push(root.slice(0, -1))
  if (/(?:ies|ied)$/.test(word)) choices.push(word.slice(0, -3) + 'y')
  return choices
}

export function actionsIn(text: string, request: boolean) {
  const tokens =
    text
      .toLowerCase()
      // A category like "order processing" doesn't specify which step
      // the writer performed, and "order" here doesn't mean "purchase".
      .replace(
        /\b(?:order (?:processing|entry|management|fulfill?ment)|purchase orders?|pemrosesan pesanan)\b/g,
        ' ',
      )
      .replace(
        /\b(?:need(?:s|ed)? (?:someone|people|applicants)|we (?:accept|value|prefer)|kami (?:mencari|menerima)|salah satu|nilai tambah|which involves|responsible for)\b/g,
        ' ',
      )
      .replace(
        /\b(?:follow|carry|check|sign|draw|set|put|lay|work|jadwalkan|menjadwalkan) (?:up|in|out|together|ulang)\b/g,
        (m) => m.replace(' ', '_'),
      )
      .match(/[\p{L}_]+/gu) ?? []
  const first = new Set<number>(),
    any = new Set<number>()
  for (const [i, token] of tokens.entries()) {
    if (request && filler.test(token)) continue
    if (any.size && token === 'orders') continue
    // An object after the lead verb is often a noun with a verb homonym.
    const group = englishRoots(token)
      .map((key) => families.get(key))
      .find(Boolean)
    if (!group) continue
    if (
      i > 0 &&
      /^(?:the|a|an|our|for|to|on|this|each|per|all|in|at|with|dari|dengan|saat|untuk|pada)$/.test(
        tokens[i - 1],
      ) &&
      !/^me\w{4,}/.test(token) &&
      any.size
    )
      continue
    if (!first.size) for (const k of group) first.add(k)
    for (const k of group) any.add(k)
  }
  const startsWithAction = englishRoots(tokens[0] ?? '').some((key) => families.has(key))
  return { first, any, startsWithAction }
}
