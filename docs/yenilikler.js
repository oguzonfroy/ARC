/* Sürüm notları: surum_notlari.json (programdaki Yenilikler penceresiyle aynı kaynak). */
(() => {
  const kap = document.getElementById('yenilikler'), btn = document.getElementById('sur-btn'), dugme = [...document.querySelectorAll('[data-sur]')];
  let hepsi = [], tur = 'hepsi', n = 8;
  const tarih = (t) => new Date(t + 'T12:00:00').toLocaleDateString(window.ARC_DIL?.yerel || 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  const ciz = () => {
    const l = hepsi.filter((s) => tur === 'hepsi' || (tur === 'app' ? /v\d/.test(s.surum) : s.surum.includes(tur)));
    kap.replaceChildren();
    l.slice(0, n).forEach((s) => {
      const a = document.createElement('article'); a.className = 'surum';
      const b = document.createElement('div'); b.className = 'surum-bas';
      const h = document.createElement('h2'), z = document.createElement('time'), ul = document.createElement('ul');
      h.textContent = s.surum; z.dateTime = s.tarih; z.textContent = tarih(s.tarih); b.append(h, z);
      (s[window.ARC_DIL?.kod] || (window.ARC_DIL && s.en) || s.tr).forEach((m) => { const li = document.createElement('li'), t = document.createElement('b'), p = document.createElement('span'); t.textContent = m.baslik; p.textContent = m.aciklama; li.append(t, p); ul.append(li); });
      a.append(b, ul); kap.append(a);
    });
    btn.hidden = l.length <= n;
  };
  btn.addEventListener('click', () => { n += 12; ciz(); });
  dugme.forEach((d) => d.addEventListener('click', () => { tur = d.dataset.sur; n = 8; dugme.forEach((x) => x.setAttribute('aria-pressed', String(x === d))); ciz(); }));
  fetch('/surum_notlari.json', { cache: 'no-cache' }).then((r) => r.json()).then((v) => { hepsi = v.surumler; ciz(); })
    .catch(() => { kap.textContent = 'Sürüm notları şu an yüklenemedi.'; });
})();
