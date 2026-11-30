/* ARC ürün vitrini: paralaks, bir kez giriş, X ile panelin saate küçülmesi ve tepsi simgesinden geri açılması.
   Etkileşim yalnız vitrin içinde kalır; klavye ve dokunmayla da çalışır. */
(() => {
  const sahne = document.getElementById('pv-sahne');
  if (!sahne) return;
  const panel = sahne.querySelector('.pv-panel');
  const x = sahne.querySelector('.pv-x');
  const saat = sahne.querySelector('.pv-saat');
  const ogeler = [...sahne.querySelectorAll('.pv-tepsi-oge')];
  const durum = document.getElementById('pv-durum');
  const azHareket = matchMedia('(prefers-reduced-motion: reduce)');
  const fareli = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 981px)');
  let acik = true;
  let calisiyor = null;
  let nabiz = null;
  sahne.classList.add('pv-hazir');

  // Giriş bir kez: sahne görünür olunca önce görev çubuğu, sonra panel
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((g) => {
      if (g.some((e) => e.isIntersecting)) { sahne.classList.add('pv-girdi'); io.disconnect(); }
    }, { threshold: 0.15 });
    io.observe(sahne);
  } else {
    sahne.classList.add('pv-girdi');
  }

  // Paralaks: katmanlar farklı hızlarda birkaç piksel kayar; imleç çıkınca yumuşakça geri döner
  let kare = 0;
  let r = null; // sahne kutusu: her harekette ölçüp düzeni zorlamamak için girişte bir kez
  sahne.addEventListener('pointerenter', () => { r = sahne.getBoundingClientRect(); });
  addEventListener('resize', () => { r = null; }, { passive: true });
  addEventListener('scroll', () => { r = null; }, { passive: true });
  sahne.addEventListener('pointermove', (e) => {
    if (!fareli.matches || azHareket.matches || e.pointerType !== 'mouse') return;
    r ??= sahne.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    cancelAnimationFrame(kare);
    kare = requestAnimationFrame(() => {
      sahne.classList.add('pv-izle');
      sahne.style.setProperty('--nx', nx.toFixed(3));
      sahne.style.setProperty('--ny', ny.toFixed(3));
    });
  });
  sahne.addEventListener('pointerleave', () => {
    cancelAnimationFrame(kare);
    sahne.classList.remove('pv-izle');
    sahne.style.setProperty('--nx', '0');
    sahne.style.setProperty('--ny', '0');
  });

  // Panel merkezinden hedef öğenin merkezine uzaklık (dönüş ve paralaks dahil, ekrandaki gerçek konum)
  const fark = (hedef) => {
    const a = panel.getBoundingClientRect();
    let b = hedef.getBoundingClientRect();
    // Dar ekranda saat gizliyse tepsiye hedefle
    if (!b.width) b = sahne.querySelector('.pv-tepsi').getBoundingClientRect();
    return [b.left + b.width / 2 - (a.left + a.width / 2), b.top + b.height / 2 - (a.top + a.height / 2)];
  };
  const kucuk = (dx, dy) => `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(.04)`;

  const durumYaz = () => {
    [x, ...ogeler].forEach((d) => d.setAttribute('aria-expanded', String(acik)));
    ogeler.forEach((o) => o.setAttribute('aria-label', o.dataset.ad + (acik ? '' : '. Paneli aç')));
  };
  ogeler.forEach((o) => { o.dataset.ad = o.getAttribute('aria-label').replace(/\. Paneli aç$/, ''); });
  durumYaz();

  function kapat() {
    if (!acik || calisiyor) return;
    nabiz?.cancel();
    acik = false;
    const [dx, dy] = fark(saat);
    const kareler = azHareket.matches
      ? [{ opacity: 1 }, { opacity: 0 }]
      : [{ transform: 'none', opacity: 1, offset: 0 }, { opacity: 1, offset: 0.55 }, { transform: kucuk(dx, dy), opacity: 0 }];
    calisiyor = panel.animate(kareler, { duration: azHareket.matches ? 180 : 520, easing: 'cubic-bezier(.55, 0, .7, .2)', fill: 'forwards' });
    calisiyor.onfinish = () => {
      sahne.classList.add('pv-kapali');
      calisiyor.cancel();
      calisiyor = null;
      panel.inert = true;
      durumYaz();
      durum.textContent = 'Panel kapandı. Pil değerleri saatin yanında; paneli açmak için bir tepsi simgesine bas.';
      ogeler[0].focus({ preventScroll: true });
    };
  }

  function ac(kaynak) {
    if (acik || calisiyor) return;
    acik = true;
    sahne.classList.remove('pv-kapali');
    panel.inert = false;
    const [dx, dy] = fark(kaynak);
    const kareler = azHareket.matches
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ transform: kucuk(dx, dy), opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'none', opacity: 1 }];
    calisiyor = panel.animate(kareler, { duration: azHareket.matches ? 180 : 560, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    calisiyor.onfinish = () => {
      calisiyor = null;
      durumYaz();
      durum.textContent = 'Panel açıldı.';
      x.focus({ preventScroll: true });
    };
  }

  x.addEventListener('click', kapat);
  ogeler.forEach((o) => o.addEventListener('click', () => {
    if (acik) {
      // Panel zaten açık: hangi satırı temsil ettiğini göstermek için kısa bir dokunuş
      if (!azHareket.matches && !calisiyor) nabiz = panel.animate([{ scale: 1 }, { scale: 1.015 }, { scale: 1 }], { duration: 260, easing: 'ease-out' });
      return;
    }
    ac(o);
  }));
  sahne.addEventListener('keydown', (e) => { if (e.key === 'Escape' && acik) kapat(); });
})();
