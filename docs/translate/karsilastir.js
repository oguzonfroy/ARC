/* ARC Translate önce/sonra karşılaştırması: fare, dokunmatik ve klavye. Görüntüler sabit kalır, yalnız görünür alan değişir.
   Video sekmesi: tek <video> iki görünümün kaynağıdır (aynı kare, aynı ölçek, tek ses); sağdaki Türkçe altyazı katmanı videonun
   gösterilen karesine göre (requestVideoFrameCallback) açılır/kapanır, çizgi yalnız katmanın görünen alanını değiştirir. */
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

  /* ---- video + Türkçe altyazı ---- */
  const kap = s.parentElement, ses = kap.querySelector('.ks-ses');
  const vid = s.querySelector('.ks-video'), alt = s.querySelector('.ks-alt'), veriEl = document.getElementById('ks-altyazi');
  let elleDurdu = false; // kullanıcı duraklattıysa sekme değişince ya da ses açılınca kendiliğinden sürmez
  const oynatDugme = kap.querySelector('.ks-oynat');
  const durum = () => oynatDugme?.setAttribute('aria-pressed', !!vid?.paused);
  const oynat = () => {
    if (!vid || elleDurdu) return;
    // Sessiz otomatik oynatma engellenirse (ör. iOS düşük güç modu) sahneye ilk dokunuşta başlar.
    vid.play()?.catch((h) => { durum(); if (h.name === 'NotAllowedError') s.addEventListener('pointerdown', () => { if (s.classList.contains('video')) oynat(); }, { once: true }); });
  };
  if (vid && alt && veriEl) {
    const veri = JSON.parse(veriEl.textContent);
    let imza = '';
    // k: gösterilen karenin numarası (zamanlar kare kare ölçüldü)
    const goster = (k) => {
      const gor = veri.satir.filter((x) => k >= x.a && k < x.b); // başlangıç sırasında: oyundaki gibi yeni satır alta
      const yeni = gor.map((x) => x.a).join(',');
      if (yeni === imza) return; imza = yeni;
      alt.replaceChildren(...gor.map((x) => {
        const p = document.createElement('p'), b = document.createElement('b');
        b.textContent = x.ad + ':'; b.style.color = x.renk;
        // Zemin en az orijinal satır (+ ARC'ın örtme payı) kadar geniş: İngilizce kenardan taşmaz.
        p.style.minWidth = ((x.en + 16) / veri.w * 100) + '%';
        p.append(b, ' ' + x.tr);
        return p;
      }));
      // Yığın, görünen orijinal satırların ortasına oturur (1 satır: üst yuva, 2 satır: iki yuvanın ortası).
      if (gor.length) alt.style.top = (veri.y.slice(0, gor.length).reduce((a, b) => a + b) / gor.length / veri.h * 100) + '%';
    };
    if ('requestVideoFrameCallback' in vid) {
      // mediaTime her zaman kare başıdır: round; currentTime kare arası olabilir: floor
      const kareGeldi = (_, m) => { goster(Math.round(m.mediaTime * veri.fps)); vid.requestVideoFrameCallback(kareGeldi); };
      vid.requestVideoFrameCallback(kareGeldi);
    } else {
      const dongu = () => { if (!vid.paused) goster(Math.floor(vid.currentTime * veri.fps)); requestAnimationFrame(dongu); };
      requestAnimationFrame(dongu);
    }
    vid.addEventListener('seeked', () => goster(Math.floor(vid.currentTime * veri.fps)));

    // Duraklat / sürdür (otomatik oynayan döngüyü durdurabilmek için).
    vid.addEventListener('play', durum); vid.addEventListener('pause', durum); durum();
    oynatDugme?.addEventListener('click', () => { if (vid.paused) { elleDurdu = false; oynat(); } else { elleDurdu = true; vid.pause(); } });

    // Ses: aç/kapat ve ayrı seviye, tek kaynak (video). video.volume kullanılır; yalnız salt okunur olduğu yerde (iOS) seviye
    // Web Audio kazancıyla verilir, oturum "playback" yapılır ki sessiz anahtarı susturmasın.
    const sesDugme = kap.querySelector('.ks-ses-ac'), duzey = kap.querySelector('.ks-ses-duzey');
    const saltOkunur = (() => { const v0 = vid.volume; vid.volume = 0.5; const ro = vid.volume !== 0.5; vid.volume = v0; return ro; })();
    let kazanc = null, denendi = false;
    const webAudio = () => {
      if (denendi || !saltOkunur || !window.AudioContext || !navigator.audioSession) return;
      denendi = true;
      let ctx;
      try {
        navigator.audioSession.type = 'playback';
        ctx = new AudioContext(); const g = ctx.createGain();
        ctx.createMediaElementSource(vid).connect(g).connect(ctx.destination); kazanc = g;
        // Arka plandan dönünce bağlam askıya alınabilir: ses açıksa sonraki dokunuşta sürdür.
        ctx.addEventListener('statechange', () => { if (ctx.state !== 'running' && !vid.muted) document.addEventListener('pointerdown', () => ctx.resume(), { once: true }); });
      } catch { ctx?.close(); kazanc = null; }
    };
    const seviye = () => { const v = +duzey.value; if (kazanc) kazanc.gain.value = vid.muted ? 0 : v; else vid.volume = v; };
    const sesAyarla = (ac) => {
      if (ac) { webAudio(); kazanc?.context.resume(); if (+duzey.value === 0) duzey.value = 0.7; } // sıfırdayken açılırsa duyulsun
      vid.muted = !ac;
      seviye();
      sesDugme.setAttribute('aria-pressed', ac);
      if (ac && s.classList.contains('video')) oynat();
    };
    sesDugme?.addEventListener('click', () => sesAyarla(vid.muted));
    duzey?.addEventListener('input', () => { if (+duzey.value === 0) sesAyarla(false); else if (vid.muted) sesAyarla(true); else seviye(); });
    if (s.classList.contains('video')) oynat();
  }

  const dugme = [...yon.querySelectorAll('button')];
  let sira = 0, secili = 0;
  const isaretle = (b) => dugme.forEach((x) => { x.setAttribute('aria-selected', x === b); x.tabIndex = x === b ? 0 : -1; });
  const sec = (i) => {
    const b = dugme[i], no = ++sira;
    isaretle(b);
    if ('video' in b.dataset) { s.classList.remove('degis'); s.classList.add('video'); if (ses) ses.hidden = false; secili = i; oynat(); git(50); return; }
    const a = new Image(), c = new Image(); a.src = `/gorsel/translate/${b.dataset.s}.webp`; c.src = `/gorsel/translate/${b.dataset.s}-tr.webp`;
    s.classList.add('degis');
    Promise.all([a.decode(), c.decode(), new Promise((r) => setTimeout(r, sade ? 0 : 220))]).then(() => {
      if (no !== sira) return;
      vid?.pause(); s.classList.remove('video'); if (ses) ses.hidden = true; secili = i;
      once.src = a.src; sonra.src = c.src; once.alt = b.dataset.once; sonra.alt = b.dataset.sonra; s.classList.remove('degis'); git(50);
    }).catch(() => { if (no !== sira) return; s.classList.remove('degis'); isaretle(dugme[secili]); if (yon.contains(document.activeElement)) dugme[secili].focus(); }); // yüklenemezse seçim eski sekmeye döner
  };
  dugme.forEach((b, i) => {
    b.addEventListener('click', () => sec(i));
    b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const j = (i + d + dugme.length) % dugme.length; dugme[j].focus(); sec(j); });
  });
  git(50);
})();
