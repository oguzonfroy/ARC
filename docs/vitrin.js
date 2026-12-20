/* ARC ana sayfa vitrini (20 Aralık 2026): görününce belirme, süzgeç ışığı, sonuç sayısı, kart parıltısı, yorum şeridinin kendiliğinden kayması.
   Süzme ve aramanın kendisi site.js'te; bu dosya yalnız onun bıraktığı durumu (aria-pressed, hidden) izler. */
(() => {
  const d = document, $ = (s, k = d) => k.querySelector(s), $$ = (s, k = d) => [...k.querySelectorAll(s)];
  const izgara = $('#katalog-izgara'); if (!izgara) return;
  const sakin = matchMedia('(prefers-reduced-motion: reduce)').matches;
  d.documentElement.classList.add('vt-js');

  /* ---- görününce belirme ---- */
  const kartlar = $$('.vt-kart', izgara);
  const goster = (o) => o.classList.add('vt-gor');
  if (sakin || !('IntersectionObserver' in window)) { $$('[data-vt]').forEach(goster); kartlar.forEach((k) => k.classList.add('vt-gor', 'vt-bitti')); }
  else {
    const io = new IntersectionObserver((g) => {
      // aynı anda görünen kartlar soldan sağa sırayla gelsin
      g.filter((x) => x.isIntersecting).forEach((x, i) => { x.target.style.setProperty('--vt-gec', Math.min(i, 7) * 70 + 'ms'); goster(x.target); io.unobserve(x.target); });
    }, { rootMargin: '0px 0px -6% 0px', threshold: .08 });
    $$('[data-vt]').forEach((o) => io.observe(o));
    kartlar.forEach((k) => io.observe(k));
    izgara.addEventListener('animationend', (e) => { const k = e.target.closest('.vt-kart'); if (k && e.target === k) { k.classList.add('vt-bitti'); k.classList.remove('vt-yeni'); } });
  }

  /* ---- süzgeç ışığı ve sonuç sayısı ---- */
  const suz = $('.vt-suz'), isik = $('.vt-isik', suz), sayi = $('#vt-sayi');
  const isikTasi = () => {
    const b = $('button[aria-pressed="true"]', suz); if (!b || !isik) return;
    isik.style.width = b.offsetWidth + 'px'; isik.style.transform = `translateX(${b.offsetLeft}px)`;
  };
  isikTasi(); requestAnimationFrame(() => isik && isik.classList.add('vt-hazir'));
  addEventListener('resize', isikTasi); d.fonts && d.fonts.ready.then(isikTasi);
  let sayac = 0, hedef = -1;
  const sayiYaz = () => {
    const n = kartlar.filter((k) => !k.hidden).length, bas = +sayi.textContent || 0;
    cancelAnimationFrame(sayac); hedef = n;
    if (sakin || d.hidden || bas === n) { sayi.textContent = n; return; }
    const t0 = performance.now();
    const adim = (t) => { const p = Math.min(1, (t - t0) / 380); sayi.textContent = Math.round(bas + (n - bas) * (1 - (1 - p) ** 3)); if (p < 1) sayac = requestAnimationFrame(adim); };
    sayac = requestAnimationFrame(adim);
    // kare çizilmese de (arka plandaki sekme) son değer yazılsın
    setTimeout(() => { if (hedef === n) { cancelAnimationFrame(sayac); sayi.textContent = n; } }, 450);
  };
  sayi.textContent = kartlar.filter((k) => !k.hidden).length; // ?kategori= ile açılınca site.js bizden önce süzmüş olabilir
  let bekleyen = 0;
  new MutationObserver((m) => {
    if (m.some((x) => x.attributeName === 'aria-pressed')) {
      isikTasi();
      const b = $('button[aria-pressed="true"]', suz); b && b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: sakin ? 'auto' : 'smooth' });
    }
    const acilan = m.filter((x) => x.attributeName === 'hidden' && !x.target.hidden).map((x) => x.target);
    if (!sakin) acilan.forEach((k, i) => { k.style.setProperty('--vt-gec', Math.min(i, 10) * 45 + 'ms'); k.classList.remove('vt-yeni'); void k.offsetWidth; k.classList.add('vt-yeni'); });
    clearTimeout(bekleyen); bekleyen = setTimeout(sayiYaz, 0);
  }).observe(d.getElementById('urunler'), { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'hidden'] });

  const kutu = $('#kat-ara');
  $('#vt-sifirla')?.addEventListener('click', () => { kutu.value = ''; kutu.dispatchEvent(new Event('input')); $('button[data-kat="hepsi"]', suz).click(); kutu.focus(); });
  // "/" ile aramaya geç (yazı yazılan bir alanda değilken)
  addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(d.activeElement?.tagName) || d.activeElement?.isContentEditable || $('dialog[open]')) return;
    const r = izgara.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    e.preventDefault(); kutu.focus();
  });

  /* ---- kartta imleci izleyen parıltı ---- */
  if (matchMedia('(hover: hover)').matches) {
    let kare = 0, son;
    izgara.addEventListener('pointermove', (e) => {
      son = e; if (kare) return;
      kare = requestAnimationFrame(() => {
        kare = 0; const k = son.target.closest && son.target.closest('.vt-kart'); if (!k) return;
        const r = k.getBoundingClientRect();
        k.style.setProperty('--mx', son.clientX - r.left + 'px'); k.style.setProperty('--my', son.clientY - r.top + 'px');
      });
    });
  }

  /* ---- yorum şeridi: görünürken yavaşça kayar; üzerine gelince, dokununca, odakta ya da ok basılınca durur ---- */
  const serit = $('#yorum-seridi');
  if (serit && !sakin) {
    let x = 0, yon = 1, gorunur = false, durUntil = 0, onceki = 0, kendi = false;
    const dur = (ms) => { durUntil = performance.now() + ms; };
    new IntersectionObserver((g) => { gorunur = g[0].isIntersecting; }).observe(serit);
    serit.addEventListener('pointerenter', () => dur(1e9)); serit.addEventListener('pointerleave', () => dur(1500));
    serit.addEventListener('touchstart', () => dur(6000), { passive: true }); serit.addEventListener('focusin', () => dur(1e9)); serit.addEventListener('focusout', () => dur(1500));
    $$('[data-kaydir]').forEach((b) => b.addEventListener('click', () => dur(5000)));
    serit.addEventListener('scroll', () => { if (!kendi) x = serit.scrollLeft; kendi = false; }, { passive: true });
    const kos = (t) => {
      const dt = Math.min(64, t - (onceki || t)); onceki = t;
      const enCok = serit.scrollWidth - serit.clientWidth;
      if (gorunur && t > durUntil && enCok > 0 && !d.hidden) {
        x += yon * dt * .028;
        if (x >= enCok) { x = enCok; yon = -1; dur(2500); } else if (x <= 0) { x = 0; yon = 1; dur(2500); }
        kendi = true; serit.scrollLeft = x;
      }
      requestAnimationFrame(kos);
    };
    requestAnimationFrame(kos);
  }
})();
