// Dodavanje, pomicanje i brisanje stavki te smanjivanje slika prije slanja (hosting često prima samo male datoteke).
const obrazac = document.getElementById('obrazac');
if (obrazac) {
  const popis = document.getElementById('popis'), stanje = document.getElementById('stanje'), spremi = obrazac.querySelector('[name=radnja]');
  let promjena = 'promjena' in obrazac.dataset, saljem = false, obrada = 0, broj = 0;
  const oznaci = () => { promjena = true; stanje.textContent = 'Promjene još nisu spremljene.'; };
  if (promjena) oznaci();
  obrazac.addEventListener('input', oznaci);
  addEventListener('beforeunload', (e) => { if (promjena && !saljem) e.preventDefault(); });
  addEventListener('pageshow', () => { saljem = false; });
  obrazac.addEventListener('submit', (e) => { if (obrada) { e.preventDefault(); return; } saljem = true; stanje.textContent = 'Spremam…'; });
  document.getElementById('dodaj')?.addEventListener('click', () => {
    const t = document.createElement('div'); t.innerHTML = document.getElementById('novi').innerHTML.replaceAll('NOVI', `n${Date.now()}${broj++}`);
    const li = t.firstElementChild; popis.classList.contains('tablica') ? popis.append(li) : popis.prepend(li); li.scrollIntoView({ block: 'center' }); li.querySelector('input:not([type=hidden]),textarea')?.focus({ preventScroll: true }); oznaci();
  });
  popis.addEventListener('click', (e) => {
    const g = e.target.closest('button'), li = g?.closest('.stavka'); if (!li) return;
    if ('gore' in g.dataset && li.previousElementSibling) { li.previousElementSibling.before(li); g.focus(); oznaci(); }
    if ('dolje' in g.dataset && li.nextElementSibling) { li.nextElementSibling.after(li); g.focus(); oznaci(); }
    if ('obrisi' in g.dataset) {
      if (!('sigurno' in g.dataset)) { g.dataset.sigurno = ''; g.textContent = 'Stvarno obriši?'; setTimeout(() => { delete g.dataset.sigurno; g.textContent = 'Obriši'; }, 4000); return; }
      li.remove(); oznaci(); document.getElementById('dodaj')?.focus();
    }
  });
  popis.addEventListener('change', async (e) => {
    const f = e.target; if (f.type !== 'file' || !f.files[0]) return;
    const p = f.closest('.slika'), s = p.querySelector('.stanje'), img = p.querySelector('img');
    obrada++; spremi.disabled = true; s.textContent = 'Pripremam sliku…';
    try {
      const b = await createImageBitmap(f.files[0], { imageOrientation: 'from-image' }), k = Math.min(1, 1800 / Math.max(b.width, b.height)), c = document.createElement('canvas');
      c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
      const m = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86)), d = new DataTransfer(); d.items.add(new File([m], 'slika.jpg', { type: 'image/jpeg' })); f.files = d.files;
      img.src = URL.createObjectURL(m); img.hidden = false; s.textContent = 'Slika je spremna.'; const q = p.querySelector('[type=checkbox]'); if (q) q.checked = false;
    } catch { f.value = ''; s.textContent = 'Ovu sliku nije moguće otvoriti. Spremi je kao JPG pa pokušaj ponovno.'; }
    obrada--; spremi.disabled = obrada > 0;
  });
}
