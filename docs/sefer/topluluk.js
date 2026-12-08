/* ARC Fleet topluluk sayfaları (Seferler sekmesi): şirketler, şirket profili + paneli, şirket kurma, sürücüler, sürücü profili,
   sıralamalar, forum, konvoylar, Fleet profil ayarları ve davet sayfası (/d/?k=KOD). Hangi sayfa olduğu <main [data-ft]>'den okunur.
   Bütün okuma/yazma ARCF.rpc ile security definer fonksiyonlara gider; yetki sunucuda denetlenir. Metin yalnız textContent ile basılır. */
(() => {
  const F = window.ARCF; if (!F) return;
  const { el, $, sayi, once, tarih, saatYaz, zamanMs, ulkeAd, ULKELER, ROL, ALIM, rpc, oturum, girisUrl, bilgi, yukleniyor, girisKutu, onay,
    kopyala, sayfalama, sorgu, sorguYaz, kisiEl, avatarEl, rolRozet, durumEl, simgeEl, SIMGE, gorselHazirla, harita, hataYazi, durumYazi, guvenliGorsel } = F;
  const kap = $('[data-ft]'); if (!kap) return;
  const kok = $('#ft-ic');
  const SITE = location.origin;

  // ---------------------------------------------------------------- parçalar
  const dugme = (yazi, sinif = 'btn btn-ikinci btn-kucuk', tur = 'button') => { const b = el('button', sinif, yazi); b.type = tur; return b; };
  const bag = (yazi, href, sinif = '') => { const a = el('a', sinif, yazi); a.href = href; return a; };
  const bas = (baslik, aciklama, ...eylem) => {
    const h = el('div', 'sayfa-bas ft-bas'); const sol = el('div'); sol.append(el('h1', '', baslik)); if (aciklama) sol.append(el('p', '', aciklama));
    h.append(sol); const e = eylem.filter(Boolean); if (e.length) { const s = el('div', 'ft-sira'); s.append(...e); h.append(s); }
    return h;
  };
  const mesajAlan = () => { const p = el('p', 'ft-msg'); p.setAttribute('aria-live', 'polite'); return p; };
  const yaz = (p, metin, sinif = '') => { p.textContent = metin || ''; p.className = `ft-msg ${sinif}`; };
  const logoEl = (c, boy = 44) => {
    const a = el('span', 'ft-logo'); a.style.setProperty('--boy', `${boy}px`);
    if (c && guvenliGorsel(c.logo)) { const i = el('img'); i.alt = ''; i.loading = 'lazy'; i.src = c.logo; a.append(i); }
    else a.textContent = (c?.ad || '?').charAt(0).toLocaleUpperCase('tr-TR');
    return a;
  };
  const alimRozet = (m) => { const [y, s] = ALIM[m] || ALIM.basvuru; return el('span', `ft-etiket ${s}`, y); };
  // Masaüstünde tablo, telefonda kart (CSS td::before ile başlık gösterir)
  const tablo = (basliklar, satirlar, etiket) => {
    const t = el('table', 'ft-tablo'); if (etiket) t.setAttribute('aria-label', etiket);
    const th = el('thead'); const tr = el('tr'); basliklar.forEach((b) => { const h = el('th', '', b); h.scope = 'col'; tr.append(h); }); th.append(tr);
    const tb = el('tbody');
    for (const s of satirlar) { const r = el('tr'); s.forEach((h, i) => { const d = el('td'); d.dataset.etiket = basliklar[i]; if (h instanceof Node) d.append(h); else d.textContent = h ?? '—'; r.append(d); }); tb.append(r); }
    t.append(th, tb); return t;
  };
  const secim = (etiket, secenekler, deger) => {
    const l = el('label', 'ft-alan'); l.append(el('span', '', etiket));
    const s = el('select'); for (const [v, y] of secenekler) { const o = el('option', '', y); o.value = v; s.append(o); } s.value = deger; l.append(s); return [l, s];
  };
  const giris = (etiket, ozel = {}) => {
    const l = el('label', 'ft-alan'); l.append(el('span', '', etiket));
    const i = el(ozel.cok ? 'textarea' : 'input'); Object.assign(i, ozel.ozellik || {}); if (!ozel.cok) i.type = ozel.tur || 'text';
    if (ozel.deger != null) i.value = ozel.deger; l.append(i); if (ozel.ipucu) l.append(el('small', 'mute', ozel.ipucu)); return [l, i];
  };
  // Site yöneticisi mi (sunucu denetler; burada yalnız düğmeleri göstermek için)
  let _admin;
  const adminMi = async () => (_admin ??= (async () => (await oturum()) ? !!(await rpc('admin_panel_benim').catch(() => null))?.admin : false)());
  const ulkeSecenek = (bos) => [['', bos], ...ULKELER.map((k) => [k, ulkeAd(k)])];
  const sekmeler = (liste, varsayilan, ciz) => {
    // liste: [[anahtar, yazi]] · adres #anahtar ile paylaşılabilir
    const n = el('div', 'ft-sekme'); n.setAttribute('role', 'tablist');
    const govde = el('div', 'ft-sekme-govde'); govde.setAttribute('role', 'tabpanel');
    const sec = (a, ilk = false) => {
      if (!liste.some((x) => x[0] === a)) a = varsayilan;
      for (const b of n.children) { const on = b.dataset.a === a; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; }
      if (!ilk) history.replaceState(null, '', `${location.pathname}${location.search}#${a}`);
      govde.replaceChildren(); ciz(a, govde);
    };
    for (const [a, y] of liste) { const b = el('button', '', y); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.a = a; b.onclick = () => sec(a); n.append(b); }
    n.addEventListener('keydown', (e) => { const i = [...n.children].indexOf(document.activeElement); if (i < 0) return;
      const j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -9; if (j === -9) return;
      const b = n.children[(j + n.children.length) % n.children.length]; b.focus(); b.click(); });
    return { n, govde, sec };
  };
  const katilimHatasi = async (r, tekrar) => {
    // gecis_onayi / sahip_devret: kişi başka şirkette
    if (r.status === 'gecis_onayi') {
      const m = r.mevcut || {};
      if (await onay('Şirket değiştiriyorsun', [`Şu an ${m.ad || 'başka bir şirkette'}${m.ad ? ' şirketinde' : ''} ${ROL[m.rol] || 'üye'} olarak varsın. Devam edersen oradaki üyeliğin biter.`,
        'Geçmiş seferlerin kaydedildikleri şirkette kalır. Bir hata olursa eski üyeliğin korunur.'], { evet: 'Evet, geç' })) return tekrar(true);
      return null;
    }
    if (r.status === 'sahip_devret') {
      const m = r.mevcut || {};
      await onay('Önce sahipliği devret', [`${m.ad || 'Başka bir şirketin'} sahibisin. Başka bir şirkete geçmeden önce o şirketin sahipliğini bir üyene devretmelisin.`], { evet: 'Tamam' });
      if (m.slug) location.href = `/sefer/sirket/?s=${encodeURIComponent(m.slug)}#uyeler`;
      return null;
    }
    return r;
  };

  // ================================================================ ŞİRKET LİSTESİ
  async function sirketler() {
    const q = sorgu(); const d = { ara: q.get('ara') || '', ulke: q.get('ulke') || '', alim: q.get('alim') || '', sayfa: +q.get('sayfa') || 0 };
    const ss = await oturum();
    kok.replaceChildren(bas('Şirket Listesi', 'ARC Fleet sanal şirketleri. Şirketler teslim ettikleri yüklerle sıralamaya girer.',
      bag('+ Şirket Oluştur', ss ? '/sefer/sirket-olustur/' : girisUrl(false, '/sefer/sirket-olustur/'), 'btn btn-ana btn-kucuk')));
    const form = el('form', 'ft-suz'); form.setAttribute('role', 'search');
    const [la, ara] = giris('Ara', { tur: 'search', deger: d.ara, ozellik: { placeholder: 'Şirket adı', autocomplete: 'off' } });
    const [lu, ulke] = secim('Ülke', ulkeSecenek('Tüm ülkeler'), d.ulke);
    const [lm, alim] = secim('Alım', [['', 'Tümü'], ['1', 'Üye alıyor'], ['0', 'Yalnız davetle']], d.alim);
    form.append(la, lu, lm); const sonuc = el('div', 'ft-sonuc'); kok.append(form, sonuc);
    async function yukle() {
      sorguYaz(d); sonuc.replaceChildren(yukleniyor('Şirketler yükleniyor…'));
      let r; try { r = await rpc('fleet_sirket_liste', { p_ara: d.ara || null, p_ulke: d.ulke || null, p_alim: d.alim === '' ? null : d.alim === '1', p_sayfa: d.sayfa }); }
      catch { sonuc.replaceChildren(bilgi('Şirketler şu an yüklenemedi. Biraz sonra yenile.', 'err')); return; }
      if (!r.liste.length) { sonuc.replaceChildren(bilgi(d.ara || d.ulke || d.alim ? 'Bu süzgece uyan şirket yok.' : 'Henüz şirket yok. İlk şirketi sen kur.')); return; }
      sonuc.replaceChildren(tablo(['Şirket', 'Ülke', 'Üye', 'Alım'], r.liste.map((c) => {
        const a = bag('', `/sefer/sirket/?s=${encodeURIComponent(c.slug)}`, 'ft-sirket'); a.append(logoEl(c, 36), el('b', '', c.ad));
        return [a, ulkeAd(c.ulke), sayi(c.uye), alimRozet(c.alim_modu)];
      }), 'Şirketler'), sayfalama(d.sayfa, 20, r.toplam, (s) => { d.sayfa = s; yukle(); kok.scrollIntoView({ behavior: 'smooth' }); }));
    }
    let bekle; ara.addEventListener('input', () => { clearTimeout(bekle); bekle = setTimeout(() => { d.ara = ara.value.trim(); d.sayfa = 0; yukle(); }, 300); });
    ulke.onchange = () => { d.ulke = ulke.value; d.sayfa = 0; yukle(); }; alim.onchange = () => { d.alim = alim.value; d.sayfa = 0; yukle(); };
    form.onsubmit = (e) => { e.preventDefault(); d.ara = ara.value.trim(); d.sayfa = 0; yukle(); };
    yukle();
  }

  // ================================================================ ŞİRKET OLUŞTUR
  async function sirketOlustur() {
    kok.replaceChildren(bas('Şirket Oluştur', 'Kendi sanal şirketini kur. Kuran kişi şirketin sahibi olur.'));
    if (!await oturum()) { kok.append(girisKutu('Şirket kurmak için ARC hesabınla giriş yap. Giriş yapınca bu sayfaya dönersin.')); return; }
    const ben = await rpc('fleet_benim').catch(() => null);
    if (ben?.sirket) {
      const k = el('div', 'kutu ft-kutu'); k.append(el('p', '', `Şu an ${ben.sirket.ad} şirketinde ${ROL[ben.sirket.rol]} olarak varsın. Yeni şirket kurmak için önce oradan ayrılmalısın${ben.sirket.rol === 'sahip' ? ' (sahip önce sahipliği devreder)' : ''}.`),
        bag('Şirketine git', `/sefer/sirket/?s=${encodeURIComponent(ben.sirket.slug)}`, 'btn btn-ikinci btn-kucuk'));
      kok.append(k); return;
    }
    const f = el('form', 'kutu ft-form');
    const [lad, ad] = giris('Şirket adı', { ozellik: { required: true, minLength: 3, maxLength: 40, autocomplete: 'off' }, ipucu: '3-40 karakter. Sonradan değiştirilemez.' });
    const [lu, ulke] = secim('Ülke', ulkeSecenek('Ülke seç'), ben?.ulke || 'TR'); ulke.required = true;
    const [ll, logo, onizle, logoMsg] = logoAlani(null);
    const [lt, tanitim] = giris('Tanıtım', { cok: true, ozellik: { maxLength: 2000, rows: 4, placeholder: 'Şirketin ne yapar, kimleri arıyor?' } });
    const [lk, kurallar] = giris('Kurallar', { cok: true, ozellik: { maxLength: 2000, rows: 4, placeholder: 'Örn. haftada en az 3 teslim, hız sınırına uy.' } });
    const msg = mesajAlan(); const gonder = dugme('Şirketi kur', 'btn btn-ana', 'submit');
    f.append(lad, lu, ll, lt, lk, gonder, msg); kok.append(f);
    f.onsubmit = async (e) => {
      e.preventDefault(); gonder.disabled = true; yaz(msg, 'Şirket kuruluyor…');
      try {
        const r = await rpc('fleet_sirket_olustur', { p_ad: ad.value, p_ulke: ulke.value, p_logo: logo.deger || null, p_tanitim: tanitim.value, p_kurallar: kurallar.value });
        if (r.status === 'ok') { location.href = `/sefer/sirket/?s=${encodeURIComponent(r.slug)}#davetler`; return; }
        yaz(msg, durumYazi(r), 'err');
      } catch (err) { yaz(msg, hataYazi(err), 'err'); }
      gonder.disabled = false;
    };
    void onizle; void logoMsg;
  }
  // Logo seç / önizle / kaldır (değer input.deger'de: data URL, '' = kaldır, undefined = dokunma)
  function logoAlani(mevcut) {
    const l = el('div', 'ft-alan ft-gorsel'); l.append(el('span', '', 'Logo'));
    const sira = el('div', 'ft-gorsel-sira'); const on = logoEl(mevcut ? { logo: mevcut, ad: '?' } : { ad: '+' }, 64);
    const dosya = el('input'); dosya.type = 'file'; dosya.accept = 'image/png,image/jpeg,image/webp'; dosya.className = 'ft-gizli-dosya'; dosya.id = `logo-${Math.random().toString(36).slice(2)}`;
    const sec = el('label', 'btn btn-ikinci btn-kucuk', mevcut ? 'Değiştir' : 'Logo seç'); sec.htmlFor = dosya.id;
    const kaldir = dugme('Kaldır'); kaldir.hidden = !mevcut;
    const msg = el('small', 'mute', 'PNG, JPG ya da WebP. Kare görsel en iyisi; 120 KB altına küçültülür.');
    const deger = { deger: undefined };
    dosya.onchange = async () => {
      try { const g = await gorselHazirla(dosya.files[0], { azami: 120 * 1024, en: 256, boy: 256 }); deger.deger = g.url; on.replaceChildren(); const i = el('img'); i.alt = 'Logo önizlemesi'; i.src = g.url; on.append(i);
        msg.textContent = `Önizleme · ${Math.ceil(g.bayt / 1024)} KB. Kaydedince görünür.`; kaldir.hidden = false; }
      catch (e) { msg.textContent = e.message; } dosya.value = '';
    };
    kaldir.onclick = () => { deger.deger = ''; on.replaceChildren(); on.textContent = '+'; kaldir.hidden = true; msg.textContent = 'Logo kaldırılacak. Kaydedince uygulanır.'; };
    sira.append(on, dosya, sec, kaldir); l.append(sira, msg);
    return [l, deger, on, msg];
  }

  // ================================================================ ŞİRKET PROFİLİ + PANEL
  async function sirket() {
    const slug = sorgu().get('s');
    if (!slug) { kok.replaceChildren(bas('Şirket bulunamadı'), bag('Şirket listesine dön', '/sefer/sirketler/', 'btn btn-ikinci btn-kucuk')); return; }
    const ss = await oturum();
    let d, ben = null;
    try { [d, ben] = await Promise.all([rpc('fleet_sirket', { p_slug: slug }), ss ? rpc('fleet_benim').catch(() => null) : null]); }
    catch { kok.replaceChildren(bilgi('Şirket şu an yüklenemedi. Biraz sonra yenile.', 'err')); return; }
    if (d.status !== 'ok') { kok.replaceChildren(bas('Şirket bulunamadı', 'Bu adres yanlış ya da şirket kaldırılmış.'), bag('Şirket listesine dön', '/sefer/sirketler/', 'btn btn-ikinci btn-kucuk')); return; }
    const c = d.sirket, b = d.benim, rol = b?.rol, yetkili = rol === 'sahip' || rol === 'yonetici';
    document.title = `${c.ad} · ARC`;
    const ust = el('header', 'ft-sirket-bas');
    const kim = el('div', 'ft-sirket-kim'); const ad = el('div'); ad.append(el('h1', '', c.ad));
    const meta = el('p', 'ft-meta'); meta.append(el('span', '', ulkeAd(c.ulke)), el('span', '', `${sayi(c.uye)} üye`), alimRozet(c.alim_modu), el('span', 'mute', `Kuruluş ${tarih(c.olusturma, false)}`));
    ad.append(meta); kim.append(logoEl(c, 76), ad);
    ust.append(kim, katilimAlani(c, b, ben)); kok.replaceChildren(ust);
    if (await adminMi()) {
      const gz = dugme('Şirketi listeden kaldır', 'btn btn-tehlike-ince btn-kucuk');
      gz.onclick = async () => { if (!await onay('Şirket gizlensin mi?', ['Şirket listeden ve sayfasından kalkar; veriler silinmez. Geri almak için Yönetim › Şirket bölümünde "Göster"i kullan.'], { evet: 'Gizle', tehlike: true })) return;
        const r = await rpc('admin_islem', { p_islem: 'sirket_gizle', p_id: c.slug }).catch(() => null); if (r?.status === 'ok') location.href = '/sefer/sirketler/'; else alert(durumYazi(r)); };
      ust.append(gz);
    }
    const liste = [['genel', 'Genel'], ['uyeler', `Üyeler (${d.uyeler.length})`]];
    if (yetkili) liste.push(['basvurular', 'Başvurular'], ['davetler', 'Davetler'], ['harita', 'Canlı Harita'], ['ayarlar', 'Ayarlar']);
    const s = sekmeler(liste, 'genel', (a, g) => ({ genel: genel, uyeler: uyeler, basvurular: basvurular, davetler: davetler, harita: canliHarita, ayarlar: ayarlar })[a](g));
    kok.append(s.n, s.govde); s.sec(location.hash.slice(1), true);
    window.addEventListener('hashchange', () => s.sec(location.hash.slice(1), true));
    const yenile = () => location.reload();

    function genel(g) {
      const ist = d.istatistik || {};
      const oz = el('section', 'sf-ozet'); oz.setAttribute('aria-label', 'Şirket özeti');
      for (const [y, v, sn] of [['Doğrulanmış teslim', sayi(ist.teslim)], ['Puanlanan km', sayi(ist.km, 1)], ['Bu ay km', sayi(ist.ay_km, 1)], ['Geçersiz yük', sayi(ist.gecersiz), 'err']]) {
        const k = el('div', `sf-sayac ${sn || ''}`); k.append(el('b', 'say', v), el('span', '', y)); oz.append(k);
      }
      const ikili = el('div', 'ft-ikili');
      const t = el('section', 'kutu ft-kutu'); t.append(el('h2', '', 'Tanıtım'), el('p', 'ft-metin', c.tanitim || 'Şirket henüz tanıtım yazmadı.'));
      const k = el('section', 'kutu ft-kutu'); k.append(el('h2', '', 'Kurallar'), el('p', 'ft-metin', c.kurallar || 'Kural yazılmamış.'));
      ikili.append(t, k); g.append(oz, ikili, el('p', 'mute ft-not', 'Şirkete yazılan km, seferin açıldığı andaki şirkete gider; üye ayrılsa da geçmiş seferler burada kalır.'));
    }

    function uyeler(g) {
      if (!d.uyeler.length) { g.append(bilgi('Henüz üye yok.')); return; }
      const satir = d.uyeler.map((u) => {
        const eylem = el('div', 'ft-sira ft-sag');
        const benMi = ben && u.sid === ben.sid;
        if (rol === 'sahip' && !benMi && u.rol !== 'sahip') {
          const [, rs] = secim('', [['surucu', 'Şoför'], ['yonetici', 'Yönetici']], u.rol); rs.setAttribute('aria-label', `${u.ad} rolü`);
          rs.onchange = async () => { rs.disabled = true; const r = await rpc('fleet_uye', { p_slug: c.slug, p_sid: u.sid, p_rol: rs.value }).catch(() => null);
            if (r?.status !== 'ok') { rs.value = u.rol; alert(durumYazi(r)); } else u.rol = rs.value; rs.disabled = false; };
          const devret = dugme('Sahipliği devret'); devret.onclick = async () => {
            if (!await onay('Sahipliği devret?', [`${u.ad} şirketin yeni sahibi olur. Sen Yönetici olursun ve bunu geri alamazsın; geri almak için yeni sahibin devretmesi gerekir.`], { evet: 'Devret', tehlike: true })) return;
            const r = await rpc('fleet_sahiplik_devret', { p_slug: c.slug, p_sid: u.sid }).catch(() => null); if (r?.status === 'ok') yenile(); else alert(durumYazi(r)); };
          eylem.append(rs, devret);
        }
        if (!benMi && u.rol !== 'sahip' && (rol === 'sahip' || (rol === 'yonetici' && u.rol === 'surucu'))) {
          const cik = dugme('Çıkar', 'btn btn-tehlike-ince btn-kucuk'); cik.onclick = async () => {
            if (!await onay('Üyeyi çıkar?', [`${u.ad} şirketten çıkarılır. Geçmiş seferleri şirkette kalır.`], { evet: 'Çıkar', tehlike: true })) return;
            const r = await rpc('fleet_uye', { p_slug: c.slug, p_sid: u.sid, p_rol: 'cikar' }).catch(() => null); if (r?.status === 'ok') yenile(); else alert(durumYazi(r)); };
          eylem.append(cik);
        }
        return [kisiEl({ sid: u.sid, ad: u.ad, avatar: u.avatar, simge: u.simge }, { rozet: false }), rolRozet(u.rol), durumEl(u.durum),
          u.gizli ? el('span', 'mute', 'Gizli profil') : `${sayi(u.km, 1)} km`, tarih(u.katilma, false), eylem];
      });
      g.append(tablo(['Üye', 'Rol', 'Durum', 'Şirkete km', 'Katılma', ''], satir, 'Üyeler'));
      if (rol === 'sahip') g.append(el('p', 'mute ft-not', 'Yönetici başvuruları ve sürücüleri yönetir; Yönetici rolünü ve sahiplik devrini yalnız sahip verir.'));
    }

    async function basvurular(g) {
      g.append(yukleniyor());
      const r = await rpc('fleet_basvurular', { p_slug: c.slug }).catch(() => null);
      g.replaceChildren();
      if (r?.status !== 'ok') { g.append(bilgi(durumYazi(r), 'err')); return; }
      g.append(el('p', 'mute ft-not', c.alim_modu === 'basvuru' ? 'Alım modu: Başvurulu. Onaylanan kişi Şoför olur.' : `Alım modu: ${ALIM[c.alim_modu][0]}. Bekleyen başvurular yine burada.`));
      if (!r.liste.length) { g.append(bilgi('Bekleyen başvuru yok.')); return; }
      const ul = el('ul', 'ft-kartlar');
      for (const x of r.liste) {
        const li = el('li', 'kutu ft-basvuru'); const ust_ = el('div', 'ft-satir'); ust_.append(kisiEl(x.kisi), el('span', 'mute', `${sayi(x.teslim)} teslim · ${sayi(x.km, 1)} km · ${once(x.tarih)}`));
        li.append(ust_); if (x.mesaj) li.append(el('p', 'ft-metin', x.mesaj));
        const sira = el('div', 'ft-sira'); const ok = dugme('Onayla', 'btn btn-ana btn-kucuk'); const red = dugme('Reddet'); const msg = mesajAlan();
        const karar = async (v) => { ok.disabled = red.disabled = true; const s_ = await rpc('fleet_basvuru_karar', { p_id: x.id, p_onay: v }).catch(() => null);
          if (s_?.status === 'ok') { li.replaceChildren(el('p', 'mute', v ? `${x.kisi?.ad || 'Başvuran'} Şoför olarak katıldı.` : 'Başvuru reddedildi.')); return; }
          yaz(msg, durumYazi(s_), 'err'); ok.disabled = red.disabled = false; };
        ok.onclick = () => karar(true); red.onclick = () => karar(false);
        sira.append(ok, red); li.append(sira, msg); ul.append(li);
      }
      g.append(ul);
    }

    async function davetler(g) {
      if (rol === 'sahip') {
        const linkK = el('section', 'kutu ft-kutu'); linkK.append(el('h2', '', 'Davet linki'), el('p', 'mute', 'Linki alan kişi Şoför olarak katılır. Kapalı alımda da çalışır. 30 gün geçerli; istediğin an iptal edebilirsin.'));
        const olus = dugme('Davet Linki Oluştur', 'btn btn-ana btn-kucuk'); const lmsg = mesajAlan(); const lsonuc = el('div');
        olus.onclick = async () => { olus.disabled = true; const r = await rpc('fleet_davet_olustur', { p_slug: c.slug }).catch(() => null);
          olus.disabled = false; if (r?.status !== 'ok') { yaz(lmsg, durumYazi(r), 'err'); return; }
          lsonuc.replaceChildren(linkSatiri(r.kod)); yaz(lmsg, 'Link hazır. Kopyalayıp paylaşabilirsin.', 'ok'); listeYukle(); };
        linkK.append(olus, lsonuc, lmsg);
        const kisiK = el('section', 'kutu ft-kutu'); kisiK.append(el('h2', '', 'Arkadaşını davet et'), el('p', 'mute', 'ARC kullanıcı adıyla ara. Davet yalnız o hesaba gider; seçtiğin rol kabul edince uygulanır.'));
        const [la, ara] = giris('ARC kullanıcı adı', { tur: 'search', ozellik: { placeholder: 'En az 3 harf', autocomplete: 'off' } });
        const [lr, rolSec] = secim('Rol', [['surucu', 'Şoför'], ['yonetici', 'Yönetici']], 'surucu');
        const ar = el('div', 'ft-suz'); ar.append(la, lr); const sonuc = el('ul', 'ft-kisi-sonuc'); const kmsg = mesajAlan();
        let bekle; ara.addEventListener('input', () => { clearTimeout(bekle); bekle = setTimeout(async () => {
          const v = ara.value.trim(); if (v.length < 3) { sonuc.replaceChildren(); return; }
          const r = await rpc('fleet_kisi_ara', { p_ara: v }).catch(() => null);
          if (r?.status !== 'ok') { yaz(kmsg, durumYazi(r), 'err'); return; }
          sonuc.replaceChildren(...(r.liste.length ? r.liste.map((k) => { const li = el('li'); const dv = dugme('Davet et', 'btn btn-ana btn-kucuk');
            dv.onclick = async () => { dv.disabled = true; const s_ = await rpc('fleet_davet_olustur', { p_slug: c.slug, p_sid: k.sid, p_rol: rolSec.value }).catch(() => null);
              if (s_?.status === 'ok') { dv.textContent = 'Davet gönderildi'; yaz(kmsg, `${k.ad} ${ROL[rolSec.value]} olarak davet edildi. Profilindeki "Davetlerim"de görür.`, 'ok'); listeYukle(); }
              else { dv.disabled = false; yaz(kmsg, durumYazi(s_), 'err'); } };
            li.append(kisiEl(k), dv); return li; }) : [el('li', 'mute', 'Bu adla başlayan kullanıcı yok.')]));
        }, 350); });
        kisiK.append(ar, sonuc, kmsg);
        g.append(el('div', 'ft-ikili'));
        g.lastChild.append(linkK, kisiK);
      } else g.append(el('p', 'mute ft-not', 'Davet linkini ve kişiye özel daveti yalnız şirket sahibi oluşturur. Açık davetleri burada görebilirsin.'));
      const ac = el('section', 'ft-davet-liste'); ac.append(el('h2', 'ft-h2', 'Açık davetler')); const kutu = el('div'); ac.append(kutu); g.append(ac);
      async function listeYukle() {
        kutu.replaceChildren(yukleniyor());
        const r = await rpc('fleet_davetler', { p_slug: c.slug }).catch(() => null);
        if (r?.status !== 'ok') { kutu.replaceChildren(bilgi(durumYazi(r), 'err')); return; }
        if (!r.liste.length) { kutu.replaceChildren(bilgi('Açık davet yok.')); return; }
        kutu.replaceChildren(tablo(['Davet', 'Rol', 'Kullanım', 'Bitiş', ''], r.liste.map((x) => {
          const kim_ = x.link ? linkSatiri(x.kod, true) : kisiEl(x.kisi);
          const ip = rol === 'sahip' ? dugme('İptal et', 'btn btn-tehlike-ince btn-kucuk') : el('span');
          if (rol === 'sahip') ip.onclick = async () => { if (!await onay('Daveti iptal et?', [x.link ? 'Bu link artık çalışmaz.' : 'Kişi bu daveti artık kabul edemez.'], { evet: 'İptal et', tehlike: true })) return;
            const s_ = await rpc('fleet_davet_iptal', { p_id: x.id }).catch(() => null); if (s_?.status === 'ok') listeYukle(); else alert(durumYazi(s_)); };
          return [kim_, rolRozet(x.rol), x.link ? `${sayi(x.kullanim)} kişi` : 'Kişiye özel', tarih(x.bitis, false), ip];
        }), 'Açık davetler'));
      }
      listeYukle();
    }

    async function canliHarita(g) {
      const ikili = el('div', 'ft-harita-ikili'); const yan = el('aside', 'ft-h-yan'); const hk = el('div'); ikili.append(yan, hk); g.append(ikili);
      const h = harita(hk, { etiket: `${c.ad} sürücüleri canlı harita`, yukseklik: '520px' }); h.sehirKatmani();
      const bilgiK = el('div', 'kutu ft-kutu ft-surucu-bilgi'); g.append(bilgiK);
      let secili = null, ilk = true, veri = null;
      async function yukle() {
        const r = await rpc('fleet_sirket_harita', { p_slug: c.slug }).catch(() => null);
        if (r?.status !== 'ok') { yan.replaceChildren(bilgi(durumYazi(r), 'err')); return; }
        veri = r; const simdi = zamanMs(r.zaman) || Date.now();
        yan.replaceChildren(el('h2', 'ft-h2', 'Sürücü seç'));
        const ul = el('ul', 'ft-h-liste');
        h.temizle();
        for (const x of r.suruculer) {
          const li = el('li'); const b_ = dugme('', 'ft-h-surucu'); b_.setAttribute('aria-pressed', String(secili === x.kisi?.sid));
          b_.append(avatarEl(x.kisi, 28), el('span', 'ad', x.ad), durumEl(x.canli?.durum)); b_.onclick = () => { secili = x.kisi?.sid; yukle(); }; li.append(b_); ul.append(li);
          const k = x.canli?.konum;
          if (k) { const taze = simdi - zamanMs(k.zaman) < 90000; h.isaret(k.x, k.z, { sinif: `${x.canli.durum} ${taze ? '' : 'eski'} ${secili === x.kisi?.sid ? 'secili' : ''}`, etiket: x.ad, baslik: `${x.ad} · son konum ${saatYaz(k.zaman)}` }); }
        }
        if (!r.suruculer.length) ul.append(el('li', 'mute', 'Üye yok.'));
        yan.append(ul);
        const konumlu = r.suruculer.filter((x) => x.canli?.konum);
        h.not(konumlu.length ? '' : 'Henüz konum bilgisi yok. Sürücüler ARC Fleet açıkken oyuna girince görünür.');
        if (ilk) { ilk = false; const s_ = r.suruculer.find((x) => x.kisi?.sid === secili && x.canli?.konum); s_ ? h.sigdir([[s_.canli.konum.x, s_.canli.konum.z]]) : h.sigdir(); }
        ayrinti();
      }
      function ayrinti() {
        const x = veri?.suruculer.find((y) => y.kisi?.sid === secili);
        bilgiK.replaceChildren();
        if (!x) { bilgiK.append(el('p', 'mute', 'Ayrıntı için listeden bir sürücü seç.')); return; }
        const ust_ = el('div', 'ft-satir'); ust_.append(kisiEl(x.kisi), durumEl(x.canli?.durum)); bilgiK.append(ust_);
        if (x.canli?.konum_kapali) { bilgiK.append(bilgi('Bu sürücü konumunu şirketle paylaşmıyor; yalnız durumu görünür.')); return; }
        const dl = el('dl', 'sf-d-izgara'); const is_ = x.canli?.is; const k = x.canli?.konum;
        const ekle = (y, v) => { const dv = el('div'); dv.append(el('dt', '', y), el('dd', '', v)); dl.append(dv); };
        ekle('Mevcut iş', is_ ? `${is_.yuk || 'Yük'} · ${is_.nereden || '?'} → ${is_.nereye || '?'}` : 'İş yok');
        if (is_) ekle('Mesafe', `${sayi(is_.km, 1)} / ${sayi(is_.planlanan_km)} km`);
        ekle('Son konum güncellemesi', k ? `${saatYaz(k.zaman)} · ${once(k.zaman)}` : 'Konum yok');
        ekle('Son görülme', x.canli?.son_gorulme ? once(x.canli.son_gorulme) : '—');
        bilgiK.append(dl);
        if (k && Date.now() - zamanMs(k.zaman) > 90000) bilgiK.append(bilgi(`Yeni konum gelmiyor. Haritada ${saatYaz(k.zaman)} saatindeki son bilinen konum gösteriliyor.`, 'uyari'));
        if (is_?.sefer_id) bilgiK.append(bag('Sefer ayrıntısı', `/sefer/?id=${encodeURIComponent(is_.sefer_id)}`, 'btn btn-ikinci btn-kucuk'));
      }
      await yukle();
      const z = setInterval(() => { if (!document.contains(hk)) { clearInterval(z); return; } if (!document.hidden) yukle(); }, 20000);
    }

    function ayarlar(g) {
      const f = el('form', 'kutu ft-form');
      const alan = el('fieldset', 'ft-alan ft-secenek'); alan.append(el('legend', '', 'Alım modu'));
      for (const [v, y, a] of [['acik', 'Açık', 'Giriş yapan herkes "Şirkete Katıl" ile direkt Şoför olur.'], ['basvuru', 'Başvurulu', 'Kişi başvurur; sahip ya da yönetici onaylar.'], ['kapali', 'Kapalı', 'Yalnız sahibin verdiği geçerli davetle katılınır.']]) {
        const l = el('label', 'ft-radyo'); const r = el('input'); r.type = 'radio'; r.name = 'alim'; r.value = v; r.checked = c.alim_modu === v;
        const m = el('span'); m.append(el('b', '', y), el('small', 'mute', a)); l.append(r, m); alan.append(l);
      }
      const [lu, ulke] = secim('Ülke', ulkeSecenek('Ülke seç'), c.ulke || '');
      const [ll, logo] = logoAlani(c.logo);
      const [lt, tanitim] = giris('Tanıtım', { cok: true, deger: c.tanitim, ozellik: { maxLength: 2000, rows: 5 } });
      const [lk, kurallar] = giris('Kurallar', { cok: true, deger: c.kurallar, ozellik: { maxLength: 2000, rows: 5 } });
      const msg = mesajAlan(); const kaydet = dugme('Kaydet', 'btn btn-ana', 'submit');
      f.append(alan, lu, ll, lt, lk, kaydet, msg); g.append(f);
      f.onsubmit = async (e) => {
        e.preventDefault(); kaydet.disabled = true; yaz(msg, 'Kaydediliyor…');
        try {
          const r = await rpc('fleet_sirket_guncelle', { p_slug: c.slug, p_alim: f.alim.value, p_tanitim: tanitim.value, p_kurallar: kurallar.value, p_ulke: ulke.value || null,
            p_logo: logo.deger || null, p_logo_sil: logo.deger === '' });
          if (r.status === 'ok') { yaz(msg, 'Kaydedildi.', 'ok'); setTimeout(yenile, 600); } else yaz(msg, durumYazi(r), 'err');
        } catch (err) { yaz(msg, hataYazi(err), 'err'); }
        kaydet.disabled = false;
      };
    }
  }
  const linkSatiri = (kod, kisa = false) => {
    const url = `${SITE}/d/?k=${kod}`;
    const s = el('div', 'ft-link'); const i = el('input'); i.readOnly = true; i.value = url; i.setAttribute('aria-label', 'Davet linki'); i.onfocus = () => i.select();
    const k = dugme('Kopyala'); k.onclick = () => kopyala(url, k); s.append(i, k); if (kisa) s.classList.add('kisa'); return s;
  };
  // Profil üstündeki katıl / başvur / ayrıl alanı
  function katilimAlani(c, b, ben) {
    const k = el('div', 'ft-katil'); const msg = mesajAlan();
    if (!b) {
      const y = c.alim_modu === 'acik' ? 'Şirkete Katıl' : c.alim_modu === 'basvuru' ? 'Başvur' : null;
      if (y) k.append(bag(y, girisUrl(), 'btn btn-ana btn-kucuk'));
      k.append(el('span', 'mute', c.alim_modu === 'kapali' ? 'Bu şirkete yalnız davetle katılınır.' : 'Katılmak için ARC hesabınla giriş yap.'));
      return k;
    }
    if (b.rol) {
      k.append(el('span', 'ft-uyesin', `Üyesin · ${ROL[b.rol]}`));
      const ayril = dugme('Şirketten ayrıl', 'btn btn-tehlike-ince btn-kucuk');
      ayril.onclick = async () => {
        if (b.rol === 'sahip') { await onay('Önce sahipliği devret', ['Şirket sahibi ayrılamaz. Üyeler sekmesinden başka bir üyeye sahipliği devret, sonra ayrıl.'], { evet: 'Tamam' }); return; }
        if (!await onay('Şirketten ayrıl?', [`${c.ad} üyeliğin hemen biter.`, 'Geçmiş seferlerin bu şirkette kalır.'], { evet: 'Ayrıl', tehlike: true })) return;
        const r = await rpc('fleet_uye', { p_slug: c.slug, p_sid: ben?.sid, p_rol: 'cikar' }).catch(() => null);
        if (r?.status === 'ok') location.reload(); else yaz(msg, durumYazi(r), 'err');
      };
      k.append(ayril, msg); return k;
    }
    if (b.davet) { k.append(bag('Davetin var · Görüntüle', `/d/?k=${encodeURIComponent(b.davet)}`, 'btn btn-ana btn-kucuk')); }
    if (b.basvuru?.durum === 'bekliyor') {
      const geri = dugme('Başvuruyu geri çek');
      geri.onclick = async () => { const r = await rpc('fleet_basvuru_iptal', { p_id: b.basvuru.id }).catch(() => null); if (r?.status === 'ok') location.reload(); else yaz(msg, durumYazi(r), 'err'); };
      k.append(el('span', 'ft-uyesin bekle', `Başvurun değerlendirmede · ${once(b.basvuru.tarih)}`), geri, msg); return k;
    }
    if (b.basvuru?.durum === 'red') k.append(el('span', 'mute', 'Önceki başvurun reddedildi; yeniden başvurabilirsin.'));
    const katil = async (gecis = false) => {
      const r = await rpc('fleet_katil', { p_slug: c.slug, p_gecis: gecis }).catch((e) => ({ status: 'hata', e }));
      if (r.status === 'ok') { location.reload(); return; }
      const s_ = await katilimHatasi(r, katil); if (s_) yaz(msg, s_.status === 'hata' ? hataYazi(s_.e) : durumYazi(s_), 'err');
    };
    if (c.alim_modu === 'acik') { const kb = dugme('Şirkete Katıl', 'btn btn-ana btn-kucuk'); kb.onclick = () => katil(false); k.append(kb); }
    else if (c.alim_modu === 'basvuru') {
      const bb = dugme('Başvur', 'btn btn-ana btn-kucuk');
      bb.onclick = async () => {
        const f = el('form', 'ft-basvur'); const [lm, mt] = giris('Kısa mesaj (isteğe bağlı)', { cok: true, ozellik: { maxLength: 500, rows: 3, placeholder: 'Neden katılmak istiyorsun?' } });
        const g = dugme('Başvuruyu gönder', 'btn btn-ana btn-kucuk', 'submit'); f.append(lm, g); bb.replaceWith(f); mt.focus();
        const gonder = async (gecis) => {
          const r = await rpc('fleet_basvur', { p_slug: c.slug, p_mesaj: mt.value, p_gecis: gecis }).catch((e) => ({ status: 'hata', e }));
          if (r.status === 'ok') { location.reload(); return; } if (r.status === 'direkt_katil') return katil(gecis);
          const s_ = await katilimHatasi(r, gonder); if (s_) yaz(msg, s_.status === 'hata' ? hataYazi(s_.e) : durumYazi(s_), 'err');
        };
        f.onsubmit = (e) => { e.preventDefault(); gonder(false); };
      };
      k.append(bb);
    } else if (!b.davet) k.append(el('span', 'mute', 'Bu şirket yalnız davetle üye alıyor.'));
    if (b.mevcut && !b.rol) k.append(el('small', 'mute', `Şu an ${b.mevcut.ad} şirketindesin; katılırsan oradaki üyeliğin biter.`));
    k.append(msg); return k;
  }

  // ================================================================ SÜRÜCÜLER
  async function suruculer() {
    const q = sorgu(); const d = { ara: q.get('ara') || '', ulke: q.get('ulke') || '', rol: q.get('rol') || '', sayfa: +q.get('sayfa') || 0 };
    kok.replaceChildren(bas('Sürücüler', 'ARC Fleet sürücüleri. Seferlerini gizli tutanların sayıları görünmez.'));
    const form = el('form', 'ft-suz'); form.setAttribute('role', 'search');
    const [la, ara] = giris('Ara', { tur: 'search', deger: d.ara, ozellik: { placeholder: 'Sürücü adı', autocomplete: 'off' } });
    const [lu, ulke] = secim('Ülke', ulkeSecenek('Tüm ülkeler'), d.ulke);
    const [lr, rol] = secim('Rol', [['', 'Tümü'], ['sahip', 'Şirket sahibi'], ['yonetici', 'Yönetici'], ['surucu', 'Şoför']], d.rol);
    form.append(la, lu, lr); const sonuc = el('div', 'ft-sonuc'); kok.append(form, sonuc);
    async function yukle() {
      sorguYaz(d); sonuc.replaceChildren(yukleniyor('Sürücüler yükleniyor…'));
      let r; try { r = await rpc('fleet_surucu_liste', { p_ara: d.ara || null, p_ulke: d.ulke || null, p_rol: d.rol || null, p_sayfa: d.sayfa }); }
      catch { sonuc.replaceChildren(bilgi('Sürücüler şu an yüklenemedi. Biraz sonra yenile.', 'err')); return; }
      if (!r.liste.length) { sonuc.replaceChildren(bilgi('Bu süzgece uyan sürücü yok.')); return; }
      sonuc.replaceChildren(tablo(['Sürücü', 'Durum', 'Şirket', 'Ülke', 'Teslim', 'Puanlanan km'], r.liste.map((s) => {
        const sir = s.sirket ? bag(`${s.sirket.ad}`, `/sefer/sirket/?s=${encodeURIComponent(s.sirket.slug)}`, 'bag') : el('span', 'mute', 'Şirketsiz');
        const sk = el('span', 'ft-sir-hucre'); sk.append(sir); if (s.rol) sk.append(rolRozet(s.rol));
        const kilit = () => el('span', 'ft-kilit', 'Gizli');
        return [kisiEl({ sid: s.sid, ad: s.ad, avatar: s.avatar, simge: s.simge }, { rozet: false }), durumEl(s.durum), sk, ulkeAd(s.ulke),
          s.gizli ? kilit() : sayi(s.teslim), s.gizli ? kilit() : `${sayi(s.km, 1)} km`];
      }), 'Sürücüler'), sayfalama(d.sayfa, 24, r.toplam, (s) => { d.sayfa = s; yukle(); kok.scrollIntoView({ behavior: 'smooth' }); }));
    }
    let bekle; ara.addEventListener('input', () => { clearTimeout(bekle); bekle = setTimeout(() => { d.ara = ara.value.trim(); d.sayfa = 0; yukle(); }, 300); });
    ulke.onchange = () => { d.ulke = ulke.value; d.sayfa = 0; yukle(); }; rol.onchange = () => { d.rol = rol.value; d.sayfa = 0; yukle(); };
    form.onsubmit = (e) => { e.preventDefault(); };
    yukle();
  }

  // ================================================================ SÜRÜCÜ PROFİLİ
  async function surucu() {
    const sid = sorgu().get('id');
    let d; try { d = sid ? await rpc('fleet_surucu', { p_sid: sid }) : { status: 'not_found' }; } catch { kok.replaceChildren(bilgi('Profil şu an yüklenemedi.', 'err')); return; }
    if (d.status !== 'ok') { kok.replaceChildren(bas('Sürücü bulunamadı'), bag('Sürücülere dön', '/sefer/suruculer/', 'btn btn-ikinci btn-kucuk')); return; }
    document.title = `${d.ad} · ARC`;
    const kapak = el('div', 'ft-kapak'); if (guvenliGorsel(d.kapak)) { const i = el('img'); i.alt = ''; i.src = d.kapak; kapak.append(i); }
    const ust = el('header', 'ft-profil-bas');
    const ad = el('div', 'ft-profil-ad'); const h = el('h1'); h.append(el('span', '', d.ad)); const sm = simgeEl(d.simge, 'ft-simge buyuk'); if (sm) h.append(sm);
    const meta = el('p', 'ft-meta');
    meta.append(durumEl(d.canli?.durum));
    if (d.sirket) { const r = bag(`${d.sirket.ad}`, `/sefer/sirket/?s=${encodeURIComponent(d.sirket.slug)}`, 'ft-rozet-sirket'); r.append(el('span', '', ` · ${ROL[d.sirket.rol]}`)); meta.append(r); }
    meta.append(el('span', 'mute', ulkeAd(d.ulke)), el('span', 'mute', `Katılım ${tarih(d.katilma, false)}`));
    ad.append(h, meta);
    ust.append(avatarEl(d, 104), ad);
    if (d.benim) ust.append(bag('Profilini düzenle', '/sefer/profil/', 'btn btn-ikinci btn-kucuk'));
    kok.replaceChildren(kapak, ust);
    if (d.gizli && !d.benim) {
      const k = el('section', 'kutu ft-kilitli'); k.append(el('h2', '', 'Bu profil gizli'), el('p', 'mute', 'Sürücü seferlerini ve istatistiklerini gizli tutuyor. Sefer verisi gösterilmez.'));
      kok.append(k); return;
    }
    if (d.gizli && d.benim) kok.append(bilgi('Profilin gizli: başkaları yalnız adını, durumunu "Gizli" ve kilitli bir sayfa görür.', 'uyari'));
    const ist = d.istatistik || {};
    const oz = el('section', 'sf-ozet'); oz.setAttribute('aria-label', 'Sürücü özeti');
    for (const [y, v, sn] of [['Doğrulanmış teslim', sayi(ist.teslim)], ['Puanlanan km', sayi(ist.km, 1)], ['Toplam sefer', sayi(ist.sefer)], ['Geçersiz yük', sayi(ist.gecersiz), 'err']]) {
      const k = el('div', `sf-sayac ${sn || ''}`); k.append(el('b', 'say', v), el('span', '', y)); oz.append(k);
    }
    kok.append(oz);
    const c = d.canli || {};
    if (c.is || c.konum) {
      const k = el('section', 'kutu ft-kutu'); k.append(el('h2', '', c.durum === 'seferde' ? 'Şu an yolda' : 'Son bilinen durum'));
      if (c.is) k.append(el('p', 'ft-is', `${c.is.yuk || 'Yük'} · ${c.is.nereden || '?'} → ${c.is.nereye || '?'} · ${sayi(c.is.km, 1)} / ${sayi(c.is.planlanan_km)} km`));
      if (c.konum) {
        const hk = el('div'); k.append(hk); const h_ = harita(hk, { etiket: `${d.ad} son konumu`, yukseklik: '320px' }); h_.sehirKatmani();
        const taze = Date.now() - zamanMs(c.konum.zaman) < 90000;
        h_.isaret(c.konum.x, c.konum.z, { sinif: `${c.durum} ${taze ? '' : 'eski'}`, etiket: d.ad }); h_.sigdir([[c.konum.x, c.konum.z]]);
        k.append(el('p', 'mute', `Son konum güncellemesi: ${saatYaz(c.konum.zaman)} · ${once(c.konum.zaman)}${taze ? '' : ' (yeni konum gelmiyor)'}`));
      } else if (c.is) k.append(el('p', 'mute', 'Konum paylaşılmıyor.'));
      kok.append(k);
    }
    const son = el('section', 'ft-son'); son.append(el('h2', 'ft-h2', 'Son seferler')); const ol = el('ol', 'ft-sefer-liste'); son.append(ol); kok.append(son);
    const l = await rpc('sefer_liste', { p_surucu: d.sid }).catch(() => []);
    if (!l.length) ol.append(el('li', 'mute', 'Henüz sefer yok.'));
    for (const s of l.slice(0, 12)) {
      const li = el('li'); const a = bag('', `/sefer/?id=${encodeURIComponent(s.id)}`, 'ft-sefer-satir');
      a.append(el('b', '', `${s.nereden_sehir || '?'} → ${s.nereye_sehir || '?'}`), el('span', 'mute', `${s.yuk || 'Yük'} · ${sayi(s.km, 1)} km`),
        el('span', `sf-rozet ${s.durum === 'delivered' ? 'ok' : s.durum === 'invalid' ? 'err' : 'mute'}`, { delivered: 'Teslim', invalid: 'Geçersiz', cancelled: 'İptal', active: s.canli ? 'Yolda' : 'Çevrimdışı', incomplete: 'Eksik' }[s.durum] || s.durum));
      li.append(a); ol.append(li);
    }
  }

  // ================================================================ SIRALAMALAR
  async function siralama() {
    const q = sorgu(); const d = { tur: q.get('tur') === 'sirket' ? 'sirket' : 'surucu', donem: ['ay', 'yil'].includes(q.get('donem')) ? q.get('donem') : 'tum', sayfa: +q.get('sayfa') || 0 };
    kok.replaceChildren(bas('Sıralamalar', 'Yalnız doğrulanmış teslimler sayılır; geçersiz, iptal ve eksik seferler girmez. Gizli sürücüler sürücü sıralamasında görünmez.'));
    const suz = el('div', 'ft-suz-dugme');
    const grup = (ad, secenek, anahtar) => { const g = el('div', 'suz'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', ad);
      for (const [v, y] of secenek) { const b = dugme(y, ''); b.setAttribute('aria-pressed', String(d[anahtar] === v)); b.onclick = () => { d[anahtar] = v; d.sayfa = 0; [...g.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); yukle(); }; g.append(b); }
      return g; };
    suz.append(grup('Tür', [['surucu', 'Sürücüler'], ['sirket', 'Şirketler']], 'tur'), grup('Dönem', [['tum', 'Tüm zamanlar'], ['yil', 'Bu yıl'], ['ay', 'Bu ay']], 'donem'));
    const sonuc = el('div', 'ft-sonuc'); kok.append(suz, sonuc);
    async function yukle() {
      sorguYaz({ tur: d.tur === 'surucu' ? '' : d.tur, donem: d.donem === 'tum' ? '' : d.donem, sayfa: d.sayfa });
      sonuc.replaceChildren(yukleniyor('Sıralama yükleniyor…'));
      let r; try { r = await rpc('fleet_siralama', { p_tur: d.tur, p_donem: d.donem, p_sayfa: d.sayfa }); } catch { sonuc.replaceChildren(bilgi('Sıralama şu an yüklenemedi.', 'err')); return; }
      if (!r.liste.length) { sonuc.replaceChildren(bilgi('Bu dönemde doğrulanmış teslim yok.')); return; }
      sonuc.replaceChildren(tablo(['Sıra', d.tur === 'surucu' ? 'Sürücü' : 'Şirket', 'Ülke', 'Teslim', 'Puanlanan km'], r.liste.map((x) => {
        const kim = d.tur === 'surucu' ? kisiEl({ sid: x.kim.sid, ad: x.kim.ad, avatar: x.kim.avatar }, { rozet: false })
          : (() => { const a = bag('', `/sefer/sirket/?s=${encodeURIComponent(x.kim.slug)}`, 'ft-sirket'); a.append(logoEl(x.kim, 32), el('b', '', x.kim.ad)); return a; })();
        return [el('span', `ft-sira-no ${x.sira <= 3 ? 'ilk' : ''}`, String(x.sira)), kim, ulkeAd(x.kim.ulke), sayi(x.sefer), `${sayi(x.km, 1)} km`];
      }), 'Sıralama'), sayfalama(d.sayfa, 50, r.toplam, (s) => { d.sayfa = s; yukle(); }));
    }
    yukle();
  }

  // ================================================================ FORUM
  async function forum() {
    kok.replaceChildren(bas('Forum', 'ARC Fleet topluluğu. Okumak herkese açık; yazmak için giriş yap.'), yukleniyor());
    let l; try { l = await rpc('forum_kategoriler'); } catch { kok.lastChild.replaceWith(bilgi('Forum şu an yüklenemedi.', 'err')); return; }
    kok.lastChild.replaceWith(tablo(['Kategori', 'Konu', 'Mesaj', 'Son konu'], l.map((k) => {
      const a = bag('', `/sefer/forum/kategori/?k=${encodeURIComponent(k.slug)}`, 'ft-kat'); a.append(el('b', '', k.ad), el('small', 'mute', k.aciklama));
      const son = k.son ? (() => { const s = el('span', 'ft-son-konu'); s.append(bag(k.son.baslik, `/sefer/forum/konu/?id=${k.son.id}`, 'bag'), el('small', 'mute', once(k.son.tarih))); return s; })() : el('span', 'mute', 'Henüz konu yok');
      return [a, sayi(k.konu), sayi(k.mesaj), son];
    }), 'Forum kategorileri'));
  }
  async function forumKategori() {
    const q = sorgu(); const d = { k: q.get('k') || '', ara: q.get('ara') || '', sayfa: +q.get('sayfa') || 0 };
    const ss = await oturum();
    kok.replaceChildren(yukleniyor());
    const yeni = ss ? dugme('+ Yeni konu', 'btn btn-ana btn-kucuk') : bag('+ Yeni konu', girisUrl(), 'btn btn-ana btn-kucuk');
    const form = el('form', 'ft-suz'); form.setAttribute('role', 'search');
    const [la, ara] = giris('Ara', { tur: 'search', deger: d.ara, ozellik: { placeholder: 'Konu başlığı', autocomplete: 'off' } }); form.append(la);
    const yeniKutu = el('div'); const sonuc = el('div', 'ft-sonuc');
    let ilk = true;
    async function yukle() {
      sorguYaz({ k: d.k, ara: d.ara, sayfa: d.sayfa }); if (!ilk) sonuc.replaceChildren(yukleniyor());
      let r; try { r = await rpc('forum_konular', { p_kategori: d.k, p_ara: d.ara || null, p_sayfa: d.sayfa }); } catch { kok.replaceChildren(bilgi('Konular şu an yüklenemedi.', 'err')); return; }
      if (r.status !== 'ok') { kok.replaceChildren(bas('Kategori bulunamadı'), bag('Foruma dön', '/sefer/forum/', 'btn btn-ikinci btn-kucuk')); return; }
      if (ilk) { ilk = false; document.title = `${r.kategori.ad} · Forum · ARC`; const yol = el('nav', 'ft-yol'); yol.setAttribute('aria-label', 'Konum'); yol.append(bag('Forum', '/sefer/forum/'), el('span', '', ` › ${r.kategori.ad}`));
        kok.replaceChildren(yol, bas(r.kategori.ad, r.kategori.aciklama, yeni), yeniKutu, form, sonuc); }
      if (!r.liste.length) { sonuc.replaceChildren(bilgi(d.ara ? 'Bu aramaya uyan konu yok.' : 'Bu kategoride henüz konu yok. İlk konuyu sen aç.')); return; }
      sonuc.replaceChildren(tablo(['Konu', 'Yanıt', 'Son mesaj'], r.liste.map((t) => {
        const a = el('div', 'ft-konu-hucre'); const bas_ = bag(t.baslik, `/sefer/forum/konu/?id=${t.id}`, 'ft-konu-baslik');
        a.append(bas_); if (t.kilitli) a.append(el('span', 'ft-etiket mute', 'Kilitli')); if (t.gizli) a.append(el('span', 'ft-etiket err', 'Gizlendi'));
        a.append(kisiEl(t.yazar, { boy: 22 }));
        return [a, sayi(t.yanit), once(t.son_mesaj)];
      }), 'Konular'), sayfalama(d.sayfa, 20, r.toplam, (s) => { d.sayfa = s; yukle(); }));
    }
    let bekle; ara.addEventListener('input', () => { clearTimeout(bekle); bekle = setTimeout(() => { d.ara = ara.value.trim(); d.sayfa = 0; yukle(); }, 300); });
    form.onsubmit = (e) => e.preventDefault();
    if (ss) yeni.onclick = () => {
      const f = el('form', 'kutu ft-form'); const [lb, bsl] = giris('Başlık', { ozellik: { required: true, minLength: 4, maxLength: 120 } });
      const [lm, mt] = giris('Mesaj', { cok: true, ozellik: { required: true, maxLength: 5000, rows: 6 } });
      const msg = mesajAlan(); const g = dugme('Konuyu aç', 'btn btn-ana btn-kucuk', 'submit'); const v = dugme('Vazgeç'); const sira = el('div', 'ft-sira'); sira.append(g, v);
      f.append(lb, lm, sira, msg); yeniKutu.replaceChildren(f); bsl.focus(); v.onclick = () => yeniKutu.replaceChildren();
      f.onsubmit = async (e) => { e.preventDefault(); g.disabled = true;
        try { const r = await rpc('forum_konu_ac', { p_kategori: d.k, p_baslik: bsl.value, p_metin: mt.value }); if (r.status === 'ok') { location.href = `/sefer/forum/konu/?id=${r.id}`; return; } yaz(msg, durumYazi(r), 'err'); }
        catch (err) { yaz(msg, hataYazi(err), 'err'); } g.disabled = false; };
    };
    yukle();
  }
  async function forumKonu() {
    const q = sorgu(); const id = +q.get('id'); let sayfa = +q.get('sayfa') || 0;
    const ss = await oturum();
    async function yukle() {
      sorguYaz({ id, sayfa }); kok.replaceChildren(yukleniyor());
      let r; try { r = await rpc('forum_konu', { p_id: id, p_sayfa: sayfa }); } catch { kok.replaceChildren(bilgi('Konu şu an yüklenemedi.', 'err')); return; }
      if (r.status !== 'ok') { kok.replaceChildren(bas('Konu bulunamadı', 'Silinmiş ya da gizlenmiş olabilir.'), bag('Foruma dön', '/sefer/forum/', 'btn btn-ikinci btn-kucuk')); return; }
      const t = r.konu; document.title = `${t.baslik} · Forum · ARC`;
      const yol = el('nav', 'ft-yol'); yol.setAttribute('aria-label', 'Konum'); yol.append(bag('Forum', '/sefer/forum/'), el('span', '', ' › '), bag(t.kategori.ad, `/sefer/forum/kategori/?k=${encodeURIComponent(t.kategori.slug)}`));
      const bas_ = bas(t.baslik, null); const et = el('p', 'ft-meta'); if (t.kilitli) et.append(el('span', 'ft-etiket mute', 'Kilitli')); if (t.gizli) et.append(el('span', 'ft-etiket err', 'Gizlendi')); bas_.firstChild.append(et);
      const adm = await adminMi();
      const kaliciSil = async (islem, kimlik, baslik, sonra) => {
        if (!await onay(baslik, ['Bu işlem geri alınamaz; kayıt veritabanından silinir.'], { evet: 'Kalıcı sil', tehlike: true })) return;
        const s_ = await rpc('admin_islem', { p_islem: islem, p_id: String(kimlik) }).catch(() => null);
        if (s_?.status === 'ok') sonra(); else alert(durumYazi(s_));
      };
      if (r.mod) {
        const m = el('div', 'ft-sira'); const ki = dugme(t.kilitli ? 'Kilidi aç' : 'Kilitle'); const gz = dugme(t.gizli ? 'Konuyu göster' : 'Konuyu gizle', 'btn btn-tehlike-ince btn-kucuk');
        ki.onclick = async () => { await rpc('forum_mod', { p_islem: t.kilitli ? 'konu_ac' : 'konu_kilitle', p_id: t.id }).catch(() => null); yukle(); };
        gz.onclick = async () => { await rpc('forum_mod', { p_islem: t.gizli ? 'konu_goster' : 'konu_gizle', p_id: t.id }).catch(() => null); yukle(); };
        m.append(ki, gz);
        if (adm) { const sl = dugme('Konuyu kalıcı sil', 'btn btn-tehlike-ince btn-kucuk'); sl.onclick = () => kaliciSil('konu_sil', t.id, 'Konu kalıcı silinsin mi?', () => { location.href = `/sefer/forum/kategori/?k=${encodeURIComponent(t.kategori.slug)}`; }); m.append(sl); }
        bas_.append(m);
      }
      const ol = el('ol', 'ft-mesajlar');
      r.mesajlar.forEach((m, i) => {
        const li = el('li', `kutu ft-mesaj ${m.gizli ? 'gizli' : ''}`); const ust = el('div', 'ft-satir');
        const zm = el('span', 'mute', `${tarih(m.tarih)}${m.duzenlenme ? ' · düzenlendi' : ''}`); ust.append(kisiEl(m.yazar), zm); li.append(ust);
        const metin = el('p', 'ft-metin', m.metin == null ? 'Bu mesaj moderatör tarafından gizlendi.' : m.metin); if (m.metin == null) metin.classList.add('mute');
        li.append(metin);
        const eylem = el('div', 'ft-sira');
        if (m.benim && !m.gizli && !t.kilitli && !t.gizli) {
          const dz = dugme('Düzenle'); dz.onclick = () => {
            const f = el('form', 'ft-form'); const ilkMesaj = sayfa === 0 && i === 0 && t.benim;
            const [lb, bsl] = ilkMesaj ? giris('Başlık', { deger: t.baslik, ozellik: { required: true, minLength: 4, maxLength: 120 } }) : [null, null];
            const [lm, mt] = giris('Mesaj', { cok: true, deger: m.metin, ozellik: { required: true, maxLength: 5000, rows: 5 } });
            const msg = mesajAlan(); const kay = dugme('Kaydet', 'btn btn-ana btn-kucuk', 'submit'); const v = dugme('Vazgeç'); const s = el('div', 'ft-sira'); s.append(kay, v);
            if (lb) f.append(lb); f.append(lm, s, msg); metin.replaceWith(f); eylem.hidden = true; v.onclick = () => yukle();
            f.onsubmit = async (e) => { e.preventDefault(); kay.disabled = true;
              const s_ = await rpc('forum_duzenle', { p_mesaj: m.id, p_metin: mt.value, p_baslik: bsl ? bsl.value : null }).catch((err) => ({ status: 'hata', err }));
              if (s_.status === 'ok') { yukle(); return; } yaz(msg, s_.status === 'hata' ? hataYazi(s_.err) : durumYazi(s_), 'err'); kay.disabled = false; };
          };
          eylem.append(dz);
        }
        if (r.mod) { const g = dugme(m.gizli ? 'Göster' : 'Gizle', 'btn btn-tehlike-ince btn-kucuk'); g.onclick = async () => { await rpc('forum_mod', { p_islem: m.gizli ? 'mesaj_goster' : 'mesaj_gizle', p_id: m.id }).catch(() => null); yukle(); }; eylem.append(g); }
        if (adm && !(sayfa === 0 && i === 0)) { const sl = dugme('Kalıcı sil', 'btn btn-tehlike-ince btn-kucuk'); sl.onclick = () => kaliciSil('mesaj_sil', m.id, 'Mesaj kalıcı silinsin mi?', yukle); eylem.append(sl); }
        if (eylem.children.length) li.append(eylem);
        ol.append(li);
      });
      kok.replaceChildren(yol, bas_, ol, sayfalama(sayfa, 30, r.toplam, (s) => { sayfa = s; yukle(); }));
      // yanıt
      if (!ss) { kok.append(girisKutu('Yanıt yazmak için ARC hesabınla giriş yap. Giriş yapınca bu konuya dönersin.')); return; }
      if (t.kilitli && !r.mod) { kok.append(bilgi('Bu konu kilitli; yeni yanıt yazılamaz.')); return; }
      const f = el('form', 'kutu ft-form'); const [lm, mt] = giris('Yanıtın', { cok: true, ozellik: { required: true, maxLength: 5000, rows: 4 } });
      const msg = mesajAlan(); const g = dugme('Yanıtla', 'btn btn-ana btn-kucuk', 'submit'); f.append(lm, g, msg); kok.append(f);
      f.onsubmit = async (e) => { e.preventDefault(); g.disabled = true;
        try { const s_ = await rpc('forum_yanit', { p_konu: t.id, p_metin: mt.value }); if (s_.status === 'ok') { sayfa = Math.floor(r.toplam / 30); yukle(); return; } yaz(msg, durumYazi(s_), 'err'); }
        catch (err) { yaz(msg, hataYazi(err), 'err'); } g.disabled = false; };
    }
    yukle();
  }

  // ================================================================ KONVOYLAR
  const KDURUM = { planli: ['Planlandı', 'lila'], aktif: ['Aktif', 'canli'], bitti: ['Tamamlandı', 'ok'], iptal: ['İptal', 'mute'] };
  const kdurumEl = (d) => { const [y, s] = KDURUM[d] || KDURUM.planli; return el('span', `sf-rozet ${s}`, y); };
  async function konvoylar() {
    const q = sorgu(); const d = { durum: q.get('durum') || '', sayfa: +q.get('sayfa') || 0 };
    const ss = await oturum(); const ben = ss ? await rpc('fleet_benim').catch(() => null) : null;
    const yeni = ss ? dugme('+ Konvoy Oluştur', 'btn btn-ana btn-kucuk') : bag('+ Konvoy Oluştur', girisUrl(), 'btn btn-ana btn-kucuk');
    kok.replaceChildren(bas('Konvoylar', 'Birlikte sürün. Konvoy başlayınca katılımcılar birbirini canlı haritada görür; aynı varışa teslim edilen yükler ortak teslimat olarak birlikte çizilir.', yeni));
    const yeniKutu = el('div'); const suz = el('div', 'suz ft-suz-dugme'); suz.setAttribute('role', 'group'); suz.setAttribute('aria-label', 'Konvoy durumu');
    for (const [v, y] of [['', 'Tümü'], ['aktif', 'Aktif'], ['planli', 'Planlandı'], ['bitti', 'Tamamlandı']]) {
      const b = dugme(y, ''); b.setAttribute('aria-pressed', String(d.durum === v)); b.onclick = () => { d.durum = v; d.sayfa = 0; [...suz.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); yukle(); }; suz.append(b);
    }
    const sonuc = el('div', 'ft-sonuc'); kok.append(yeniKutu, suz, sonuc);
    if (ss) yeni.onclick = () => {
      const f = el('form', 'kutu ft-form');
      const [la, ad] = giris('Konvoy adı', { ozellik: { required: true, minLength: 3, maxLength: 60 } });
      const ikili = el('div', 'ft-ikili'); const [ln, nereden] = giris('Nereden', { ozellik: { maxLength: 60, placeholder: 'Şehir' } }); const [lr, nereye] = giris('Nereye', { ozellik: { maxLength: 60, placeholder: 'Şehir' } }); ikili.append(ln, lr);
      const [lp, plan] = giris('Buluşma zamanı', { tur: 'datetime-local' });
      const [lacik, acik] = giris('Açıklama', { cok: true, ozellik: { maxLength: 1000, rows: 3, placeholder: 'Sunucu, buluşma noktası, kurallar…' } });
      f.append(la, ikili, lp, lacik);
      let sirketCb = null;
      if (ben?.sirket && ['sahip', 'yonetici'].includes(ben.sirket.rol)) { const l = el('label', 'ft-onay-kutu'); sirketCb = el('input'); sirketCb.type = 'checkbox'; l.append(sirketCb, el('span', '', `${ben.sirket.ad} şirket konvoyu olsun (şirket yetkilileri de yönetebilir)`)); f.append(l); }
      const msg = mesajAlan(); const g = dugme('Oluştur', 'btn btn-ana btn-kucuk', 'submit'); const v = dugme('Vazgeç'); const s = el('div', 'ft-sira'); s.append(g, v); f.append(s, msg);
      yeniKutu.replaceChildren(f); ad.focus(); v.onclick = () => yeniKutu.replaceChildren();
      f.onsubmit = async (e) => { e.preventDefault(); g.disabled = true;
        try { const r = await rpc('konvoy_olustur', { p_ad: ad.value, p_aciklama: acik.value, p_nereden: nereden.value, p_nereye: nereye.value,
            p_plan_at: plan.value ? new Date(plan.value).toISOString() : null, p_sirket: !!sirketCb?.checked });
          if (r.status === 'ok') { location.href = `/sefer/konvoy/detay/?id=${r.id}`; return; } yaz(msg, durumYazi(r), 'err'); }
        catch (err) { yaz(msg, hataYazi(err), 'err'); } g.disabled = false; };
    };
    async function yukle() {
      sorguYaz(d); sonuc.replaceChildren(yukleniyor('Konvoylar yükleniyor…'));
      let r; try { r = await rpc('konvoy_liste', { p_durum: d.durum || null, p_sayfa: d.sayfa }); } catch { sonuc.replaceChildren(bilgi('Konvoylar şu an yüklenemedi.', 'err')); return; }
      if (!r.liste.length) { sonuc.replaceChildren(bilgi(d.durum ? 'Bu durumda konvoy yok.' : 'Henüz konvoy yok. İlk konvoyu sen kur.')); return; }
      sonuc.replaceChildren(tablo(['Konvoy', 'Durum', 'Rota', 'Zaman', 'Katılımcı', 'Düzenleyen'], r.liste.map((k) => {
        const a = el('div', 'ft-konu-hucre'); a.append(bag(k.ad, `/sefer/konvoy/detay/?id=${k.id}`, 'ft-konu-baslik')); if (k.sirket) a.append(el('small', 'mute', `${k.sirket.ad} konvoyu`));
        return [a, kdurumEl(k.durum), `${k.nereden || '?'} → ${k.nereye || '?'}`, k.basla_at ? `Başladı ${tarih(k.basla_at)}` : k.plan_at ? tarih(k.plan_at) : 'Belirtilmedi', sayi(k.katilimci), kisiEl(k.olusturan, { boy: 22, rozet: false })];
      }), 'Konvoylar'), sayfalama(d.sayfa, 20, r.toplam, (s) => { d.sayfa = s; yukle(); }));
    }
    yukle();
  }
  const RENK = ['#8b5cf6', '#4ade80', '#f59e0b', '#38bdf8', '#f472b6', '#facc15', '#a3e635', '#fb7185', '#2dd4bf', '#c4a8ff'];
  async function konvoy() {
    const id = sorgu().get('id'); const ss = await oturum();
    let hk = null, h = null, ilk = true;
    async function yukle() {
      let r; try { r = id ? await rpc('konvoy', { p_id: id }) : { status: 'not_found' }; } catch { kok.replaceChildren(bilgi('Konvoy şu an yüklenemedi.', 'err')); return; }
      if (r.status !== 'ok') { kok.replaceChildren(bas('Konvoy bulunamadı'), bag('Konvoylara dön', '/sefer/konvoy/', 'btn btn-ikinci btn-kucuk')); return; }
      const k = r.konvoy, b = r.benim; document.title = `${k.ad} · Konvoy · ARC`;
      const yol = el('nav', 'ft-yol'); yol.setAttribute('aria-label', 'Konum'); yol.append(bag('Konvoylar', '/sefer/konvoy/'), el('span', '', ` › ${k.ad}`));
      const eylem = el('div', 'ft-sira'); const msg = mesajAlan();
      const islem = async (fn, args, soru) => { if (soru && !await onay(...soru)) return; const s_ = await rpc(fn, args).catch((e) => ({ status: 'hata', e }));
        if (s_.status === 'ok') yukle(); else yaz(msg, s_.status === 'hata' ? hataYazi(s_.e) : durumYazi(s_), 'err'); };
      if (!ss) { if (['planli', 'aktif'].includes(k.durum)) eylem.append(bag('Katılmak için giriş yap', girisUrl(), 'btn btn-ana btn-kucuk')); }
      else if (!b.katilimci && ['planli', 'aktif'].includes(k.durum)) { const j = dugme('Konvoya katıl', 'btn btn-ana btn-kucuk'); j.onclick = () => islem('konvoy_katil', { p_id: k.id }); eylem.append(j); }
      else if (b.katilimci && k.olusturan?.sid && !b.yetkili) { const j = dugme('Konvoydan ayrıl'); j.onclick = () => islem('konvoy_katil', { p_id: k.id, p_ayril: true }, ['Konvoydan ayrıl?', ['Katılımcı listesinden çıkarsın.'], { evet: 'Ayrıl' }]); eylem.append(j); }
      if (b.yetkili) {
        if (k.durum === 'planli') { const s = dugme('Konvoyu başlat', 'btn btn-ana btn-kucuk'); s.onclick = () => islem('konvoy_islem', { p_id: k.id, p_islem: 'baslat' }, ['Konvoyu başlat?', ['Katılımcılar birbirinin konumunu görmeye başlar; bundan sonraki teslimler ortak teslimat için eşleştirilir.'], { evet: 'Başlat' }]); eylem.append(s); }
        if (k.durum === 'aktif') { const s = dugme('Konvoyu bitir', 'btn btn-ana btn-kucuk'); s.onclick = () => islem('konvoy_islem', { p_id: k.id, p_islem: 'bitir' }, ['Konvoyu bitir?', ['Canlı konum paylaşımı biter. Bitişten sonraki 30 dakika içinde açılan seferler de ortak teslimata sayılabilir.'], { evet: 'Bitir' }]); eylem.append(s); }
        if (['planli', 'aktif'].includes(k.durum)) { const s = dugme('İptal et', 'btn btn-tehlike-ince btn-kucuk'); s.onclick = () => islem('konvoy_islem', { p_id: k.id, p_islem: 'iptal' }, ['Konvoyu iptal et?', ['Konvoy listeden kalkar.'], { evet: 'İptal et', tehlike: true }]); eylem.append(s); }
      }
      const bas_ = bas(k.ad, null, eylem); const meta = el('p', 'ft-meta'); meta.append(kdurumEl(k.durum), el('span', '', `${k.nereden || '?'} → ${k.nereye || '?'}`),
        el('span', 'mute', k.basla_at ? `Başladı ${tarih(k.basla_at)}${k.bitis_at ? ` · bitti ${saatYaz(k.bitis_at)}` : ''}` : k.plan_at ? `Buluşma ${tarih(k.plan_at)}` : 'Zaman belirtilmedi'));
      if (k.sirket) meta.append(bag(`${k.sirket.ad} konvoyu`, `/sefer/sirket/?s=${encodeURIComponent(k.sirket.slug)}`, 'bag'));
      bas_.firstChild.append(meta);
      const ikili = el('div', 'ft-harita-ikili');
      const yan = el('aside', 'ft-h-yan'); yan.append(el('h2', 'ft-h2', `Katılımcılar (${r.katilimcilar.length})`));
      const ul = el('ul', 'ft-h-liste');
      if (!hk) { hk = el('div'); h = harita(hk, { etiket: `${k.ad} konvoy haritası`, yukseklik: '480px' }); h.sehirKatmani(); }
      h.temizle();
      const ortakRenk = new Map();
      (r.ortak || []).forEach((o, i) => { ortakRenk.set(o.kisi?.sid, RENK[i % RENK.length]); });
      for (const x of r.katilimcilar) {
        const li = el('li', 'ft-h-surucu'); li.append(kisiEl(x.kisi, { boy: 28 }), durumEl(x.canli?.durum));
        if (x.canli?.is) li.append(el('small', 'mute', `${x.canli.is.yuk || 'Yük'} → ${x.canli.is.nereye || '?'}`));
        ul.append(li);
        const c = x.canli?.konum;
        if (k.durum === 'aktif' && c) { const taze = Date.now() - zamanMs(c.zaman) < 90000; h.isaret(c.x, c.z, { sinif: `${x.canli.durum} ${taze ? '' : 'eski'}`, etiket: x.kisi?.ad, baslik: `${x.kisi?.ad} · son konum ${saatYaz(c.zaman)}` }); }
      }
      yan.append(ul);
      for (const o of r.ortak || []) {
        const g = h.rota(o.rota, { baslik: `${o.kisi?.ad} · ${o.yuk || 'yük'} → ${o.nereye_sehir}` }); if (g) g.style.setProperty('--renk', ortakRenk.get(o.kisi?.sid));
        if (o.rota.length) { const s = o.rota[o.rota.length - 1]; h.isaret(s[0], s[1], { sinif: 'teslim', etiket: '', baslik: `${o.kisi?.ad} teslim noktası` }); }
      }
      if (k.durum === 'aktif' && !r.katilimcilar.some((x) => x.canli?.konum)) h.not(b.katilimci ? 'Henüz konum yok. Katılımcılar ARC Fleet açıkken oyuna girince haritada görünür.' : 'Konumlar yalnız katılımcılara ve konumunu herkese açan sürücüler için görünür.');
      else if (k.durum === 'planli') h.not('Konvoy başlayınca katılımcılar haritada görünür.');
      else if (!(r.ortak || []).length && k.durum !== 'aktif') h.not('Ortak teslimat eşleşmedi: en az iki katılımcının konvoy sırasında aynı varışa (şehir + firma) teslim etmesi gerekir.');
      else h.not('');
      ikili.append(yan, hk);
      const parcalar = [yol, bas_, msg];
      if (k.aciklama) { const a = el('section', 'kutu ft-kutu'); a.append(el('p', 'ft-metin', k.aciklama)); parcalar.push(a); }
      parcalar.push(ikili);
      if ((r.ortak || []).length) {
        const ot = el('section', 'ft-ortak'); ot.append(el('h2', 'ft-h2', `Ortak teslimat · ${r.ortak[0].nereye_sehir || ''}${r.ortak[0].nereye_firma ? ` (${r.ortak[0].nereye_firma})` : ''}`));
        ot.append(tablo(['Sürücü', 'Yük', 'Puanlanan km', ''], r.ortak.map((o) => { const sw = el('span', 'ft-renk'); sw.style.background = ortakRenk.get(o.kisi?.sid);
          const kk = el('span', 'ft-sir-hucre'); kk.append(sw, kisiEl(o.kisi, { boy: 24 })); return [kk, o.yuk || '—', `${sayi(o.km, 1)} km`, bag('Sefer', `/sefer/?id=${encodeURIComponent(o.sefer_id)}`, 'bag')]; }), 'Ortak teslimat'));
        parcalar.push(ot);
      }
      kok.replaceChildren(...parcalar);
      if (ilk) { ilk = false; h.sigdir(); }
    }
    await yukle();
    setInterval(() => { if (!document.hidden && document.querySelector('.ft-h-yan')) yukle(); }, 20000);
  }

  // ================================================================ FLEET PROFİLİM (gizlilik + görünüm + davetlerim)
  async function profil() {
    kok.replaceChildren(bas('Fleet profilim', 'Seferlerinin kimlere görüneceği, konum paylaşımı, profil görünümün ve sana gelen davetler.'));
    if (!await oturum()) { kok.append(girisKutu('Profil ayarları için ARC hesabınla giriş yap.')); return; }
    let ben; try { ben = await rpc('fleet_benim'); } catch (e) { kok.append(bilgi(hataYazi(e), 'err')); return; }
    const link = bag('Herkese açık profilim', `/sefer/surucu/?id=${encodeURIComponent(ben.sid)}`, 'btn btn-ikinci btn-kucuk');
    const gk = bag('Mesajlarım', '/sefer/mesajlar/', 'btn btn-ikinci btn-kucuk');
    rpc('arc_mesajlarim').then((r) => { const n = (r?.liste || []).filter((x) => x.yeni).length; if (n) gk.textContent = `Mesajlarım (${n} yeni)`; }).catch(() => {});
    kok.firstChild.append(link, gk);
    if (await adminMi()) kok.firstChild.append(bag('Yönetim', '/sefer/yonetim/', 'btn btn-ana btn-kucuk'));
    // davetler
    const dv = el('section', 'kutu ft-kutu'); dv.append(el('h2', '', 'Davetlerim')); kok.append(dv);
    (async () => {
      const l = await rpc('fleet_davetlerim').catch(() => []);
      if (!l.length) { dv.append(el('p', 'mute', 'Sana gelmiş açık davet yok.')); return; }
      const ul = el('ul', 'ft-kartlar');
      for (const x of l) { const li = el('li', 'ft-satir'); const a = bag('', `/sefer/sirket/?s=${encodeURIComponent(x.sirket.slug)}`, 'ft-sirket'); a.append(logoEl(x.sirket, 32), el('b', '', x.sirket.ad));
        li.append(a, rolRozet(x.rol), bag('Görüntüle', `/d/?k=${encodeURIComponent(x.kod)}`, 'btn btn-ana btn-kucuk')); ul.append(li); }
      dv.append(ul);
    })();
    // gizlilik
    const gz = el('form', 'kutu ft-form'); gz.append(el('h2', '', 'Gizlilik'));
    const secenek = (ad, deger, y, a) => { const l = el('label', 'ft-radyo'); const r = el('input'); r.type = 'radio'; r.name = ad; r.value = deger; const m = el('span'); m.append(el('b', '', y), el('small', 'mute', a)); l.append(r, m); return [l, r]; };
    const gor = el('fieldset', 'ft-alan ft-secenek'); gor.append(el('legend', '', 'Seferlerim'));
    const [l1, r1] = secenek('gorunur', '1', 'Herkese açık', 'Seferlerin, istatistiklerin ve profilin herkese görünür. Plakan yalnız sana görünür.');
    const [l2, r2] = secenek('gorunur', '0', 'Gizli', 'Seferlerini yalnız sen görürsün. Profilin kilitli görünür, sürücü sıralamasına girmezsin.');
    gor.append(l1, l2); (ben.gorunur ? r1 : r2).checked = true;
    const kn = el('fieldset', 'ft-alan ft-secenek'); kn.append(el('legend', '', 'Konum ve mevcut iş'));
    const onayK = (y, a, d_) => { const l = el('label', 'ft-onay-kutu'); const c = el('input'); c.type = 'checkbox'; c.checked = !!d_; const m = el('span'); m.append(el('b', '', y), el('small', 'mute', a)); l.append(c, m); return [l, c]; };
    const [lks, ks] = onayK('Şirket yöneticilerim görsün', 'Şirketinin sahibi ve yöneticileri canlı haritada konumunu ve mevcut işini görür.', ben.konum_sirket);
    const [lkh, kh] = onayK('Herkese açık konum', 'Profilinde ve konvoy dışı haritalarda son konumun herkese görünür. Varsayılan kapalı.', ben.konum_herkese);
    kn.append(lks, lkh, el('small', 'mute', 'Aktif bir konvoya katıldığında, konvoy süresince konvoy katılımcıları konumunu görür.'));
    const [lu, ulke] = secim('Ülke', ulkeSecenek('Belirtme'), ben.ulke || '');
    const gmsg = mesajAlan(); const gkay = dugme('Kaydet', 'btn btn-ana', 'submit');
    gz.append(gor, kn, lu, gkay, gmsg); kok.append(gz);
    gz.onsubmit = async (e) => { e.preventDefault(); gkay.disabled = true;
      try { const r = await rpc('fleet_benim', { p_gorunur: gz.gorunur.value === '1', p_ulke: ulke.value, p_konum_herkese: kh.checked, p_konum_sirket: ks.checked });
        yaz(gmsg, r.status === 'ok' ? 'Kaydedildi.' : durumYazi(r), r.status === 'ok' ? 'ok' : 'err'); } catch (err) { yaz(gmsg, hataYazi(err), 'err'); }
      gkay.disabled = false; };
    // görünüm: simge, avatar, kapak (önizleme → kaydet; kaydedileni değiştir / kaldır)
    const gr = el('section', 'kutu ft-form'); gr.append(el('h2', '', 'Profil görünümü'));
    const onizKap = el('div', 'ft-oniz'); const onKapak = el('div', 'ft-kapak kucuk'); const onAv = el('div', 'ft-oniz-av'); const onAd = el('div', 'ft-oniz-ad');
    onizKap.append(onKapak, onAv, onAd);
    const durum = { simge: ben.simge || '', avatar: ben.kendi_avatar ? ben.avatar : null, kapak: ben.kapak, yeniAv: undefined, yeniKapak: undefined };
    const ciz = () => {
      const av = durum.yeniAv === '' ? null : durum.yeniAv || durum.avatar; const kp = durum.yeniKapak === '' ? null : durum.yeniKapak || durum.kapak;
      onKapak.replaceChildren(); if (kp) { const i = el('img'); i.alt = 'Kapak önizlemesi'; i.src = kp; onKapak.append(i); }
      onAv.replaceChildren(avatarEl({ avatar: av || (ben.kendi_avatar ? null : ben.avatar), ad: ben.rumuz }, 72));
      onAd.replaceChildren(); const b_ = el('b', '', ben.rumuz || 'Sen'); onAd.append(b_); const sm = simgeEl(durum.simge); if (sm) onAd.append(sm);
      if (ben.sirket) onAd.append(el('small', 'ft-kisi-rozet', `${ben.sirket.ad} · ${ROL[ben.sirket.rol]}`));
    };
    const simgeler = el('fieldset', 'ft-alan ft-simgeler'); simgeler.append(el('legend', '', 'Adının yanındaki simge'));
    const sec = (k, y) => { const l = el('label', 'ft-simge-sec'); const r = el('input'); r.type = 'radio'; r.name = 'simge'; r.value = k; r.checked = durum.simge === k;
      r.onchange = () => { durum.simge = k; ciz(); }; l.append(r); const s = simgeEl(k); if (s) l.append(s); else l.append(el('span', '', 'Yok')); l.title = y; r.setAttribute('aria-label', y); return l; };
    simgeler.append(sec('', 'Simge yok'), ...Object.entries(SIMGE).map(([k, [y]]) => sec(k, y)));
    const gorselSatir = (y, ipucu, anahtar, kayitli, ops) => {
      const l = el('div', 'ft-alan'); l.append(el('span', '', y));
      const dosya = el('input'); dosya.type = 'file'; dosya.accept = ops.gif ? 'image/png,image/jpeg,image/webp,image/gif' : 'image/png,image/jpeg,image/webp'; dosya.className = 'ft-gizli-dosya'; dosya.id = `g-${anahtar}`;
      const s = el('label', 'btn btn-ikinci btn-kucuk', kayitli ? 'Değiştir' : 'Seç'); s.htmlFor = dosya.id;
      const k = dugme('Kaldır', 'btn btn-tehlike-ince btn-kucuk'); k.hidden = !kayitli; const m = el('small', 'mute', ipucu);
      dosya.onchange = async () => { try { const g = await gorselHazirla(dosya.files[0], ops); durum[anahtar] = g.url; m.textContent = `Önizleme · ${Math.ceil(g.bayt / 1024)} KB. Kaydet'e basınca uygulanır.`; k.hidden = false; ciz(); }
        catch (e) { m.textContent = e.message; } dosya.value = ''; };
      k.onclick = () => { durum[anahtar] = ''; k.hidden = true; m.textContent = 'Kaydet\'e basınca kaldırılır.'; ciz(); };
      const sira = el('div', 'ft-sira'); sira.append(dosya, s, k); l.append(sira, m); return l;
    };
    const pmsg = mesajAlan(); const pkay = dugme('Görünümü kaydet', 'btn btn-ana');
    gr.append(onizKap, simgeler, gorselSatir('Avatar', 'PNG, JPG, WebP ya da hareketli GIF. GIF en çok 64 KB; diğerleri küçültülür.', 'yeniAv', ben.kendi_avatar, { azami: 64 * 1024, gif: true, en: 256, boy: 256 }),
      gorselSatir('Kapak görseli', 'PNG, JPG ya da WebP. Geniş görsel en iyisi; 200 KB altına küçültülür.', 'yeniKapak', !!ben.kapak, { azami: 200 * 1024, en: 1600, boy: 520 }), pkay, pmsg);
    kok.append(gr); ciz();
    pkay.onclick = async () => { pkay.disabled = true; yaz(pmsg, 'Kaydediliyor…');
      try { const r = await rpc('fleet_profil_guncelle', { p_simge: durum.simge, p_avatar: durum.yeniAv || null, p_kapak: durum.yeniKapak || null, p_avatar_sil: durum.yeniAv === '', p_kapak_sil: durum.yeniKapak === '' });
        if (r.status === 'ok') { yaz(pmsg, 'Kaydedildi.', 'ok'); setTimeout(() => location.reload(), 700); } else yaz(pmsg, durumYazi(r), 'err'); }
      catch (err) { yaz(pmsg, hataYazi(err), 'err'); } pkay.disabled = false; };
  }

  // ================================================================ DAVET SAYFASI (/d/?k=KOD)
  async function davet() {
    const kod = (sorgu().get('k') || '').trim().toUpperCase();
    const ss = await oturum();
    let d; try { d = /^[A-HJ-NP-Z2-9]{8}$/.test(kod) ? await rpc('fleet_davet', { p_kod: kod }) : { status: 'gecersiz' }; } catch { kok.replaceChildren(bilgi('Davet şu an yüklenemedi. Biraz sonra yenile.', 'err')); return; }
    const kart = el('section', 'kutu ft-davet');
    if (!d.sirket) { kart.append(el('h1', '', 'Davet geçersiz'), el('p', 'mute', 'Bu davet linki hatalı ya da kaldırılmış. Davet edenden yeni bir link iste.'), bag('Şirketlere göz at', '/sefer/sirketler/', 'btn btn-ikinci btn-kucuk')); kok.replaceChildren(kart); return; }
    const c = d.sirket; document.title = `${c.ad} daveti · ARC`;
    const ust = el('div', 'ft-davet-ust'); ust.append(logoEl(c, 84)); const ad = el('div'); ad.append(el('p', 'mute', d.ozel ? 'Sana özel davet' : 'ARC Fleet şirket daveti'), el('h1', '', c.ad));
    const meta = el('p', 'ft-meta'); meta.append(el('span', '', ulkeAd(c.ulke)), el('span', '', `${sayi(c.uye)} üye`), el('span', '', 'Rol: '), rolRozet(d.rol)); ad.append(meta); ust.append(ad);
    kart.append(ust); if (c.tanitim) kart.append(el('p', 'ft-metin', c.tanitim));
    const msg = mesajAlan(); const eylem = el('div', 'ft-sira');
    const SON = { iptal: 'Bu davet iptal edilmiş.', kullanildi: 'Bu davet kullanılmış.', suresi_dolmus: 'Bu davetin süresi dolmuş.', gecersiz: 'Bu davet geçersiz.' };
    if (d.status !== 'ok') { kart.append(bilgi(`${SON[d.status] || SON.gecersiz} Davet edenden yeni bir link iste.`, 'uyari'), bag('Şirket profili', `/sefer/sirket/?s=${encodeURIComponent(c.slug)}`, 'btn btn-ikinci btn-kucuk')); kok.replaceChildren(kart); return; }
    if (!ss) {
      // hesabı olmayan kayda, olan girişe; ikisi de bu davete geri döner
      kart.append(el('p', '', 'Katılmak için ARC hesabı gerekir. Hesap açınca ya da giriş yapınca bu davete otomatik dönersin.'));
      eylem.append(bag('Hesap oluştur ve katıl', girisUrl(true), 'btn btn-ana'), bag('Giriş yap', girisUrl(), 'btn btn-ikinci'));
      kart.append(eylem); kok.replaceChildren(kart); return;
    }
    if (d.ozel && !d.bana) { kart.append(bilgi('Bu davet başka bir ARC hesabına özel. Doğru hesapla giriş yaptığından emin ol.', 'uyari')); kok.replaceChildren(kart); return; }
    if (d.benim?.uye) { kart.append(bilgi('Zaten bu şirketin üyesisin.', 'ok'), bag('Şirkete git', `/sefer/sirket/?s=${encodeURIComponent(c.slug)}`, 'btn btn-ana btn-kucuk')); kok.replaceChildren(kart); return; }
    if (d.benim?.mevcut) kart.append(bilgi(`Şu an ${d.benim.mevcut.ad} şirketinde ${ROL[d.benim.mevcut.rol]} olarak varsın. Katılırsan oradaki üyeliğin biter; geçmiş seferlerin orada kalır.`, 'uyari'));
    const katil = dugme('Katıl', 'btn btn-ana');
    const kabul = async (gecis = false) => {
      katil.disabled = true; const r = await rpc('fleet_davet_kabul', { p_kod: kod, p_gecis: gecis }).catch((e) => ({ status: 'hata', e }));
      katil.disabled = false;
      if (r.status === 'ok') { location.href = `/sefer/sirket/?s=${encodeURIComponent(c.slug)}`; return; }
      const s_ = await katilimHatasi(r, kabul); if (s_) yaz(msg, s_.status === 'hata' ? hataYazi(s_.e) : s_.status === 'gecersiz' ? 'Bu davet artık geçerli değil.' : durumYazi(s_), 'err');
    };
    katil.onclick = () => kabul(false); eylem.append(katil);
    if (d.ozel) { const red = dugme('Reddet'); red.onclick = async () => { const r = await rpc('fleet_davet_reddet', { p_kod: kod }).catch(() => null); if (r?.status === 'ok') { kart.replaceChildren(el('h1', '', 'Davet reddedildi'), el('p', 'mute', `${c.ad} davetini reddettin.`)); } else yaz(msg, durumYazi(r), 'err'); }; eylem.append(red); }
    kart.append(eylem, msg); kok.replaceChildren(kart);
  }

  // ================================================================ MESAJLARIM (gönderen her zaman "ARC APP")
  async function mesajlar() {
    kok.replaceChildren(bas('Mesajlarım', 'ARC APP ekibinden sana gelen mesajlar. ARC Fleet açıksa programda da açılır pencere olarak görünür.'));
    if (!await oturum()) { kok.append(girisKutu('Mesajlarını görmek için ARC hesabınla giriş yap.')); return; }
    let r; try { r = await rpc('arc_mesajlarim'); } catch (e) { kok.append(bilgi(hataYazi(e), 'err')); return; }
    if (!r.liste.length) { kok.append(bilgi('Henüz mesajın yok.')); return; }
    const ol = el('ol', 'ft-mesajlar');
    for (const m of r.liste) {
      const li = el('li', 'kutu ft-mesaj'); const ust = el('div', 'ft-satir');
      ust.append(el('b', '', 'ARC APP'), el('span', 'mute', tarih(m.zaman))); if (m.yeni) ust.append(el('span', 'ft-etiket ok', 'Yeni'));
      li.append(ust, el('p', 'ft-metin', m.metin)); ol.append(li);
      if (m.yeni) rpc('arc_mesaj_okundu', { p_id: m.id }).catch(() => {});
    }
    kok.append(ol);
  }

  // ================================================================ YÖNETİM (yalnız site yöneticisi; her işlem sunucuda yeniden denetlenir)
  async function yonetim() {
    kok.replaceChildren(bas('Yönetim', 'Uygulamayı kullananlar, kişisel mesaj, canlı duyuru ve şirket görünürlüğü. Mesajlarda gönderen her zaman "ARC APP" görünür.'));
    if (!await oturum()) { kok.append(girisKutu('Bu sayfa için giriş yap.')); return; }
    if (!await adminMi()) { kok.append(bilgi('Bu sayfaya erişim yetkin yok.', 'err')); return; }
    const mesajFormu = (kisi) => {
      const f = el('form', 'ft-form'); const [lm, mt] = giris(`${kisi.ad || 'Sürücü'} kişisine mesaj`, { cok: true, ozellik: { required: true, maxLength: 2000, rows: 3 } });
      const msg = mesajAlan(); const g = dugme('Gönder', 'btn btn-ana btn-kucuk', 'submit'); f.append(lm, g, msg);
      f.onsubmit = async (e) => { e.preventDefault(); g.disabled = true;
        const s_ = await rpc('admin_mesaj_gonder', { p_sid: kisi.sid, p_metin: mt.value }).catch((err) => ({ status: 'hata', err }));
        g.disabled = false; if (s_.status === 'ok') { mt.value = ''; yaz(msg, 'Gönderildi. Program açıksa birkaç saniye içinde görür; sitede Mesajlarım\'da da durur.', 'ok'); } else yaz(msg, s_.status === 'hata' ? hataYazi(s_.err) : durumYazi(s_), 'err'); };
      return f;
    };
    const mesajDugme = (kisi, yer) => { const b = dugme('Mesaj'); b.onclick = () => { const f = mesajFormu(kisi); yer.replaceChildren(f); f.querySelector('textarea').focus(); }; return b; };

    // canlı duyuru
    const du = el('section', 'kutu ft-kutu'); du.append(el('h2', '', 'Uygulamayı kullananlara canlı mesaj'), el('p', 'mute', 'Şu an ARC Fleet açık olan herkese ve 10 dakika içinde açanlara açılır pencere olarak gider.'));
    const df = el('form', 'ft-form'); const [dl, dm] = giris('Mesaj', { cok: true, ozellik: { required: true, maxLength: 2000, rows: 3 } }); const dmsg = mesajAlan(); const dg = dugme('Herkese gönder', 'btn btn-ana btn-kucuk', 'submit');
    df.append(dl, dg, dmsg); du.append(df);
    df.onsubmit = async (e) => { e.preventDefault(); if (!await onay('Canlı duyuru gönderilsin mi?', ['ARC Fleet açık olan herkese ARC APP adıyla açılır pencere olarak gider.'], { evet: 'Gönder' })) return;
      dg.disabled = true; const s_ = await rpc('admin_canli_duyuru', { p_metin: dm.value }).catch((err) => ({ status: 'hata', err })); dg.disabled = false;
      if (s_.status === 'ok') { dm.value = ''; yaz(dmsg, `Gönderildi. Şu an çevrimiçi: ${sayi(s_.cevrimici)} kişi.`, 'ok'); } else yaz(dmsg, s_.status === 'hata' ? hataYazi(s_.err) : durumYazi(s_), 'err'); };

    // canlı liste
    const cl = el('section', 'kutu ft-kutu'); const clBas = el('h2', '', 'Şu an uygulamayı kullananlar'); const clIc = el('div'); const clForm = el('div');
    cl.append(clBas, el('p', 'mute', 'Son 10 dakikada ARC Fleet\'i açık olanlar; 30 saniyede bir yenilenir.'), clIc, clForm);
    const canliYukle = async () => {
      const r = await rpc('admin_canli_liste').catch(() => null); if (r?.status !== 'ok') { clIc.replaceChildren(bilgi('Liste alınamadı.', 'err')); return; }
      clBas.textContent = `Şu an uygulamayı kullananlar (${r.liste.length})`;
      if (!r.liste.length) { clIc.replaceChildren(bilgi('Şu an kimse yok.')); return; }
      clIc.replaceChildren(tablo(['Sürücü', 'Durum', 'Son görülme', 'Sefer', ''], r.liste.map((k) => [kisiEl({ sid: k.sid, ad: k.ad }),
        k.oyunda ? (k.duraklatildi ? 'Oyunda (duraklatıldı)' : 'Oyunda') : 'Program açık', once(k.son),
        k.sefer ? `${k.sefer.yuk || '—'} · ${k.sefer.nereden || '?'} → ${k.sefer.nereye || '?'}` : '—', mesajDugme(k, clForm)]), 'Uygulamayı kullananlar'));
    };
    canliYukle(); setInterval(() => { if (!document.hidden) canliYukle(); }, 30000);

    // kişi ara
    const ka = el('section', 'kutu ft-kutu'); ka.append(el('h2', '', 'Kişi bul ve mesaj at'));
    const [al, ai] = giris('Görünen ad', { ozellik: { minLength: 2, maxLength: 40 } }); const kaIc = el('div'); const kaForm = el('div'); ka.append(al, kaIc, kaForm);
    let zm; ai.oninput = () => { clearTimeout(zm); zm = setTimeout(async () => { if (ai.value.trim().length < 2) { kaIc.replaceChildren(); return; }
      const r = await rpc('admin_kisi_ara', { p_ara: ai.value }).catch(() => null); const l = r?.liste || [];
      kaIc.replaceChildren(l.length ? tablo(['Sürücü', ''], l.map((k) => [kisiEl(k), mesajDugme(k, kaForm)]), 'Arama sonucu') : bilgi('Bulunamadı.')); }, 300); };

    // şirket görünürlüğü
    const sg = el('section', 'kutu ft-kutu'); sg.append(el('h2', '', 'Şirket görünürlüğü'), el('p', 'mute', 'Şirket adresindeki kısa adı (…/sirket/?s=KISA-AD) yaz. Gizlenen şirketin verileri silinmez.'));
    const [sl, si] = giris('Şirket kısa adı', { ozellik: { maxLength: 60 } }); const smsg = mesajAlan(); const ss_ = el('div', 'ft-sira');
    for (const [islem, yazi] of [['sirket_gizle', 'Gizle'], ['sirket_goster', 'Göster']]) { const b = dugme(yazi); b.onclick = async () => {
      const r = await rpc('admin_islem', { p_islem: islem, p_id: si.value.trim() }).catch(() => null); yaz(smsg, r?.status === 'ok' ? 'Yapıldı.' : r?.status === 'not_found' ? 'Bu kısa adla şirket yok.' : durumYazi(r), r?.status === 'ok' ? 'ok' : 'err'); }; ss_.append(b); }
    sg.append(sl, ss_, smsg);
    kok.append(du, cl, ka, sg);
  }

  const SAYFA = { sirketler, 'sirket-olustur': sirketOlustur, sirket, suruculer, surucu, siralama, forum, 'forum-kategori': forumKategori, 'forum-konu': forumKonu, konvoylar, konvoy, profil, davet, mesajlar, yonetim };
  const f = SAYFA[kap.dataset.ft]; if (f) f().catch((e) => { console.error(e); kok.replaceChildren(bilgi('Sayfa yüklenemedi. Biraz sonra yenile.', 'err')); });
})();
