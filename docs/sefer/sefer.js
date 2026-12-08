/* Sefer Defteri (/sefer/): seferler kişiye özeldir. Üye kendi defterini görür (gizli de olsa); "Herkese açık" sekmesi yalnız
   seferlerini açan sürücüleri listeler. Ayrıntıda rota izi (oyun X/Z), başlangıç/bitiş, kayıt boşlukları, son konum ve yorumlar.
   Okuma: sefer_liste / sefer_detay / sefer_istatistik. Yazma (yorum, görünürlük) sunucuda oturum ister. Metin textContent ile basılır. */
(() => {
  const F = window.ARCF; if (!F) return;
  const { $, el, sayi, once, saatYaz, tarih, rpc, oturum, girisUrl, harita, hataYazi } = F;
  const GECERSIZ = 'Geçersiz yük · 5 saniye içinde 125 km/sa altına inilmedi';
  const DURUM = { delivered: ['Teslim edildi', 'ok'], invalid: ['Geçersiz yük', 'err'], cancelled: ['İptal edildi', 'mute'], incomplete: ['Eksik kayıt', 'mute'] };
  const rozet = (s) => (s.durum === 'active' ? (s.canli ? ['Yolda', 'canli'] : ['Çevrimdışı', 'mute']) : DURUM[s.durum] || [s.durum, 'mute']);
  const q = new URLSearchParams(location.search);
  const sec = { suz: '', ara: '', surucu: q.get('surucu') || '', sayfa: 0, sekme: q.get('g') === 'acik' ? 'acik' : 'benim' };
  let ss = null, ben = null;

  async function ozet() {
    const kutu = $('#sf-ozet'); kutu.replaceChildren();
    let d;
    if (sec.sekme === 'benim' && !sec.surucu) {
      if (!ben) return;
      const o = ben.ozet || {}; const genel = await rpc('sefer_istatistik', {}).catch(() => ({}));
      d = { teslim: o.teslim, km: o.km, gecersiz: o.gecersiz, aktif: o.aktif, siralama: genel.siralama };
    } else d = await rpc('sefer_istatistik', sec.surucu ? { p_surucu: sec.surucu } : {});
    for (const [ad, deger, sinif] of [['Doğrulanmış teslim', sayi(d.teslim)], ['Puanlanan km', sayi(d.km, 1)], ['Geçersiz yük', sayi(d.gecersiz), 'err'], ['Şu an yolda', sayi(d.aktif), 'canli']]) {
      const k = el('div', `sf-sayac ${sinif || ''}`); k.append(el('b', 'say', deger), el('span', '', ad)); kutu.append(k);
    }
    const bant = $('#sf-surucu-bant');
    if (sec.surucu && d.surucu) { bant.hidden = false; $('#sf-surucu-ad').textContent = d.surucu; } else bant.hidden = true;
    if (d.siralama) {
      const ol = $('#sf-sira'); ol.replaceChildren();
      if (!d.siralama.length) ol.append(el('li', 'mute', 'Henüz doğrulanmış teslim yok.'));
      d.siralama.slice(0, 10).forEach((x, i) => { const li = el('li'); const a = el('a', '', x.surucu); a.href = `/sefer/surucu/?id=${encodeURIComponent(x.sid)}`;
        li.append(el('span', 'sf-sira-no say', String(i + 1)), a, el('span', 'say', `${sayi(x.km, 1)} km · ${x.teslim} teslim`)); ol.append(li); });
    }
  }

  function kart(s) {
    const li = el('li', `sf-kart ${s.durum === 'invalid' ? 'gecersiz' : ''}`);
    const btn = el('button', 'sf-kart-ic'); btn.type = 'button'; btn.addEventListener('click', () => ac(s.id));
    const ust = el('div', 'sf-kart-ust'); const [r, rs] = rozet(s);
    const yol = el('div', 'sf-yol');
    const uc = (sehir, firma) => { const d = el('div', 'sf-uc'); d.append(el('strong', '', sehir || '?'), el('span', 'mute', firma || '')); return d; };
    yol.append(uc(s.nereden_sehir, s.nereden_firma), el('span', 'sf-ok', '→'), uc(s.nereye_sehir, s.nereye_firma));
    ust.append(yol, el('span', `sf-rozet ${rs}`, r));
    const yuk = el('p', 'sf-yuk'); yuk.append(el('b', '', s.yuk || 'Yük'), document.createTextNode(` · ${sayi(s.yuk_kg)} kg`));
    const arac = el('p', 'sf-arac mute', [s.arac, s.plaka].filter(Boolean).join(' · ') || '—');
    const olc = el('dl', 'sf-olcu');
    for (const [ad, deger, sinif] of [['Mesafe', `${sayi(s.km, 1)} km`], ['En yüksek hız', `${sayi(s.max_kmh, 0)} km/sa`, s.max_kmh > 125 ? 'err' : ''], ['Puanlanan', `${sayi(s.credited_km, 1)} km`]]) {
      const d = el('div', sinif); d.append(el('dt', '', ad), el('dd', 'say', deger)); olc.append(d);
    }
    btn.append(ust, yuk, arac, olc);
    if (s.durum === 'invalid') btn.append(el('p', 'sf-neden', GECERSIZ));
    else if (s.dogrulama === 'tutarsiz') btn.append(el('p', 'sf-neden uyari', 'Mesafe doğrulanamadı · sıralamaya eklenmedi'));
    else if (s.dogrulama === 'eksik' && s.durum === 'delivered') btn.append(el('p', 'sf-neden uyari', 'Eksik kayıt · sıralamaya eklenmedi'));
    const alt = el('div', 'sf-kart-alt');
    const sur = el('a', 'sf-surucu', s.surucu); sur.href = `/sefer/surucu/?id=${encodeURIComponent(s.sid)}`;
    alt.append(sur, el('span', 'mute', `${once(s.guncel_ms)}${s.yorum ? ` · ${s.yorum} yorum` : ''}`));
    li.append(btn, alt);
    return li;
  }

  async function liste(ekle = false) {
    const ol = $('#sf-liste');
    if (!ekle) { sec.sayfa = 0; ol.replaceChildren(el('li', 'mute sf-bos', 'Seferler yükleniyor…')); }
    const benim = sec.sekme === 'benim' && !sec.surucu;
    if (benim && !ss) {
      const li = el('li', 'sf-bos'); li.append(F.girisKutu('Sefer defterin kişiseldir: giriş yapınca yalnız kendi seferlerini görürsün. Herkese açık seferler için üstteki sekmeyi seç.'));
      ol.replaceChildren(li); $('#sf-daha').hidden = true; return;
    }
    let d;
    try { d = await rpc('sefer_liste', { p_durum: sec.suz || null, p_surucu: sec.surucu || null, p_ara: sec.ara || null, p_sayfa: sec.sayfa, p_benim: benim }); }
    catch { ol.replaceChildren(el('li', 'mute sf-bos', 'Seferler şu an yüklenemedi. Biraz sonra yenile.')); return; }
    if (!ekle) ol.replaceChildren();
    if (!d.length && !ekle) ol.append(el('li', 'mute sf-bos', benim && !sec.suz && !sec.ara ? 'Henüz seferin yok. ARC Fleet açıkken ETS2\'de bir iş al; teslim edince burada görünür.' : 'Bu süzgece uyan sefer yok.'));
    d.forEach((s) => ol.append(kart(s)));
    $('#sf-daha').hidden = d.length < 24;
  }

  // ---------------------------------------------------------------- ayrıntı
  function rotaCiz(kap, s) {
    const nokta = s.rota || [];
    const h = harita(kap, { etiket: `Rota izi, ${nokta.length} konum`, yukseklik: '380px' });
    h.sehirKatmani().then(() => { if (!nokta.length) h.sigdir(); });
    if (!nokta.length) { h.not(s.rota_nokta ? 'Rota çizilemedi.' : 'Bu sefer için rota verisi yok: istemci konum göndermedi (eski sürüm ya da bağlantı yoktu).'); return h; }
    h.rota(nokta, { baslik: 'Kaydedilen rota' });
    const bas = nokta[0], son = nokta[nokta.length - 1];
    h.isaret(bas[0], bas[1], { sinif: 'bas', etiket: s.nereden_sehir || 'Başlangıç', baslik: `Başlangıç · ${saatYaz(bas[2])}` });
    const yolda = s.durum === 'active';
    h.isaret(son[0], son[1], { sinif: yolda ? (s.canli ? 'seferde' : 'eski') : 'son', etiket: yolda ? `Son konum ${saatYaz(son[2])}` : (s.nereye_sehir || 'Bitiş'), baslik: `${yolda ? 'Son konum' : 'Bitiş'} · ${saatYaz(son[2])}` });
    h.sigdir();
    return h;
  }

  async function ac(id) {
    const dlg = $('#sf-detay'), ic = $('#sf-detay-ic');
    ic.replaceChildren(el('p', 'mute', 'Sefer yükleniyor…'));
    if (!dlg.open) dlg.showModal();
    const u = new URL(location.href); u.searchParams.set('id', id); history.replaceState(null, '', u);
    let s; try { s = await rpc('sefer_detay', { p_id: id }); } catch { s = null; }
    if (!s) { ic.replaceChildren(el('p', 'mute', 'Bu sefer bulunamadı ya da sahibi seferlerini gizli tutuyor.')); return; }
    ic.replaceChildren();
    const [r, rs] = rozet(s);
    const bas = el('header', 'sf-d-bas');
    const h = el('h2', '', `${s.nereden_sehir || '?'} → ${s.nereye_sehir || '?'}`); h.id = 'sf-detay-baslik';
    bas.append(el('span', `sf-rozet ${rs}`, r), h, el('p', 'mute', `${s.nereden_firma || ''} → ${s.nereye_firma || ''}`));
    ic.append(bas);
    if (s.durum === 'invalid') ic.append(el('p', 'sf-neden', GECERSIZ));
    const sonKonum = s.son_konum_ms || (s.rota?.length ? s.rota[s.rota.length - 1][2] : null);
    if (s.durum === 'active' && !s.canli) ic.append(el('p', 'sf-neden uyari', `Yeni konum gelmiyor · son bilinen konum ${sonKonum ? `${saatYaz(sonKonum)} (${once(sonKonum)})` : 'yok'}`));
    if (s.konvoy) { const p = el('p', 'sf-konvoy'); const a = el('a', 'bag', s.konvoy.ad); a.href = `/sefer/konvoy/detay/?id=${encodeURIComponent(s.konvoy.id)}`; p.append(el('span', 'mute', 'Konvoy ortak teslimatı · '), a); ic.append(p); }
    const izgara = el('dl', 'sf-d-izgara');
    const satir = [['Sürücü', s.surucu], ['Yük', `${s.yuk || '—'} · ${sayi(s.yuk_kg)} kg`], ['Araç', s.arac || '—']];
    if (s.benim) satir.push(['Plaka (yalnız sana görünür)', s.plaka || '—']);
    satir.push(['Dorse', (s.dorseler || []).join(', ') || 'Dorse yok'], ['Gidilen mesafe', `${sayi(s.km, 1)} km`], ['Planlanan', `${sayi(s.planlanan_km)} km`],
      ['En yüksek hız', `${sayi(s.max_kmh, 1)} km/sa`, s.max_kmh > 125 ? 'err' : ''], ['Puanlanan km', `${sayi(s.credited_km, 1)} km`],
      ['Konum izinden', `${sayi(s.km_rota, 1)} km`], ['Rota noktası', sayi(s.rota_nokta)], ['Başlangıç', s.baslangic_ms ? tarih(Number(s.baslangic_ms)) : '—'], ['Oyun', s.oyun || '—']);
    for (const [ad, deger, sinif] of satir) { const d = el('div', sinif); d.append(el('dt', '', ad), el('dd', 'say', deger)); izgara.append(d); }
    const sekil = el('figure', 'sf-rota-kap'); const hk = el('div'); sekil.append(hk, el('figcaption', 'mute', 'Rota oyunun X/Z koordinatlarıyla çizilir; kesik çizgi kayıt gelmeyen aralıktır. Şehir adları kaydedilen seferlerden çıkarılır.'));
    const ikili = el('div', 'sf-d-ikili'); ikili.append(sekil, izgara); ic.append(ikili);
    rotaCiz(hk, s);
    ic.append(yorumlar(s));
  }

  function yorumlar(s) {
    const bol = el('section', 'sf-yorumlar'); bol.append(el('h3', '', `Yorumlar (${s.yorumlar.length})`));
    const ol = el('ol');
    if (!s.yorumlar.length) ol.append(el('li', 'mute', 'Henüz yorum yok.'));
    for (const y of s.yorumlar) {
      const li = el('li'); const ust = el('div', 'sf-y-ust'); ust.append(el('b', '', y.surucu), el('span', 'mute', tarih(y.tarih)));
      if (y.benim) { const sil = el('button', 'sf-y-sil', 'Sil'); sil.type = 'button'; sil.addEventListener('click', async () => { await rpc('sefer_yorum_sil', { p_id: y.id }).catch(() => {}); ac(s.id); }); ust.append(sil); }
      li.append(ust, el('p', '', y.metin)); ol.append(li);
    }
    bol.append(ol);
    if (ss) {
      const f = el('form', 'sf-y-form'); const ta = el('textarea'); ta.maxLength = 500; ta.rows = 3; ta.required = true; ta.placeholder = 'Bu sefer hakkında yaz'; ta.setAttribute('aria-label', 'Yorum');
      const msg = el('p', 'sf-y-msg mute'); msg.setAttribute('aria-live', 'polite');
      const gonder = el('button', 'btn btn-ana btn-kucuk', 'Yorum gönder'); gonder.type = 'submit';
      const alt = el('div', 'sf-y-alt'); alt.append(el('span', 'mute', 'En çok 500 karakter'), gonder); f.append(ta, alt, msg);
      f.addEventListener('submit', async (e) => { e.preventDefault(); gonder.disabled = true;
        try { const d = await rpc('sefer_yorum_ekle', { p_sefer: s.id, p_metin: ta.value });
          if (d.status === 'ok') return ac(s.id);
          msg.textContent = d.status === 'limit' ? 'Çok hızlı yazıyorsun, biraz bekle.' : 'Yorum gönderilemedi.'; }
        catch (err) { msg.textContent = hataYazi(err); }
        gonder.disabled = false; });
      bol.append(f);
    } else {
      const p = el('p', 'sf-y-giris'); const a = el('a', 'btn btn-ikinci btn-kucuk', 'Giriş yap'); a.href = girisUrl(false, `/sefer/?id=${s.id}`);
      p.append(el('span', 'mute', 'Yorum yazmak için ARC hesabınla giriş yap.'), a); bol.append(p);
    }
    return bol;
  }

  // ---------------------------------------------------------------- üye: görünürlük kısa yolu
  function uye() {
    const kutu = $('#sf-uye'); if (!ben) return;
    kutu.hidden = false;
    const cb = $('#sf-gorunur'); cb.checked = ben.gorunur;
    $('#sf-benim').href = `/sefer/surucu/?id=${encodeURIComponent(ben.sid)}`;
    $('#sf-gizlilik-yazi').textContent = ben.gorunur ? 'Seferlerin herkese açık.' : 'Seferlerin gizli: yalnız sen görüyorsun.';
    cb.addEventListener('change', async () => { cb.disabled = true;
      try { ben = await rpc('fleet_benim', { p_gorunur: cb.checked }); } catch { cb.checked = !cb.checked; }
      $('#sf-gizlilik-yazi').textContent = cb.checked ? 'Seferlerin herkese açık.' : 'Seferlerin gizli: yalnız sen görüyorsun.';
      cb.disabled = false; ozet().catch(() => {}); liste(); });
  }

  function sekmeCiz() {
    document.querySelectorAll('[data-sf-sekme]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.sfSekme === sec.sekme)));
    const u = new URL(location.href); if (sec.sekme === 'acik') u.searchParams.set('g', 'acik'); else u.searchParams.delete('g'); history.replaceState(null, '', u);
    $('#sf-ara').placeholder = sec.sekme === 'benim' ? 'Şehir, yük, araç ya da plaka ara' : 'Şehir, yük ya da araç ara';
  }

  // ---------------------------------------------------------------- olaylar
  document.querySelectorAll('[data-sf-suz]').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('[data-sf-suz]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    sec.suz = b.dataset.sfSuz; liste();
  }));
  document.querySelectorAll('[data-sf-sekme]').forEach((b) => b.addEventListener('click', () => { sec.sekme = b.dataset.sfSekme; sec.surucu = ''; sekmeCiz(); ozet().catch(() => {}); liste(); }));
  let bekle; $('#sf-ara').addEventListener('input', (e) => { clearTimeout(bekle); bekle = setTimeout(() => { sec.ara = e.target.value.trim(); liste(); }, 300); });
  $('#sf-daha').addEventListener('click', () => { sec.sayfa++; liste(true); });
  $('#sf-detay').addEventListener('close', () => { const u = new URL(location.href); u.searchParams.delete('id'); history.replaceState(null, '', u); });
  $('#sf-detay').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
  // İndirme sayısı (Discord log kanalı); indirmeyi geciktirmez, hata önemsiz
  document.querySelectorAll('[data-fleet-indir]').forEach((a) => a.addEventListener('click', () => { rpc('fleet_indirme_kaydet', { p_urun: 'fleet' }).catch(() => {}); }));

  (async () => {
    ss = await oturum();
    if (ss) ben = await rpc('fleet_benim').catch(() => null);
    if (!ss && !q.get('g')) sec.sekme = 'acik';   // misafir: yalnız herkese açık seferler
    if (sec.surucu) sec.sekme = 'acik';
    sekmeCiz(); ozet().catch(() => {}); liste(); uye();
    const id = q.get('id'); if (id) ac(id);
    setInterval(() => { if (!document.hidden && !$('#sf-detay').open && !sec.sayfa) { ozet().catch(() => {}); liste(); } }, 30000);
  })();
})();
