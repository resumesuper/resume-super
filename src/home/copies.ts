import './copies.css'

// A visitor compares two fictional applications. No saved resume is opened here.
export function copies(root: HTMLElement, language: 'en' | 'id') {
  const t = (en: string, id: string) => (language === 'id' ? id : en)
  const experience = [
    [t('Tutor', 'Tutor'), 'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1z M12 6v14'],
    [t('Cashier', 'Kasir'), 'M4 8h16l1 13H3z M8 10V7a4 4 0 0 1 8 0v3'],
    ['Barista', 'M3 10h14v4a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6z M17 10h1a3 3 0 0 1 0 6h-1 M7 3v3 M12 3v3'],
  ]
  const jobs = [t('Café job', 'Di kafe'), t('Retail job', 'Di toko')]
  const labels = [t('For the café', 'CV untuk kafe'), t('For the store', 'CV untuk toko')]
  function entries(order: number[]) {
    return order
      .map((index) => {
        const [name, path] = experience[index]
        return `<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${name}</li>`
      })
      .join('')
  }
  const heading = t('Experience', 'Pengalaman')
  root.innerHTML = `<div class="copy-guide">
    <h2 id="copies-title">${t('Apply for another job without starting over', 'Lamar pekerjaan lain tanpa mulai dari awal')}</h2>
    <p>${t('Make a copy and move your most relevant experience to the top. Your original stays the same.', 'Buat salinan dan pindahkan pengalaman yang paling relevan ke urutan teratas. CV asli Anda tetap sama.')}</p>
    <p id="copy-prompt">${t('Compare Alex’s applications', 'Bandingkan CV yang Alex kirim')}</p>
    <div class="copy-views ui-tabs" role="group" aria-labelledby="copy-prompt">
      ${jobs.map((job) => `<button type="button" aria-controls="job-copy">${job}</button>`).join('')}
    </div>
    <a class="ui-button profile-link" href="/dashboard/?profile=1">${t('Open my profile', 'Buka profil saya')}<svg aria-hidden="true"><use href="#arrow"/></svg></a>
  </div>
  <div class="exhibit">
    <div class="copy-doc">
      <h3>${t('Original', 'CV asli')}</h3>
      <b>${heading}</b><ol>${entries([0, 1, 2])}</ol>
    </div>
    <div class="copy-doc" id="job-copy" aria-live="polite" aria-atomic="true">
      <h3></h3><b>${heading}</b><ol></ol>
    </div>
  </div>`
  const controls = root.querySelectorAll('button')
  const copy = root.querySelector<HTMLElement>('#job-copy')!
  function show(index: number) {
    root.dataset.job = String(index)
    controls.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)))
    copy.querySelector('h3')!.textContent = labels[index]
    copy.querySelector('ol')!.innerHTML = entries(index ? [1, 0, 2] : [2, 0, 1])
  }
  controls.forEach((button, index) => (button.onclick = () => show(index)))
  show(Number(root.dataset.job ?? 0))
}
