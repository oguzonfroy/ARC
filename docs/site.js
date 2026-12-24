/* ARC sitesi ortak betiği: üst menü, arama, katalog süzgeci, sekmeler, görsel büyütme, hesap düğmesi, çerez onayı, sayaçlar. */
(() => {
  'use strict';
  const $ = (s, k = document) => k.querySelector(s), $$ = (s, k = document) => [...k.querySelectorAll(s)];
  const oku = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const yaz = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
  const SB = 'https://vzibpccxwknhakzgmxfy.supabase.co', ANAHTAR = 'sb_publishable_jGZPav4_4lXkdlf7ZRFnoA_19FXcP_p';
  const DIL = window.ARC_DIL, yerel = DIL?.yerel || 'tr-TR', c = (m) => DIL ? DIL.c(m) : m; // sitenin dili: dil/dil.js
  const sade = (t) => t.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const dialogAc = (d) => { if (!d.open) d.showModal ? d.showModal() : d.setAttribute('open', ''); };
  const dialogKapat = (d) => { if (d.open) d.close ? d.close() : d.removeAttribute('open'); };
  $$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-dkapat]')) dialogKapat(d); }));

  /* ---- ürün menüsü ---- */
  const megaAyar = () => {}; // eski ürün menüsü kaldırıldı; ürünler erişim türüne göre menüde ve katalogda
  const menu = $('#menu');
  $('#menu-btn').addEventListener('click', () => dialogAc(menu));

  /* ---- Key'im var: key indirme sayfasında doğrulanır (aynı sunucu kontrolü, aynı hata metinleri) ---- */
  const keyDlg = $('#key-dlg');
  if (keyDlg) {
    $$('[data-key-ac]').forEach((b) => b.addEventListener('click', () => { if (menu) dialogKapat(menu); dialogAc(keyDlg); $('#key-giris').focus(); }));
    $('#key-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const key = $('#key-giris').value.trim(), msg = $('#key-msg');
      if (key.replace(/[^0-9a-z]/gi, '').length < 20) { msg.textContent = 'Key ARC-XXXXX-XXXXX-XXXXX-XXXXX biçiminde olmalı.'; msg.className = 'key-msg err'; return; }
      try { sessionStorage.setItem('arc_key', key); sessionStorage.setItem('arc_key_oto', '1'); } catch {}
      msg.textContent = 'İndirme sayfasına geçiliyor…'; msg.className = 'key-msg';
      if (location.pathname === '/indir/') location.reload(); else location.href = '/indir/#indir';
    });
  }
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) dialogKapat(menu); });

  /* ---- arama ---- */
  const ara = $('#ara'), giris = $('#ara-giris'), liste = $('#ara-liste');
  let secili = 0, sonuclar = [];
  const dizin = () => window.ARC_DIZIN || [];
  const araCiz = () => {
    const q = sade(giris.value.trim()).split(/\s+/).filter(Boolean);
    sonuclar = dizin().filter((d) => { d.s ??= sade([c(d.t), c(d.a), c('ara:' + d.u), d.t, d.a, d.k].join(' ')); return q.every((p) => d.s.includes(p)); });
    if (q.length) sonuclar.sort((x, y) => (sade(c(y.t)).startsWith(q[0]) - sade(c(x.t)).startsWith(q[0])));
    sonuclar = sonuclar.slice(0, q.length ? 12 : 18);
    secili = 0;
    liste.replaceChildren();
    if (!sonuclar.length) { const p = document.createElement('p'); p.className = 'ara-bos'; p.textContent = 'Sonuç yok. Başka bir kelime dene ya da Destek sayfasına bak.'; liste.append(p); return; }
    sonuclar.forEach((d, i) => {
      const a = document.createElement('a'); a.className = 'mini' + (i === 0 ? ' secili' : ''); a.href = d.u; a.id = 'ara-' + i; a.setAttribute('role', 'option'); a.setAttribute('aria-selected', String(i === 0));
      let sol;
      if (d.g) { sol = document.createElement('img'); sol.src = d.g; sol.alt = ''; sol.width = sol.height = 44; }
      else { sol = document.createElement('span'); sol.className = 'sim'; sol.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'; }
      const y = document.createElement('span'), b = document.createElement('b'), s = document.createElement('small');
      b.textContent = d.t; s.textContent = d.a; y.append(b, s); a.append(sol, y); liste.append(a);
    });
  };
  const sec = (n) => {
    const l = $$('.mini', liste); if (!l.length) return;
    secili = (n + l.length) % l.length;
    l.forEach((a, i) => { a.classList.toggle('secili', i === secili); a.setAttribute('aria-selected', String(i === secili)); });
    l[secili].scrollIntoView({ block: 'nearest' }); giris.setAttribute('aria-activedescendant', l[secili].id);
  };
  const araAc = () => { dialogKapat(menu); megaAyar(false); giris.value = ''; araCiz(); dialogAc(ara); giris.focus(); };
  $$('[data-ara]').forEach((b) => b.addEventListener('click', araAc));
  giris.addEventListener('input', araCiz);
  giris.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sec(secili + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); sec(secili - 1); }
    else if (e.key === 'Enter' && sonuclar[secili]) { e.preventDefault(); location.href = sonuclar[secili].u; dialogKapat(ara); }
  });
  liste.addEventListener('click', () => dialogKapat(ara));
  document.addEventListener('keydown', (e) => {
    const yazida = /^(input|textarea|select)$/i.test(e.target.tagName) || e.target.isContentEditable;
    if ((e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !yazida)) { e.preventDefault(); araAc(); }
  });

  /* ---- katalog ---- */
  const izgara = $('#katalog-izgara');
  if (izgara) {
    const kartlar = $$('.kart', izgara), bos = $('#kat-bos'), kutu = $('#kat-ara'), dugmeler = $$('.suz button');
    let kat = 'hepsi';
    const suz = () => {
      const q = sade(kutu.value.trim()); let n = 0;
      kartlar.forEach((k) => {
        const t = (kat === 'hepsi' || k.dataset.kat.split(' ').includes(kat)) && (!q || sade(['.kart-ust', '.kart-k', '.rozetler'].map((c) => $(c, k)?.textContent || '').join(' ')).includes(q));
        k.hidden = !t; n += t;
      });
      bos.hidden = n > 0;
    };
    const katSec = (v) => { kat = v; dugmeler.forEach((d) => d.setAttribute('aria-pressed', String(d.dataset.kat === v))); suz(); };
    dugmeler.forEach((b) => b.addEventListener('click', () => katSec(b.dataset.kat)));
    kutu.addEventListener('input', suz);
    // eski bağlantılar: ?kategori=arac (Her oyun ve masaüstü) artık "Masaüstü"
    let ilk = new URLSearchParams(location.search).get('kategori'); if (ilk === 'arac') ilk = 'masaustu';
    if (ilk && dugmeler.some((d) => d.dataset.kat === ilk)) katSec(ilk);

    const sahne = $('#sahne');
    if (sahne && matchMedia('(hover: hover) and (min-width: 921px)').matches) {
      let img = $('img', sahne), bekle = 0;
      const goster = (k) => {
        if (sahne.getAttribute('href') === k.getAttribute('href')) return;
        const y = new Image(); y.alt = ''; y.className = 'git'; y.src = k.dataset.sahne;
        y.onload = () => {
          if (sahne.dataset.beklenen !== k.dataset.sahne) return;
          img.after(y); void y.offsetWidth; y.classList.remove('git');
          const eski = img; img = y; setTimeout(() => eski.remove(), 380);
          sahne.href = k.getAttribute('href'); $('b', sahne).textContent = $('b', k).textContent; $('small', sahne).textContent = k.dataset.kisa;
        };
        sahne.dataset.beklenen = k.dataset.sahne;
      };
      kartlar.forEach((k) => { for (const o of ['pointerenter', 'focus']) k.addEventListener(o, () => { clearTimeout(bekle); bekle = setTimeout(() => goster(k), 110); }); });
    }
  }

  /* ---- sekmeler ---- */
  $$('.sekmeler').forEach((s) => {
    const d = $$('[role=tab]', s), p = $$('[role=tabpanel]', s);
    const ac = (i, odak) => { d.forEach((b, j) => { b.setAttribute('aria-selected', String(i === j)); b.tabIndex = i === j ? 0 : -1; p[j].hidden = i !== j; }); if (odak) d[i].focus(); };
    d.forEach((b, i) => {
      b.addEventListener('click', () => ac(i));
      b.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') ac((i + 1) % d.length, true); if (e.key === 'ArrowLeft') ac((i - 1 + d.length) % d.length, true); });
    });
    const h = d.findIndex((b) => '#' + b.dataset.ad === location.hash);
    if (d.length) ac(h > 0 ? h : 0);
  });

  /* ---- yorum şeridi okları ---- */
  $$('[data-kaydir]').forEach((b) => b.addEventListener('click', () => { const s = $('#yorum-seridi'); s.scrollBy({ left: +b.dataset.kaydir * (s.firstElementChild.offsetWidth + 14) * 2, behavior: 'smooth' }); }));

  /* ---- görsel büyütme ---- */
  const isik = $('#isik');
  if (isik) {
    let grup = [], no = 0;
    const goster = (i) => { no = (i + grup.length) % grup.length; const r = $('img', grup[no]); $('img', isik).src = r.currentSrc || r.src; $('img', isik).alt = r.alt; $('#isik-yazi').textContent = r.alt; isik.classList.toggle('yorum', !!grup[no].closest('.yorumlar')); };
    $$('.galeri').forEach((g) => { const b = $$('button', g); b.forEach((x, i) => x.addEventListener('click', () => { grup = b; goster(i); dialogAc(isik); })); });
    $('#isik-once').addEventListener('click', () => goster(no - 1)); $('#isik-sonra').addEventListener('click', () => goster(no + 1));
    isik.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') goster(no - 1); if (e.key === 'ArrowRight') goster(no + 1); });
  }

  /* ---- hesap (oturum bu sitenin localStorage'ında; yalnız okunur) ---- */
  (() => {
    const btn = $('#hesap-btn'), mob = $('#hesap-mob');
    const donus = '?donus=' + encodeURIComponent(location.pathname + location.search);
    let oturum = null, ozet = {};
    try { oturum = JSON.parse(oku('sb-vzibpccxwknhakzgmxfy-auth-token') || 'null'); ozet = JSON.parse(oku('arc_hesap_ozet') || '{}') || {}; } catch {}
    const kayitDonus = (h) => h + (h.includes('donus=') ? '' : '&donus=' + encodeURIComponent(location.pathname + location.search));
    if (!oturum || !oturum.user) {
      btn.href = mob.href = '/hesap/giris.html' + donus;
      $$('#kayit-btn, #kayit-mob').forEach((a) => { a.href = kayitDonus(a.getAttribute('href')); });
      // girişsizken yalnız hesap gerektiren düğmeler kayda gider
      $$('[data-girissiz]').forEach((a) => { a.href = a.dataset.girissiz; if (a.dataset.girissizYazi) a.lastChild.textContent = a.dataset.girissizYazi; });
      return;
    }
    // girişliyken "Hesap oluştur" düğmeleri anlamsız: yerine hesaptaki karşılığı
    $$('#kayit-btn, #kayit-mob, [data-girisli-gizle]').forEach((a) => { a.hidden = true; });
    $$('[data-girisli]').forEach((a) => { a.href = a.dataset.girisli; if (a.dataset.girisliYazi) a.lastChild.textContent = a.dataset.girisliYazi; });
    const m = oturum.user.user_metadata || {}, ad = ozet.ad || m.ad || m.full_name || m.name || '';
    const foto = ozet.avatar !== undefined ? ozet.avatar : (m.avatar_url || m.picture || '');
    btn.href = mob.href = '/hesap/'; mob.firstChild.textContent = 'Hesabım'; btn.textContent = '';
    const av = document.createElement('span'); av.className = 'av';
    if (/^https:\/\//.test(foto)) { const f = document.createElement('img'); f.className = 'f'; f.alt = ''; f.referrerPolicy = 'no-referrer'; f.src = foto; av.append(f); }
    else { const h = document.createElement('span'); h.textContent = (ad || '?').charAt(0).toLocaleUpperCase('tr-TR'); av.append(h); }
    const r = document.createElement('img'); r.className = 'r'; r.src = '/sybv-rozet.webp'; r.alt = 'SYBV'; av.append(r);
    btn.append(av, document.createTextNode('Hesabım'));
    // erişim durumu: Free Access keyinin gerçek durumu (sunucudan; 60 sn önbellek). Hata olursa yalnız "Ücretsiz üye".
    const cip = document.createElement('small'); cip.className = 'erisim-cip'; cip.textContent = 'Ücretsiz üye'; btn.append(cip);
    const cipYaz = (d) => {
      const k = d && d.key, dk = (z) => Math.max(0, Math.round((Date.parse(z) - Date.parse(d.now)) / 60000));
      if (k && k.durum === 'aktif' && k.bitis) { const m = dk(k.bitis); cip.textContent = `Free Access · ${m >= 60 ? Math.floor(m / 60) + ' sa ' : ''}${m % 60} dk`; cip.classList.add('fa'); }
      else if (k && k.durum === 'bekliyor') { cip.textContent = 'Free Access hazır'; cip.classList.add('fa'); }
    };
    let on = null; try { on = JSON.parse(sessionStorage.getItem('arc_fa_ozet') || 'null'); } catch {}
    if (on && Date.now() - on.t < 60000) cipYaz(on.d);
    else if (oturum.access_token && !(oturum.expires_at && oturum.expires_at * 1000 < Date.now())) fetch(`${SB}/rest/v1/rpc/ucretsiz_durum`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: ANAHTAR, Authorization: 'Bearer ' + oturum.access_token }, body: '{}' })
      .then((r) => (r.ok ? r.json() : null)).then((d) => { if (d && d.now) { cipYaz(d); try { sessionStorage.setItem('arc_fa_ozet', JSON.stringify({ t: Date.now(), d })); } catch {} } }).catch(() => {});
  })();

  // Discord botu / lisans bağlantıları /indir/?dc=… ile gelir: Premium bölümüne in
  if (location.pathname === '/indir/' && /[?&](dc|key)=/.test(location.search)) $('#premium')?.scrollIntoView();

  /* ---- kopyala ---- */
  $$('[data-kopya]').forEach((b) => b.addEventListener('click', () => {
    const eski = b.textContent;
    navigator.clipboard?.writeText(b.dataset.kopya).then(() => { b.textContent = 'Kopyalandı'; setTimeout(() => { b.textContent = eski; }, 1600); }, () => {});
  }));
  $$('[data-arcai]').forEach((b) => b.addEventListener('click', () => $('.arcai-balon')?.click()));

  /* ---- sürümler ve sayılar ---- */
  const json = (u, o) => fetch(u, o).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  // işlevler (functions/v1) apikey başlığını CORS'ta kabul etmez; yalnız REST çağrısına eklenir
  const post = (u, g) => json(u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(u.includes('/rest/') && { apikey: ANAHTAR }) }, body: JSON.stringify(g) });
  // indirme adresi yalnız kendi GitHub sürümümüzse kullanılır; yazılar textContent ile basılır
  for (const [urun, on, dosya] of [['studio', 'studio-v', 'ARC-Studio-Setup-'], ['soundpad', 'soundpad-v', 'UniversalSoundpad-Setup-']]) {
    const a = $$(`[data-urun="${urun}"]`); if (!a.length) continue;
    json(`/${urun}/latest.json`, { cache: 'no-cache' }).then((j) => {
      if (!j || !/^\d+\.\d+\.\d+$/.test(j.version || '')) return;
      const url = `https://github.com/oguzonfroy/ARC/releases/download/${on}${j.version}/${dosya}${j.version}.exe`;
      if (j.url !== url || !/^[0-9a-f]{64}$/.test(j.sha256 || '')) return;
      a.forEach((x) => { x.dataset.adres = url; });
      $$(`[data-boyut="${urun}"]`).forEach((x) => { x.textContent = `Sürüm ${j.version}` + (j.size > 0 ? ` · ${(j.size / 1048576).toFixed(j.size < 5e7 ? 1 : 0).replace('.', ',')} MB` : ''); });
      $$(`[data-sha="${urun}"]`).forEach((x) => { x.textContent = j.sha256; x.closest('[hidden]')?.removeAttribute('hidden'); });
    });
  }
  if ($('[data-surum="autodrive"]')) post(`${SB}/rest/v1/rpc/latest_component`, { p_component: 'autodrive' }).then((d) => {
    if (d && /^v?[\d.]+$/.test(d.version || '')) $$('[data-surum="autodrive"]').forEach((x) => { x.textContent = 'Sürüm ' + d.version.replace(/^v/, ''); });
  });
  if ($('[data-sayac]')) (async () => {
    const cfg = await json('/sayac.json', { cache: 'no-cache' }); if (!cfg) return;
    let t = null; try { t = JSON.parse(sessionStorage.getItem('arc-gh-indirme') || 'null'); } catch {}
    if (!t) {
      const rs = await json('https://api.github.com/repos/oguzonfroy/ARC/releases?per_page=100') || [];
      t = rs.map((r) => [r.tag_name, r.assets.reduce((n, a) => n + (a.download_count || 0), 0)]);
      try { sessionStorage.setItem('arc-gh-indirme', JSON.stringify(t)); } catch {}
    }
    $$('[data-sayac]').forEach((el) => {
      const u = cfg[el.dataset.sayac]; if (!u) return;
      const n = (u.elden || 0) + t.reduce((s, x) => s + (String(x[0]).startsWith(u.etiket) ? x[1] : 0), 0);
      if (n >= (cfg.esik || 0)) { el.textContent = n.toLocaleString(yerel) + ' indirme'; el.hidden = false; }
    });
  })();
  const fn = `${SB}/functions/v1/`;
  if ($('[data-fiyat]')) post(fn + 'shopier-webhook', { action: 'pay_info' }).then((d) => {
    if (d && d.price) $$('[data-fiyat]').forEach((x) => { x.textContent = Number(d.price).toLocaleString(yerel, { maximumFractionDigits: 2 }); });
  });
  if ($('#canli')) post(fn + 'download', { action: 'stats' }).then((st) => { if (st && st.active > 0) { $('#canli-n').textContent = st.active; $('#canli').hidden = false; } });
  // sürüm notlarının ilk kaydı: ana sayfa kutusu ve menüdeki "yeni" noktası
  json('/surum_notlari.json', { cache: 'no-cache' }).then((v) => {
    const son = v && v.surumler && v.surumler[0]; if (!son) return;
    if (location.pathname.startsWith('/yenilikler')) yaz('arc_yenilik', son.surum);
    else if (oku('arc_yenilik') !== son.surum) $$('[data-yeni]').forEach((x) => { x.hidden = false; });
    const k = $('#son-surum'); if (!k) return;
    const ilk = (son[DIL?.kod] || (DIL && son.en) || son.tr)[0]; // Rusça not yok, İngilizcesi görünür
    $('h3', k).textContent = son.surum + ' yayında'; $('p', k).textContent = ilk ? ilk.baslik + '. ' + ilk.aciklama.split(/(?<=\.)\s/)[0] : '';
  });

  /* ---- ücretsiz uygulamalar yalnız üyelere: giriş yoksa girişe, varsa sunucuya üye adına yaz, sonra indir ---- */
  (() => {
    const dugmeler = $$('a[data-uye-indir]'); if (!dugmeler.length) return;
    // latest.json gelmeden basılırsa son bilinen sürüm iner
    const SABIT = { arc: '/arc-pil/ARC-Kurulum-0.1.1.exe', studio: 'https://github.com/oguzonfroy/ARC/releases/download/studio-v0.1.6/ARC-Studio-Setup-0.1.6.exe',
      soundpad: 'https://github.com/oguzonfroy/ARC/releases/download/soundpad-v1.0.1/UniversalSoundpad-Setup-1.0.1.exe' };
    const girise = (urun) => { const u = new URL(location.href); if (urun) u.searchParams.set('indir', urun); return '/hesap/giris.html?donus=' + encodeURIComponent(u.pathname + u.search); };
    const oturum = () => { try { const o = JSON.parse(oku('sb-vzibpccxwknhakzgmxfy-auth-token') || 'null'); return o && o.user && o.access_token ? o : null; } catch { return null; } };
    const metin = (a, t) => { const n = [...a.childNodes].reverse().find((x) => x.nodeType === 3); if (n) n.textContent = t; };
    dugmeler.forEach((a) => { a.href = girise(a.dataset.urun); if (oturum()) metin(a, 'Ücretsiz İndir'); });
    // girişten dönüldü (?indir=urun): o ürünün düğmesini göster; indirme kullanıcı basınca başlar
    const geri = new URLSearchParams(location.search).get('indir');
    if (geri && oturum()) {
      const a = dugmeler.find((x) => x.dataset.urun === geri);
      if (a) {
        a.classList.add('hazir'); a.scrollIntoView({ block: 'center' }); a.focus({ preventScroll: true });
        const n = document.createElement('p'); n.className = 'hazir-not'; n.setAttribute('role', 'status'); n.textContent = 'Giriş yapıldı. İndirmek için düğmeye bas.';
        a.insertAdjacentElement('afterend', n);
      }
      const u = new URL(location.href); u.searchParams.delete('indir'); history.replaceState(null, '', u.pathname + u.search + u.hash);
    }
    document.addEventListener('click', async (e) => {
      const a = e.target.closest && e.target.closest('a[data-uye-indir]'); if (!a) return;
      e.preventDefault();
      const o = oturum();
      // süresi dolmuş oturumu giriş sayfası yeniler ve buraya geri döner
      if (!o || (o.expires_at && o.expires_at * 1000 < Date.now() + 30000)) { location.href = girise(a.dataset.urun); return; }
      if (a.dataset.urun === 'translate') {
        if (a.dataset.bekle) return; a.dataset.bekle = '1';
        try {
          const r = await fetch(`${SB}/functions/v1/arc-translate`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: ANAHTAR, Authorization: 'Bearer ' + o.access_token }, body: '{"tur":"indir"}' });
          if (r.status === 401) { location.href = girise(a.dataset.urun); return; }
          const j = await r.json(); if (j.durum === 'ok') location.href = j.url;
          else metin(a, { yavas: 'İndirme sınırına ulaştın, yarın dene', engelli: 'Hesabın engellenmiş', kapali: 'Yakında' }[j.durum] || 'Şu an indirilemiyor');
        } catch { metin(a, 'Bağlantı kurulamadı, tekrar dene'); } finally { delete a.dataset.bekle; }
        return;
      }
      const adres = a.dataset.adres || SABIT[a.dataset.urun]; if (!adres || a.dataset.bekle) return;
      a.dataset.bekle = '1';
      try {
        const r = await fetch(`${SB}/rest/v1/rpc/free_download`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: ANAHTAR, Authorization: 'Bearer ' + o.access_token },
          body: JSON.stringify({ p_product: a.dataset.urun, p_ref: document.referrer || null, p_utm: new URLSearchParams(location.search).get('utm_source') }) });
        if (r.status === 401 || r.status === 403) { location.href = girise(a.dataset.urun); return; }
      } catch {} finally { delete a.dataset.bekle; }
      location.href = adres;
    });
  })();

  /* ---- çerez: Meta Pixel yalnız "Kabul et" denirse yüklenir (KVKK açık rıza) ---- */
  (() => {
    const PIXEL_ID = '2816865708751272', s = $('#cerez-serit');
    const pixel = () => {
      if (window.fbq) return;
      const f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
      window._fbq = f; f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
      const sc = document.createElement('script'); sc.async = true; sc.src = 'https://connect.facebook.net/en_US/fbevents.js'; document.head.append(sc);
      fbq('init', PIXEL_ID); fbq('track', 'PageView');
    };
    $('#cerez-tamam').addEventListener('click', () => { yaz('arc_reklam_cerez', 'evet'); s.hidden = true; pixel(); });
    $('#cerez-red').addEventListener('click', () => { yaz('arc_reklam_cerez', 'hayir'); s.hidden = true; });
    $('#cerez-tercih').addEventListener('click', (e) => { e.preventDefault(); s.hidden = false; $('#cerez-red').focus(); });
    const t = oku('arc_reklam_cerez');
    if (t === 'evet') pixel(); else if (t !== 'hayir') s.hidden = false;
    document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[data-uye-indir]'); if (a && window.fbq && oku('arc_reklam_cerez') === 'evet') fbq('track', 'Lead', { content_name: a.dataset.urun }); });
  })();

  /* ---- anonim ziyaret sayacı: çerez kullanmaz, IP saklamaz ---- */
  (() => {
    const gonder = (v) => { try { fetch(`${SB}/rest/v1/rpc/site_ping`, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', apikey: ANAHTAR }, body: JSON.stringify(v) }).catch(() => {}); } catch {} };
    const yol = location.pathname;
    gonder({ p_kind: 'view', p_path: yol, p_ref: document.referrer || null, p_utm: new URLSearchParams(location.search).get('utm_source') });
    if (!('IntersectionObserver' in window)) return;
    const iz = new IntersectionObserver((g) => g.forEach((x) => { if (x.isIntersecting) { iz.unobserve(x.target); gonder({ p_kind: 'section', p_path: yol, p_section: x.target.id }); } }), { rootMargin: '-45% 0px -45% 0px' });
    $$('section[id]').forEach((b) => iz.observe(b));
  })();
})();
