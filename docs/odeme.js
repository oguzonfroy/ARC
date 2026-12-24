// Satın al (2026-11-07): bilgiler sitede alınır, kart için Shopier'in güvenli ödeme sayfasına gidilir,
// ödeme sonrası Shopier bu sayfaya ?odeme=ok&s=SİPARİŞ&t=TOKEN ile döner ve anahtar ekranda gösterilir.
(() => {
  const PAY = 'https://vzibpccxwknhakzgmxfy.supabase.co/functions/v1/shopier-webhook';
  // 2026-12-07: Shopier hesabı yeniden açıldı, satış yine Shopier ürün sayfasından; key shopier-webhook ile e-postaya gider (Pazarta bırakıldı)
  const SATIS_URUN = 'https://www.shopier.com/ARCAPP/53465254';
  const $ = (id) => document.getElementById(id);
  const dlg = $('odeme'), satinBtn = $('satin-btn'), formEkran = $('od-form-ekran'), sonucEkran = $('od-sonuc-ekran'), sonuc = $('od-sonuc');
  const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let bilgi = { status: '?', price: 500 };
  const tl = (p) => Number(p).toLocaleString(window.ARC_DIL?.yerel || 'tr-TR', { maximumFractionDigits: 2 });
  const sureYazi = (dk) => !dk ? null : dk % 1440 === 0 ? `${dk / 1440} GÜN` : dk % 60 === 0 ? `${dk / 60} SAAT` : `${dk} DAKİKA`;
  const istek = async (govde) => {
    const r = await fetch(PAY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) });
    let d = {}; try { d = await r.json(); } catch {}
    return d;
  };

  // Fiyat, ürün ve süre sunucudan gelir (Key Generator > Shopier > Ayarlar)
  istek({ action: 'pay_info' }).then((d) => {
    bilgi = d || bilgi;
    if (d.price) { $('lic-fiyat').textContent = tl(d.price); $('od-tutar').textContent = tl(d.price) + ' ₺'; }
    if (d.product) { $('od-baslik').textContent = d.product; $('od-urun').textContent = d.product; }
    if (d.status === 'not_configured') {   // ürün sayfası modu: 3. adım ve açıklama buna göre
      const a3 = document.querySelector('.adim3:nth-child(3) p'); if (a3) a3.textContent = 'Ödeme biter bitmez anahtarın e-postana gelir. İndir sayfasına girip ARC\'ı indirirsin.';
      const ld = document.querySelector('#lisans .lead'); if (ld) ld.textContent = 'Kartınla güvenle öde, lisans anahtarın ödeme biter bitmez e-postanda. Ödeme güvenli altyapıyla alınır.';
      const a2 = document.querySelector('.adim3:nth-child(1) p'); if (a2) a2.textContent = 'Satın Al\'a bas, güvenli ödeme sayfasına gidersin. Adını ve e-postanı orada girersin.';
    }
    const s = sureYazi(d.duration_minutes);
    $('lic-sure').textContent = s || 'SÜRESİZ';
    $('lic-tek').textContent = s ? `${s.toLowerCase()} kullanım` : 'tek ödeme, süresiz';
  }).catch(() => {});

  // Kartın üstündeki anahtar sürekli değişen harflerle "canlı" görünür (yalnızca ekrandayken)
  const kutu = $('lic-key'), ALF = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  if ('IntersectionObserver' in window) {   // yalnızca harf değişimi: hareket azaltma açık olsa da çalışır
    let zam = 0;
    const kar = () => 'ARC-' + Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => ALF[Math.random() * 32 | 0]).join('')).join('-');
    new IntersectionObserver((e) => {
      clearInterval(zam);
      if (e[0].isIntersecting) zam = setInterval(() => { kutu.textContent = kar(); }, azHareket ? 260 : 140);
    }).observe(kutu);
  }

  const ac = (ekran) => {
    formEkran.hidden = ekran !== 'form'; sonucEkran.hidden = ekran !== 'sonuc';
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  };
  const kapat = () => { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); };
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-kapat]')) kapat(); });

  const discordLink = 'https://discord.gg/n9tyDcqwbA';
  const sonucGoster = ({ tur, baslik, metin, key, email, butonlar = [] }) => {
    sonuc.replaceChildren();
    const ik = document.createElement('div'); ik.className = 'od-ikon' + (tur === 'ok' ? '' : ' ' + tur);
    ik.textContent = tur === 'ok' ? '✓' : tur === 'hata' ? '!' : '…';
    const h = document.createElement('h3'); h.textContent = baslik;
    const p = document.createElement('p'); p.textContent = metin;
    sonuc.append(ik, h, p);
    if (key) {
      const sat = document.createElement('div'); sat.className = 'od-key';
      const c = document.createElement('code'); c.textContent = key;
      const kb = document.createElement('button'); kb.type = 'button'; kb.className = 'copy'; kb.textContent = 'Kopyala';
      kb.addEventListener('click', () => {
        const bitti = () => { kb.textContent = 'Kopyalandı'; setTimeout(() => kb.textContent = 'Kopyala', 1600); };
        try { navigator.clipboard.writeText(key).then(bitti, () => {}); } catch {}
      });
      sat.append(c, kb); sonuc.append(sat);
      if (email) { const e = document.createElement('p'); e.style.fontSize = '13.5px'; e.textContent = `Anahtarın ${email} adresine de gönderildi.`; sonuc.append(e); }
    }
    for (const b of butonlar) {
      const el = document.createElement(b.href ? 'a' : 'button');
      el.className = b.ana ? 'btn-3d' : 'btn btn-ikinci'; el.textContent = b.yazi;
      if (b.href) { el.href = b.href; el.target = '_blank'; el.rel = 'noopener'; } else { el.type = 'button'; el.addEventListener('click', b.tikla); }
      sonuc.append(el);
    }
    ac('sonuc');
  };

  const konfeti = () => {
    if (azHareket) return;
    const k = document.createElement('div'); k.className = 'konfeti';
    const renk = ['#8b5cf6', '#c4a8ff', '#2dd4bf', '#22c55e', '#ffffff'];
    for (let i = 0; i < 90; i++) {
      const p = document.createElement('i');
      p.style.left = Math.random() * 100 + 'vw'; p.style.background = renk[i % renk.length];
      p.style.setProperty('--x', (Math.random() * 30 - 15) + 'vw'); p.style.setProperty('--r', (Math.random() * 900 - 450) + 'deg');
      p.style.setProperty('--t', (1.8 + Math.random() * 1.6) + 's'); p.style.animationDelay = Math.random() * .4 + 's';
      k.append(p);
    }
    document.body.append(k); setTimeout(() => k.remove(), 4200);
  };

  const formuAc = () => {
    {   // satış yalnız Shopier ürün sayfasından (site içi ödeme formu kapalı)
      sonucGoster({ tur: 'bekle', baslik: "Güvenli ödeme sayfasına yönlendiriliyorsun", metin: 'Ödemeyi güvenli ödeme sayfasında yap. Anahtarın ödeme biter bitmez e-postana gelir (gereksiz klasörüne de bak).',
        butonlar: [{ yazi: "Güvenli ödemeye geç", href: SATIS_URUN, ana: true }] });
      setTimeout(() => { location.href = SATIS_URUN; }, 1600);
      return;
    }
    try { const k = JSON.parse(localStorage.getItem('arc_odeme') || '{}'); for (const a of ['ad', 'soyad', 'email', 'tel', 'sehir']) if (k[a] && !$('od-' + a).value) $('od-' + a).value = k[a]; } catch {}
    $('od-msg').textContent = '';
    ac('form');
    setTimeout(() => (($('od-ad').value ? $('od-email') : $('od-ad'))).focus(), 50);
  };
  satinBtn.addEventListener('click', formuAc);

  const HATA = {
    bad_name: 'Adını ve soyadını yaz.', bad_email: 'E-posta adresini kontrol et, anahtarın oraya gelecek.',
    bad_phone: 'Telefon numaranı kontrol et (ör. 0555 123 45 67).', need_consent: 'Devam etmek için onay kutusunu işaretle.',
    limit: 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.', not_configured: 'Online ödeme şu an kapalı. Discord\'dan yazabilirsin.',
  };
  $('od-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = (id) => $(id).value.trim();
    const alanlar = { ad: v('od-ad'), soyad: v('od-soyad'), email: v('od-email'), tel: v('od-tel'), sehir: v('od-sehir') };
    const gecersiz = [];
    if (!alanlar.ad) gecersiz.push('od-ad');
    if (!alanlar.soyad) gecersiz.push('od-soyad');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(alanlar.email)) gecersiz.push('od-email');
    if (alanlar.tel.replace(/\D/g, '').length < 10) gecersiz.push('od-tel');
    for (const id of ['od-ad', 'od-soyad', 'od-email', 'od-tel']) $(id).setAttribute('aria-invalid', gecersiz.includes(id));
    if (gecersiz.length) { $('od-msg').textContent = gecersiz.includes('od-email') ? HATA.bad_email : gecersiz.includes('od-tel') ? HATA.bad_phone : HATA.bad_name; $(gecersiz[0]).focus(); return; }
    if (!$('od-onay').checked) { $('od-msg').textContent = HATA.need_consent; $('od-onay').focus(); return; }
    try { localStorage.setItem('arc_odeme', JSON.stringify(alanlar)); } catch {}

    const btn = $('od-git'), eski = btn.innerHTML;
    btn.disabled = true; btn.innerHTML = '<span class="yukleniyor" aria-hidden="true"></span>Güvenli ödemeye yönlendiriliyorsun…';
    $('od-msg').textContent = '';
    try {
      const d = await istek({ action: 'pay_start', name: alanlar.ad, surname: alanlar.soyad, email: alanlar.email, phone: alanlar.tel, city: alanlar.sehir, consent: true });
      if (d.status !== 'ok' || !d.url || !d.fields) throw new Error(HATA[d.status] || 'Ödeme başlatılamadı. Biraz sonra tekrar dene.');
      const f = document.createElement('form'); f.method = 'POST'; f.action = d.url; f.style.display = 'none';
      for (const [k, deger] of Object.entries(d.fields)) { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = deger; f.append(i); }
      document.body.append(f); f.submit();
    } catch (err) {
      // Ödeme sunucusuna hiç ulaşılamıyorsa (ör. Supabase kotası) satış Shopier'deki ürün sayfasından sürer
      if (!err || !err.message || /fetch|network/i.test(err.message)) { location.href = SATIS_URUN; return; }
      $('od-msg').textContent = err && err.message && !/fetch|network/i.test(err.message) ? err.message : 'Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.';
      btn.disabled = false; btn.innerHTML = eski;
    }
  });

  // Shopier'den dönüş
  const q = new URLSearchParams(location.search), durum = q.get('odeme');
  if (durum) {
    const siparis = q.get('s'), token = q.get('t');
    history.replaceState(null, '', location.pathname);
    const indirBtn = (key) => ({ yazi: "ARC'ı indir", ana: true, tikla: () => {
      try { sessionStorage.setItem('arc_key', key); } catch {}
      location.href = '/indir/';
    } });
    if (durum === 'ok' && siparis && token) {
      sonucGoster({ tur: 'bekle', baslik: 'Ödemen kontrol ediliyor', metin: 'Birkaç saniye sürer, bu pencereyi kapatma.' });
      let deneme = 0;
      const sor = async () => {
        let d = {};
        try { d = await istek({ action: 'pay_status', order: siparis, token }); } catch {}
        if (d.status === 'odendi' && d.key) {
          konfeti(); try { sessionStorage.setItem('arc_key', d.key); } catch {}
          return sonucGoster({ tur: 'ok', baslik: 'Ödemen alındı, hoş geldin!', metin: 'Lisans anahtarın hazır. İndir sayfasına otomatik yazılır, hemen ARC\'ı indirip kurabilirsin.',
            key: d.key, email: d.email, butonlar: [indirBtn(d.key)] });
        }
        if (d.status === 'basarisiz') return sonucGoster({ tur: 'hata', baslik: 'Ödeme tamamlanamadı', metin: 'Kartından ücret çekilmedi. Tekrar deneyebilirsin.', butonlar: [{ yazi: 'Tekrar dene', ana: true, tikla: formuAc }] });
        if (++deneme < 10) return setTimeout(sor, 2000);
        sonucGoster({ tur: 'bekle', baslik: 'Ödemen alındı', metin: 'Anahtarın birkaç dakika içinde e-postana gelecek. Gelmezse Discord\'dan sipariş numaranla yaz: ' + siparis,
          butonlar: [{ yazi: "Discord'dan yaz", href: discordLink }] });
      };
      sor();
    } else {
      sonucGoster({ tur: 'hata', baslik: 'Ödeme tamamlanamadı', metin: 'Ödeme iptal edildi ya da kart onaylanmadı. Kartından ücret çekildiyse Discord\'dan yaz' + (siparis ? `, sipariş no: ${siparis}` : '.'),
        butonlar: [{ yazi: 'Tekrar dene', ana: true, tikla: formuAc }, { yazi: "Discord'dan yaz", href: discordLink }] });
    }
  }
})();
