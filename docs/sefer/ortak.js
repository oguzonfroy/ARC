/* ARC Fleet ortak (Seferler sekmesinin bütün sayfaları): Supabase istemcisi, metin/sayı yardımcıları, kişi rozeti, durum,
   onay penceresi, görsel hazırlama ve yakınlaştırılabilir oyun haritası (window.ARCF).
   Güvenlik: kullanıcı metni her yerde textContent ile basılır; yetki kararları sunucuda (RLS kapalı tablolar + security definer
   fonksiyonlar). Buradaki gizle/göster yalnız kolaylıktır. Harita oyunun X/Z koordinatlarıdır; oyun haritası görseli kullanılmaz. */
(() => {
  const URL_ = 'https://vzibpccxwknhakzgmxfy.supabase.co';
  const ANAHTAR = 'sb_publishable_jGZPav4_4lXkdlf7ZRFnoA_19FXcP_p';
  if (!window.supabase) return;
  const sb = window.supabase.createClient(URL_, ANAHTAR, { auth: { flowType: 'implicit', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s, k = document) => k.querySelector(s);
  const $$ = (s, k = document) => [...k.querySelectorAll(s)];
  const el = (etiket, sinif, metin) => { const e = document.createElement(etiket); if (sinif) e.className = sinif; if (metin != null) e.textContent = metin; return e; };
  const sayi = (n, k = 0) => (n == null || Number.isNaN(Number(n)) ? '—' : Number(n).toLocaleString('tr-TR', { minimumFractionDigits: k, maximumFractionDigits: k }));
  const zamanMs = (t) => (t == null ? null : typeof t === 'number' ? t : Date.parse(t));
  const once = (t) => { const ms = zamanMs(t); if (!ms) return ''; const s = Math.max(0, (Date.now() - ms) / 1000);
    return s < 60 ? 'az önce' : s < 3600 ? `${Math.floor(s / 60)} dk önce` : s < 86400 ? `${Math.floor(s / 3600)} sa önce` : new Date(ms).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }); };
  const tarih = (t, saat = true) => { const ms = zamanMs(t); return ms ? new Date(ms).toLocaleString('tr-TR', saat ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }) : '—'; };
  const saatYaz = (t) => { const ms = zamanMs(t); return ms ? new Date(ms).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : '—'; };
  const ulkeAd = (() => { let d; try { d = new Intl.DisplayNames(['tr'], { type: 'region' }); } catch {} return (k) => (k ? (d ? d.of(k) : k) : '—'); })();
  const ULKELER = ['TR', 'DE', 'GB', 'FR', 'NL', 'BE', 'PL', 'IT', 'ES', 'PT', 'AT', 'CH', 'CZ', 'SK', 'HU', 'RO', 'BG', 'GR', 'SE', 'NO', 'FI', 'DK', 'EE', 'LV', 'LT', 'UA', 'RU', 'AZ', 'KZ', 'US', 'CA', 'BR'];
  const ROL = { sahip: 'Sahip', yonetici: 'Yönetici', surucu: 'Şoför' };
  const ALIM = { acik: ['Alım açık', 'ok'], basvuru: ['Başvurulu', 'lila'], kapali: ['Kapalı · davetle', 'mute'] };
  const DURUM = { seferde: ['Seferde', 'seferde'], oyunda: ['Oyunda', 'oyunda'], cevrimdisi: ['Çevrimdışı', 'mute'], gizli: ['Gizli', 'mute'] };

  // Profil simgeleri (sunucudaki izinli liste ile aynı anahtarlar)
  const SIMGE = {
    kamyon: ['Kamyon', '<path d="M2 6h12v10H2zM14 9h4l3 3.5V16h-7z"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>'],
    tac: ['Taç', '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>'],
    yildiz: ['Yıldız', '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3l-5.5 2.9 1-6.2L3 9.6l6.2-.9z"/>'],
    alev: ['Alev', '<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 1 1 1.5 2 1.5 3 1-2 1.5-5 1.5-8z"/>'],
    kalkan: ['Kalkan', '<path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/>'],
    simsek: ['Şimşek', '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'],
    dag: ['Dağ', '<path d="M2 20l7-11 4 6 3-4 6 9z"/>'],
    pusula: ['Pusula', '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'],
    kupa: ['Kupa', '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>'],
    roket: ['Roket', '<path d="M12 2.5c3 2 5 6 4 11.5l-4 3-4-3C7 8.5 9 4.5 12 2.5zM8 14l-3 3 3 1M16 14l3 3-3 1"/><circle cx="12" cy="9.5" r="1.6"/>'],
  };
  const simgeEl = (anahtar, sinif = 'ft-simge') => {
    if (!SIMGE[anahtar]) return null;
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', sinif);
    s.setAttribute('role', 'img'); s.setAttribute('aria-label', `Profil simgesi: ${SIMGE[anahtar][0]}`);
    s.innerHTML = SIMGE[anahtar][1];   // sabit, sunucudan gelmeyen işaretleme
    return s;
  };

  const guvenliGorsel = (u) => typeof u === 'string' && (/^data:image\/(png|jpeg|webp|gif);base64,/.test(u) || /^https:\/\//.test(u));
  const avatarEl = (kisi, boy = 36) => {
    const a = el('span', 'ft-av'); a.style.setProperty('--boy', `${boy}px`);
    if (kisi && guvenliGorsel(kisi.avatar)) { const i = el('img'); i.alt = ''; i.referrerPolicy = 'no-referrer'; i.loading = 'lazy'; i.decoding = 'async'; i.src = kisi.avatar; a.append(i); }
    else a.textContent = ((kisi && (kisi.ad || kisi.surucu)) || '?').trim().charAt(0).toLocaleUpperCase('tr-TR') || '?';
    return a;
  };
  const rolRozet = (rol) => el('span', `ft-rol ${rol || ''}`, ROL[rol] || rol || '');
  const durumEl = (d) => { const [y, s] = DURUM[d] || DURUM.cevrimdisi; return el('span', `ft-durum ${s}`, y); };
  // kişi satırı: avatar + ad + seçilen simge + gerçek üyelikten gelen şirket rozeti
  const kisiEl = (kisi, { link = true, rozet = true, boy = 32 } = {}) => {
    const kap = el(link && kisi?.sid ? 'a' : 'span', 'ft-kisi');
    if (link && kisi?.sid) kap.href = `/sefer/surucu/?id=${encodeURIComponent(kisi.sid)}`;
    const ad = el('span', 'ft-kisi-ad'); ad.append(el('b', '', kisi?.ad || 'ARC sürücüsü'));
    const sm = simgeEl(kisi?.simge); if (sm) ad.append(sm);
    kap.append(avatarEl(kisi, boy), ad);
    if (rozet && kisi?.rozet) { const r = el('small', 'ft-kisi-rozet', `${kisi.rozet.ad} · ${ROL[kisi.rozet.rol] || ''}`); ad.append(r); }
    return kap;
  };

  // ---------------------------------------------------------------- oturum + rpc
  let oturumP = null;
  const oturum = () => (oturumP ||= sb.auth.getSession().then(({ data }) => data.session).catch(() => null));
  const buradan = () => location.pathname + location.search + location.hash;
  const girisUrl = (kayit = false, donus = buradan()) => `/hesap/giris.html?${kayit ? 'mod=kayit&' : ''}donus=${encodeURIComponent(donus)}`;
  class Hata extends Error { constructor(kod, m) { super(m || kod); this.kod = kod; } }
  async function rpc(fn, args = {}) {
    const { data, error } = await sb.rpc(fn, args);
    if (error) {
      const giris = error.code === '42501' || /giris_gerekli|JWT|401/i.test(`${error.message} ${error.code}`);
      throw new Hata(giris ? 'giris' : 'sunucu', error.message);
    }
    return data;
  }
  const hataYazi = (e) => (e?.kod === 'giris' ? 'Oturumun kapanmış. Yeniden giriş yap.' : 'Sunucuya ulaşılamadı. Biraz sonra tekrar dene.');
  const DURUM_YAZI = {
    limit: 'Çok hızlı işlem yaptın, biraz bekle.', metin_gecersiz: 'Mesaj 1-2000 karakter olmalı.', islem_gecersiz: 'Geçersiz işlem.', yetki_yok: 'Bunun için yetkin yok.', not_found: 'Bulunamadı.', gecersiz: 'Bu işlem şu an yapılamıyor.',
    ad_gecersiz: 'Ad 3-40 karakter olmalı; harf, rakam, boşluk ve . & \' _ - kullanılabilir.', ad_alinmis: 'Bu adda bir şirket zaten var.',
    ulke_gecersiz: 'Ülke seç.', metin_uzun: 'Metin çok uzun.', logo_gecersiz: 'Logo PNG, JPG ya da WebP olmalı (en çok 120 KB).',
    avatar_gecersiz: 'Avatar PNG, JPG, WebP ya da GIF olmalı (en çok 64 KB).', kapak_gecersiz: 'Kapak PNG, JPG ya da WebP olmalı (en çok 200 KB).',
    simge_gecersiz: 'Bu simge seçilemez.', zaten_uye: 'Zaten bu şirketin üyesisin.', zaten_davetli: 'Bu kişiye açık bir davet zaten var.',
    kisi_yok: 'Kişi bulunamadı.', yonetici_ozel: 'Yönetici daveti yalnız belirli bir hesaba gönderilir.', alim_kapali: 'Bu şirket şu an üye almıyor; yalnız davetle katılınır.',
    basvuru_gerekli: 'Bu şirkete başvuruyla katılınır.', bekliyor: 'Başvurun zaten değerlendirmede.', karar_verilmis: 'Bu başvuruya zaten karar verilmiş.',
    baska_sirkette: 'Başvuran bu arada başka bir şirketin sahibi oldu; başvuru kapandı.', baskasina_ozel: 'Bu davet başka bir ARC hesabına özel.',
    sahip_ayrilamaz: 'Sahip şirketten ayrılamaz; önce sahipliği devret.', olusturan_ayrilamaz: 'Konvoyu oluşturan ayrılamaz; gerekirse konvoyu iptal et.',
    kapali: 'Bu konvoy bitti ya da iptal edildi.', dolu: 'Konvoy dolu (en çok 100 kişi).', kilitli: 'Bu konu kilitli.', baslik_gecersiz: 'Başlık 4-120 karakter olmalı.',
    metin_gecersiz: 'Metin 1-5000 karakter olmalı.', uye_degil: 'Bu kişi şirketin üyesi değil.', zaten_sahip: 'Zaten sahipsin.', rol_gecersiz: 'Geçersiz rol.',
    alim_gecersiz: 'Geçersiz alım modu.', kisa: 'En az 3 harf yaz.',
  };
  const durumYazi = (d) => DURUM_YAZI[d?.status] || 'İşlem tamamlanamadı.';

  // ---------------------------------------------------------------- küçük arayüz parçaları
  const bilgi = (metin, sinif = '') => el('p', `ft-bilgi ${sinif}`, metin);
  const yukleniyor = (metin = 'Yükleniyor…') => { const p = el('p', 'ft-yuk mute', metin); p.setAttribute('role', 'status'); return p; };
  const girisKutu = (metin) => {
    const k = el('div', 'ft-giris'); k.append(el('p', '', metin));
    const sira = el('div', 'ft-sira');
    const g = el('a', 'btn btn-ana btn-kucuk', 'Giriş yap'); g.href = girisUrl();
    const h = el('a', 'btn btn-ikinci btn-kucuk', 'Ücretsiz hesap oluştur'); h.href = girisUrl(true);
    sira.append(g, h); k.append(sira); return k;
  };
  function onay(baslik, metin, { evet = 'Devam et', tehlike = false } = {}) {
    return new Promise((coz) => {
      const d = el('dialog', 'ft-onay'); d.setAttribute('aria-labelledby', 'ft-onay-b');
      const h = el('h2', '', baslik); h.id = 'ft-onay-b';
      const p = el('div', 'ft-onay-m'); (Array.isArray(metin) ? metin : [metin]).forEach((m) => p.append(el('p', '', m)));
      const sira = el('div', 'ft-sira');
      const v = el('button', 'btn btn-ikinci btn-kucuk', 'Vazgeç'); v.type = 'button';
      const e = el('button', `btn ${tehlike ? 'btn-tehlike' : 'btn-ana'} btn-kucuk`, evet); e.type = 'button';
      sira.append(v, e); d.append(h, p, sira); document.body.append(d);
      const bit = (x) => { d.close(); d.remove(); coz(x); };
      v.onclick = () => bit(false); e.onclick = () => bit(true);
      d.addEventListener('cancel', (ev) => { ev.preventDefault(); bit(false); });
      d.showModal(); e.focus();
    });
  }
  const kopyala = async (metin, dugme) => {
    try { await navigator.clipboard.writeText(metin); } catch { const t = el('textarea'); t.value = metin; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
    if (dugme) { const eski = dugme.textContent; dugme.textContent = 'Kopyalandı'; setTimeout(() => { dugme.textContent = eski; }, 1600); }
  };
  // Sayfalama: "1–20 / 57" + önceki/sonraki
  const sayfalama = (sayfa, boy, toplam, git) => {
    const n = el('nav', 'ft-sayfa'); n.setAttribute('aria-label', 'Sayfalar');
    if (!toplam) return n;
    const once_ = el('button', 'btn btn-ikinci btn-kucuk', 'Önceki'); once_.type = 'button'; once_.disabled = sayfa <= 0; once_.onclick = () => git(sayfa - 1);
    const sonra = el('button', 'btn btn-ikinci btn-kucuk', 'Sonraki'); sonra.type = 'button'; sonra.disabled = (sayfa + 1) * boy >= toplam; sonra.onclick = () => git(sayfa + 1);
    n.append(once_, el('span', 'mute', `${sayi(sayfa * boy + 1)}–${sayi(Math.min(toplam, (sayfa + 1) * boy))} / ${sayi(toplam)}`), sonra);
    return n;
  };
  // Adres çubuğu = paylaşılabilir durum (süzgeç, sayfa)
  const sorgu = () => new URLSearchParams(location.search);
  const sorguYaz = (degerler) => {
    const u = new URL(location.href);
    for (const [k, v] of Object.entries(degerler)) { if (v === '' || v == null || v === 0 || v === false) u.searchParams.delete(k); else u.searchParams.set(k, v); }
    history.replaceState(null, '', u);
  };

  // ---------------------------------------------------------------- görsel hazırlama (önizleme + boyut sınırı)
  // PNG/JPG/WebP tarayıcıda küçültülüp WebP (yoksa JPEG) yapılır; GIF animasyon bozulmasın diye olduğu gibi gönderilir (sınırı aşarsa reddedilir).
  const dataUrl = (blob) => new Promise((coz, red) => { const r = new FileReader(); r.onload = () => coz(r.result); r.onerror = red; r.readAsDataURL(blob); });
  async function gorselHazirla(dosya, { azami, gif = false, en = 512, boy = 512 }) {
    if (!dosya) throw new Error('Dosya seçilmedi.');
    if (dosya.type === 'image/gif') {
      if (!gif) throw new Error('Burada GIF kullanılamaz; PNG, JPG ya da WebP seç.');
      if (dosya.size > azami) throw new Error(`Hareketli GIF en çok ${Math.floor(azami / 1024)} KB olabilir (bu ${Math.ceil(dosya.size / 1024)} KB). Daha küçük bir GIF seç.`);
      return { url: await dataUrl(dosya), bayt: dosya.size };
    }
    if (!/^image\/(png|jpeg|webp)$/.test(dosya.type)) throw new Error('PNG, JPG ya da WebP seç.');
    if (dosya.size > 15 * 1024 * 1024) throw new Error('Dosya çok büyük (en çok 15 MB).');
    const bmp = await createImageBitmap(dosya);
    let olcek = Math.min(1, en / bmp.width, boy / bmp.height);
    for (let deneme = 0; deneme < 8; deneme++) {
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * olcek)); c.height = Math.max(1, Math.round(bmp.height * olcek));
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      for (const kalite of [0.9, 0.8, 0.7, 0.6]) {
        let b = await new Promise((coz) => c.toBlob(coz, 'image/webp', kalite));
        if (!b || b.type !== 'image/webp') b = await new Promise((coz) => c.toBlob(coz, 'image/jpeg', kalite));
        if (b && b.size <= azami) return { url: await dataUrl(b), bayt: b.size, en: c.width, boy: c.height };
      }
      olcek *= 0.8;
    }
    throw new Error('Görsel yeterince küçültülemedi.');
  }

  // ---------------------------------------------------------------- oyun haritası (X/Z, yakınlaştır / kaydır)
  let sehirP = null;
  const sehirler = () => (sehirP ||= rpc('fleet_sehirler').catch(() => []));
  function harita(kap, { etiket = 'Oyun haritası', yukseklik } = {}) {
    const sar = el('div', 'ft-harita'); if (yukseklik) sar.style.setProperty('--h', yukseklik);
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'ft-h-svg'); svg.setAttribute('role', 'img'); svg.setAttribute('tabindex', '0');
    svg.setAttribute('aria-label', `${etiket}. Yakınlaştırmak için + ve -, kaydırmak için ok tuşları.`);
    svg.setAttribute('preserveAspectRatio', 'none');
    const g = (s) => { const x = document.createElementNS(NS, 'g'); x.setAttribute('class', s); svg.append(x); return x; };
    const gSehir = g('ft-h-sehirler'), gRota = g('ft-h-rotalar'), gIsaret = g('ft-h-isaretler');
    const ara = el('div', 'ft-h-ara');
    const dug = (y, a, f) => { const b = el('button', '', y); b.type = 'button'; b.setAttribute('aria-label', a); b.onclick = f; ara.append(b); return b; };
    const not = el('p', 'ft-h-not'); not.hidden = true;
    const olcu = el('span', 'ft-h-olcu mute');
    sar.append(svg, ara, not, olcu); kap.append(sar);
    let vb = { x: -50000, y: -50000, w: 100000, h: 60000 };
    const kutu = () => ({ w: Math.max(1, svg.clientWidth || sar.clientWidth || 600), h: Math.max(1, svg.clientHeight || 360) });
    const k = () => vb.w / kutu().w;   // ekran pikseli başına oyun birimi
    function uygula() {
      const { w, h } = kutu(); vb.h = vb.w * h / w;
      svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
      const kk = k();
      for (const c of svg.querySelectorAll('[data-r]')) c.setAttribute('r', c.dataset.r * kk);
      for (const t of svg.querySelectorAll('text')) {
        t.setAttribute('font-size', (t.dataset.fs || 12) * kk); t.setAttribute('y', +t.dataset.y + 4 * kk);
        // sağ kenara taşan etiket noktanın soluna yazılır
        const sol = +t.dataset.x + 9 * kk + t.getComputedTextLength() > vb.x + vb.w;
        t.setAttribute('text-anchor', sol ? 'end' : 'start'); t.setAttribute('x', +t.dataset.x + (sol ? -9 : 9) * kk);
      }
      for (const p of svg.querySelectorAll('[data-cizgi]')) p.setAttribute('stroke-width', p.dataset.cizgi * kk);
      olcu.textContent = `${sayi(vb.w / 1000, vb.w < 10000 ? 1 : 0)} km genişlik`;
    }
    function yakinlas(f, px = kutu().w / 2, py = kutu().h / 2) {
      const { w, h } = kutu(); const yeni = Math.min(600000, Math.max(250, vb.w * f));
      const wx = vb.x + px / w * vb.w, wz = vb.y + py / h * vb.h;
      vb.w = yeni; vb.x = wx - px / w * yeni; vb.h = yeni * h / w; vb.y = wz - py / h * vb.h; uygula();
    }
    dug('+', 'Yakınlaştır', () => yakinlas(0.6)); dug('−', 'Uzaklaştır', () => yakinlas(1 / 0.6)); dug('Sığdır', 'Tümünü göster', () => sigdir());
    svg.addEventListener('wheel', (e) => { e.preventDefault(); const r = svg.getBoundingClientRect(); yakinlas(e.deltaY > 0 ? 1.2 : 1 / 1.2, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    const parmak = new Map(); let onceki = null;
    svg.addEventListener('pointerdown', (e) => { svg.setPointerCapture(e.pointerId); parmak.set(e.pointerId, [e.clientX, e.clientY]); onceki = null; });
    svg.addEventListener('pointermove', (e) => {
      if (!parmak.has(e.pointerId)) return;
      const eski = parmak.get(e.pointerId); parmak.set(e.pointerId, [e.clientX, e.clientY]);
      if (parmak.size === 1) { const kk = k(); vb.x -= (e.clientX - eski[0]) * kk; vb.y -= (e.clientY - eski[1]) * kk; uygula(); return; }
      const [a, b] = [...parmak.values()]; const mes = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (onceki) { const r = svg.getBoundingClientRect(); yakinlas(onceki / mes, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); }
      onceki = mes;
    });
    const birak = (e) => { parmak.delete(e.pointerId); onceki = null; };
    svg.addEventListener('pointerup', birak); svg.addEventListener('pointercancel', birak);
    svg.addEventListener('keydown', (e) => {
      const kk = k() * 60, m = { ArrowLeft: [-kk, 0], ArrowRight: [kk, 0], ArrowUp: [0, -kk], ArrowDown: [0, kk] }[e.key];
      if (m) { e.preventDefault(); vb.x += m[0]; vb.y += m[1]; uygula(); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); yakinlas(0.6); } else if (e.key === '-') { e.preventDefault(); yakinlas(1 / 0.6); }
    });
    new ResizeObserver(() => uygula()).observe(svg);

    let sinirNokta = [];   // sığdırmada kullanılacak noktalar (rota + işaret)
    const yazi = (x, z, metin, sinif, fs) => { const t = document.createElementNS(NS, 'text'); t.dataset.x = x; t.dataset.y = z; t.dataset.fs = fs; t.setAttribute('class', sinif); t.textContent = metin; return t; };
    const daire = (x, z, r, sinif) => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', z); c.dataset.r = r; c.setAttribute('class', sinif); return c; };
    const cizgi = (noktalar, sinif, kalin) => { const p = document.createElementNS(NS, 'polyline'); p.setAttribute('points', noktalar.map((n) => `${n[0]},${n[1]}`).join(' ')); p.setAttribute('class', sinif); p.dataset.cizgi = kalin; return p; };
    const api = {
      svg, sar,
      async sehirKatmani() {
        const l = await sehirler(); gSehir.replaceChildren();
        for (const s of l || []) { gSehir.append(daire(s.x, s.z, 2.2, 'ft-h-sehir-n'), yazi(s.x, s.z, s.ad, 'ft-h-sehir', 11)); }
        uygula(); return l || [];
      },
      // Rota [x, z, ms?]: ms aralığı "bosluk"tan uzunsa o bölüm kesik çizilir (kayıt gelmeyen aralık)
      rota(noktalar, { sinif = '', bosluk = 90000, baslik } = {}) {
        if (!noktalar || !noktalar.length) return;
        const grup = document.createElementNS(NS, 'g'); grup.setAttribute('class', `ft-h-rota ${sinif}`);
        if (baslik) { const t = document.createElementNS(NS, 'title'); t.textContent = baslik; grup.append(t); }
        let parca = [noktalar[0]];
        for (let i = 1; i < noktalar.length; i++) {
          const a = noktalar[i - 1], b = noktalar[i];
          if (a[2] != null && b[2] != null && b[2] - a[2] > bosluk) {
            if (parca.length > 1) grup.append(cizgi(parca, 'dolu', 3));
            grup.append(cizgi([a, b], 'kesik', 2)); parca = [b];
          } else parca.push(b);
        }
        if (parca.length > 1) grup.append(cizgi(parca, 'dolu', 3));
        gRota.append(grup); sinirNokta.push(...noktalar); uygula(); return grup;
      },
      isaret(x, z, { sinif = '', etiket = '', baslik = '', r = 6 } = {}) {
        const grup = document.createElementNS(NS, 'g'); grup.setAttribute('class', `ft-h-isaret ${sinif}`);
        if (baslik) { const t = document.createElementNS(NS, 'title'); t.textContent = baslik; grup.append(t); }
        grup.append(daire(x, z, r, 'nokta')); if (etiket) grup.append(yazi(x, z, etiket, 'etiket', 12.5));
        gIsaret.append(grup); sinirNokta.push([x, z]); uygula(); return grup;
      },
      temizle() { gRota.replaceChildren(); gIsaret.replaceChildren(); sinirNokta = []; },
      not(metin) { not.textContent = metin || ''; not.hidden = !metin; },
      sigdir(noktalar = sinirNokta) {
        let n = noktalar;
        if (!n.length) n = [...gSehir.querySelectorAll('circle')].map((c) => [+c.getAttribute('cx'), +c.getAttribute('cy')]);
        if (!n.length) { vb = { x: -60000, y: -40000, w: 120000, h: 80000 }; uygula(); return; }
        let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
        for (const p of n) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
        const { w, h } = kutu(); const pay = 0.12;
        let gw = Math.max(x1 - x0, 1500), gh = Math.max(z1 - z0, 1500);
        gw *= 1 + 2 * pay; gh *= 1 + 2 * pay;
        if (gw / gh < w / h) gw = gh * w / h;
        vb.w = gw; vb.x = (x0 + x1) / 2 - gw / 2; vb.h = gw * h / w; vb.y = (z0 + z1) / 2 - vb.h / 2; uygula();
      },
    };
    uygula();
    return api;
  }

  window.ARCF = { sb, $, $$, el, sayi, once, tarih, saatYaz, zamanMs, ulkeAd, ULKELER, ROL, ALIM, DURUM, SIMGE, simgeEl, avatarEl, rolRozet, durumEl, kisiEl,
    oturum, girisUrl, buradan, rpc, Hata, hataYazi, durumYazi, bilgi, yukleniyor, girisKutu, onay, kopyala, sayfalama, sorgu, sorguYaz, gorselHazirla, harita, sehirler, guvenliGorsel };
})();
