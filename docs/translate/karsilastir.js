/* ARC Translate önce/sonra karşılaştırması: fare, dokunmatik ve klavye. Görüntüler sabit kalır, yalnız görünür alan değişir. */
(() => {
  const sade = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelector('#at-nasil')?.addEventListener('click', (e) => { e.preventDefault(); document.querySelector('#t-nasil')?.click(); document.querySelector('#ayrinti')?.scrollIntoView({ behavior: sade ? 'auto' : 'smooth' }); });
  const s = document.querySelector('.ks-sahne'); if (!s) return;
  const tut = s.querySelector('.ks-tut'), once = s.querySelector('.once'), sonra = s.querySelector('.sonra');
  const sol = s.querySelector('.ks-et.sol'), sag = s.querySelector('.ks-et.sag'), yon = document.querySelector('.ks-sec');
  let hedef = 50, simdi = 50, kare = 0, tutuldu = false;
  const ciz = () => {
    simdi += (hedef - simdi) * (sade || tutuldu ? 1 : 0.22);
    if (Math.abs(hedef - simdi) < 0.05) simdi = hedef;
    s.style.setProperty('--k', simdi + '%');
    sol.style.opacity = simdi < 14 ? 0 : 1; sag.style.opacity = simdi > 86 ? 0 : 1;
    kare = simdi === hedef ? 0 : requestAnimationFrame(ciz);
  };
  const git = (v) => {
    hedef = Math.max(0, Math.min(100, v));
    tut.setAttribute('aria-valuenow', Math.round(hedef)); tut.setAttribute('aria-valuetext', `Orijinal yüzde ${Math.round(hedef)}, Türkçe yüzde ${Math.round(100 - hedef)}`);
    if (!kare) kare = requestAnimationFrame(ciz);
  };
  const yer = (e) => { const r = s.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; };
  s.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    // Önce tıklanan yere akıcı gider, sürüklerken birebir izler.
    tutuldu = false; git(yer(e)); s.setPointerCapture(e.pointerId); s.classList.add('tutuldu');
    if (e.pointerType !== 'touch') e.preventDefault(); tut.focus({ preventScroll: true });
  });
  s.addEventListener('pointermove', (e) => { if (!s.hasPointerCapture(e.pointerId)) return; tutuldu = true; git(yer(e)); });
  const birak = () => { tutuldu = false; s.classList.remove('tutuldu'); };
  s.addEventListener('pointerup', birak); s.addEventListener('pointercancel', birak);
  tut.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -2, ArrowDown: -2, ArrowRight: 2, ArrowUp: 2, PageDown: -10, PageUp: 10 }[e.key];
    if (d !== undefined) git(hedef + d * (e.shiftKey ? 5 : 1)); else if (e.key === 'Home') git(0); else if (e.key === 'End') git(100); else return;
    e.preventDefault();
  });
  const dugme = [...yon.querySelectorAll('button')];
  let sira = 0;
  const sec = (i) => {
    const b = dugme[i], no = ++sira;
    dugme.forEach((x) => { x.setAttribute('aria-selected', x === b); x.tabIndex = x === b ? 0 : -1; });
    const a = new Image(), c = new Image(); a.src = `/gorsel/translate/${b.dataset.s}.webp`; c.src = `/gorsel/translate/${b.dataset.s}-tr.webp`;
    s.classList.add('degis');
    Promise.all([a.decode(), c.decode(), new Promise((r) => setTimeout(r, sade ? 0 : 220))]).then(() => {
      if (no !== sira) return;
      once.src = a.src; sonra.src = c.src; once.alt = b.dataset.once; sonra.alt = b.dataset.sonra; s.classList.remove('degis'); git(50);
    }).catch(() => s.classList.remove('degis'));
  };
  dugme.forEach((b, i) => {
    b.addEventListener('click', () => sec(i));
    b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const j = (i + d + dugme.length) % dugme.length; dugme[j].focus(); sec(j); });
  });
  git(50);
})();
