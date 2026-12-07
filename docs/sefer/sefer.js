/* ARC Sefer sayfası (/sefer/): herkese açık sefer listesi, sıralama, sefer ayrıntısı (X/Z rota izi), üye yorumları.
   Okuma: sefer_liste / sefer_detay / sefer_istatistik (anon). Yazma: sefer_yorum_ekle / sefer_yorum_sil / sefer_benim — sunucu
   oturum ister (misafirde 401); burada düğmeyi gizlemek yalnız kolaylık. Metinler textContent ile basılır. */
(() => {
  const URL_ = 'https://vzibpccxwknhakzgmxfy.supabase.co';
  const ANAHTAR = 'sb_publishable_jGZPav4_4lXkdlf7ZRFnoA_19FXcP_p';
  if (!window.supabase) return;
  const sb = window.supabase.createClient(URL_, ANAHTAR, { auth: { flowType: 'implicit', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  const $ = (s, k = document) => k.querySelector(s);
  const el = (etiket, sinif, metin) => { const e = document.createElement(etiket); if (sinif) e.className = sinif; if (metin != null) e.textContent = metin; return e; };
  const sayi = (n, k = 0) => (n == null || Number.isNaN(Number(n)) ? '—' : Number(n).toLocaleString('tr-TR', { minimumFractionDigits: k, maximumFractionDigits: k }));
  const once = (ms) => { if (!ms) return ''; const s = Math.max(0, (Date.now() - Number(ms)) / 1000);
    return s < 60 ? 'az önce' : s < 3600 ? `${Math.floor(s / 60)} dk önce` : s < 86400 ? `${Math.floor(s / 3600)} sa önce` : new Date(Number(ms)).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }); };
  const GECERSIZ = 'Geçersiz yük · 5 saniye içinde 125 km/sa altına inilmedi';
  const DURUM = { delivered: ['Teslim edildi', 'ok'], invalid: ['Geçersiz yük', 'err'], cancelled: ['İptal edildi', 'mute'], incomplete: ['Eksik kayıt', 'mute'] };
  const rozet = (s) => {
    if (s.durum === 'active') return s.canli ? ['Yolda', 'canli'] : ['Çevrimdışı', 'mute'];
    return DURUM[s.durum] || [s.durum, 'mute'];
  };

  const durumSec = { suz: '', ara: '', surucu: new URLSearchParams(location.search).get('surucu') || '', sayfa: 0 };
  let oturum = null;

  async function rpc(fn, args) { const { data, error } = await sb.rpc(fn, args); if (error) throw error; return data; }

  // ---------------------------------------------------------------- özet + sıralama
  async function ozet() {
    const d = await rpc('sefer_istatistik', durumSec.surucu ? { p_surucu: durumSec.surucu } : {});
    const kutu = $('#sf-ozet'); kutu.replaceChildren();
    for (const [ad, deger, sinif] of [['Doğrulanmış teslim', sayi(d.teslim)], ['Puanlanan km', sayi(d.km, 1)], ['Geçersiz yük', sayi(d.gecersiz), 'err'], ['Şu an yolda', sayi(d.aktif), 'canli']]) {
      const k = el('div', `sf-sayac ${sinif || ''}`); k.append(el('b', 'say', deger), el('span', '', ad)); kutu.append(k);
    }
    const bant = $('#sf-surucu-bant');
    if (durumSec.surucu && d.surucu) { bant.hidden = false; $('#sf-surucu-ad').textContent = d.surucu; } else bant.hidden = true;
    if (!durumSec.surucu) {
      const ol = $('#sf-sira'); ol.replaceChildren();
      if (!d.siralama.length) ol.append(el('li', 'mute', 'Henüz doğrulanmış teslim yok.'));
      d.siralama.forEach((x, i) => { const li = el('li'); const a = el('a', '', x.surucu); a.href = `?surucu=${encodeURIComponent(x.sid)}`;
        li.append(el('span', 'sf-sira-no say', String(i + 1)), a, el('span', 'say', `${sayi(x.km, 1)} km · ${x.teslim} teslim`)); ol.append(li); });
    }
  }

  // ---------------------------------------------------------------- liste
  function kart(s) {
    const li = el('li', `sf-kart ${s.durum === 'invalid' ? 'gecersiz' : ''}`);
    const btn = el('button', 'sf-kart-ic'); btn.type = 'button'; btn.addEventListener('click', () => ac(s.id));
    const ust = el('div', 'sf-kart-ust');
    const [r, rs] = rozet(s); const rz = el('span', `sf-rozet ${rs}`, r);
    const yol = el('div', 'sf-yol');
    const ucak = (sehir, firma) => { const d = el('div', 'sf-uc'); d.append(el('strong', '', sehir || '?'), el('span', 'mute', firma || '')); return d; };
    yol.append(ucak(s.nereden_sehir, s.nereden_firma), el('span', 'sf-ok', '→'), ucak(s.nereye_sehir, s.nereye_firma));
    ust.append(yol, rz);
    const yuk = el('p', 'sf-yuk'); yuk.append(el('b', '', s.yuk || 'Yük'), document.createTextNode(` · ${sayi(s.yuk_kg)} kg`));
    const arac = el('p', 'sf-arac mute', [s.arac, s.plaka].filter(Boolean).join(' · '));
    const dorse = el('p', 'sf-arac mute', (s.dorseler || []).length ? `Dorse: ${s.dorseler.join(', ')}` : 'Dorse yok');
    const olc = el('dl', 'sf-olcu');
    for (const [ad, deger, sinif] of [['Mesafe', `${sayi(s.km, 1)} km`], ['En yüksek hız', `${sayi(s.max_kmh, 0)} km/sa`, s.max_kmh > 125 ? 'err' : ''], ['Puanlanan', `${sayi(s.credited_km, 1)} km`]]) {
      const d = el('div', sinif); d.append(el('dt', '', ad), el('dd', 'say', deger)); olc.append(d);
    }
    btn.append(ust, yuk, arac, dorse, olc);
    if (s.durum === 'invalid') btn.append(el('p', 'sf-neden', GECERSIZ));
    else if (s.dogrulama === 'tutarsiz') btn.append(el('p', 'sf-neden uyari', 'Mesafe doğrulanamadı · sıralamaya eklenmedi'));
    else if (s.dogrulama === 'eksik' && s.durum === 'delivered') btn.append(el('p', 'sf-neden uyari', 'Eksik kayıt · sıralamaya eklenmedi'));
    const alt = el('div', 'sf-kart-alt');
    const sur = el('a', 'sf-surucu', s.surucu); sur.href = `?surucu=${encodeURIComponent(s.sid)}`;
    alt.append(sur, el('span', 'mute', `${once(s.guncel_ms)}${s.yorum ? ` · ${s.yorum} yorum` : ''}`));
    li.append(btn, alt);
    return li;
  }

  async function liste(ekle = false) {
    const ol = $('#sf-liste');
    if (!ekle) { durumSec.sayfa = 0; ol.replaceChildren(el('li', 'mute sf-bos', 'Seferler yükleniyor…')); }
    let d;
    try { d = await rpc('sefer_liste', { p_durum: durumSec.suz || null, p_surucu: durumSec.surucu || null, p_ara: durumSec.ara || null, p_sayfa: durumSec.sayfa }); }
    catch { ol.replaceChildren(el('li', 'mute sf-bos', 'Seferler şu an yüklenemedi. Biraz sonra yenile.')); return; }
    if (!ekle) ol.replaceChildren();
    if (!d.length && !ekle) ol.append(el('li', 'mute sf-bos', 'Bu süzgece uyan sefer yok.'));
    d.forEach((s) => ol.append(kart(s)));
    $('#sf-daha').hidden = d.length < 24;
  }

  // ---------------------------------------------------------------- ayrıntı
  function rota(nokta) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'sf-rota'); svg.setAttribute('role', 'img');
    if (nokta.length < 2) { svg.setAttribute('viewBox', '0 0 100 40'); svg.setAttribute('aria-label', 'Rota izi için yeterli konum yok'); return svg; }
    const xs = nokta.map((p) => p[0]), zs = nokta.map((p) => p[1]);
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const gen = Math.max(x1 - x0, z1 - z0, 1), pay = gen * 0.06;
    svg.setAttribute('viewBox', `${x0 - pay} ${z0 - pay} ${x1 - x0 + 2 * pay || 1} ${z1 - z0 + 2 * pay || 1}`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('aria-label', `Rota izi, ${nokta.length} konum`);
    const cizgi = document.createElementNS(svg.namespaceURI, 'polyline');
    cizgi.setAttribute('points', nokta.map((p) => `${p[0]},${p[1]}`).join(' '));
    cizgi.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.append(cizgi);
    for (const [p, s] of [[nokta[0], 'bas'], [nokta[nokta.length - 1], 'son']]) {
      const c = document.createElementNS(svg.namespaceURI, 'circle'); c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); c.setAttribute('r', gen * 0.018); c.setAttribute('class', s); svg.append(c);
    }
    return svg;
  }

  async function ac(id) {
    const dlg = $('#sf-detay'), ic = $('#sf-detay-ic');
    ic.replaceChildren(el('p', 'mute', 'Sefer yükleniyor…'));
    if (!dlg.open) dlg.showModal();
    const u = new URL(location.href); u.searchParams.set('id', id); history.replaceState(null, '', u);
    let s;
    try { s = await rpc('sefer_detay', { p_id: id }); } catch { s = null; }
    if (!s) { ic.replaceChildren(el('p', 'mute', 'Bu sefer bulunamadı ya da sahibi gizledi.')); return; }
    ic.replaceChildren();
    const [r, rs] = rozet(s);
    const bas = el('header', 'sf-d-bas');
    const h = el('h2', '', `${s.nereden_sehir || '?'} → ${s.nereye_sehir || '?'}`); h.id = 'sf-detay-baslik';
    bas.append(el('span', `sf-rozet ${rs}`, r), h, el('p', 'mute', `${s.nereden_firma || ''} → ${s.nereye_firma || ''}`));
    ic.append(bas);
    if (s.durum === 'invalid') ic.append(el('p', 'sf-neden', GECERSIZ));
    if (s.durum === 'active' && !s.canli) ic.append(el('p', 'sf-neden uyari', `Çevrimdışı · son konum ${once(s.guncel_ms)}`));
    const izgara = el('dl', 'sf-d-izgara');
    for (const [ad, deger, sinif] of [
      ['Sürücü', s.surucu], ['Yük', `${s.yuk || '—'} · ${sayi(s.yuk_kg)} kg`], ['Araç', s.arac || '—'], ['Plaka', s.plaka || '—'],
      ['Dorse', (s.dorseler || []).join(', ') || 'Dorse yok'], ['Gidilen mesafe', `${sayi(s.km, 1)} km`], ['Planlanan', `${sayi(s.planlanan_km)} km`],
      ['En yüksek hız', `${sayi(s.max_kmh, 1)} km/sa`, s.max_kmh > 125 ? 'err' : ''], ['Puanlanan km', `${sayi(s.credited_km, 1)} km`],
      ['Konum izinden', `${sayi(s.km_rota, 1)} km`], ['Başlangıç', s.baslangic_ms ? new Date(Number(s.baslangic_ms)).toLocaleString('tr-TR') : '—'], ['Oyun', s.oyun || '—']]) {
      const d = el('div', sinif); d.append(el('dt', '', ad), el('dd', 'say', deger)); izgara.append(d);
    }
    const sekil = el('figure', 'sf-rota-kap'); sekil.append(rota(s.rota || []), el('figcaption', 'mute', 'Rota izi oyunun X/Z koordinatlarıyla çizilir; harita projeksiyonu değildir.'));
    const ikili = el('div', 'sf-d-ikili'); ikili.append(sekil, izgara); ic.append(ikili);
    ic.append(yorumlar(s));
  }

  function yorumlar(s) {
    const bol = el('section', 'sf-yorumlar'); bol.append(el('h3', '', `Yorumlar (${s.yorumlar.length})`));
    const ol = el('ol');
    if (!s.yorumlar.length) ol.append(el('li', 'mute', 'Henüz yorum yok.'));
    for (const y of s.yorumlar) {
      const li = el('li'); const ust = el('div', 'sf-y-ust'); ust.append(el('b', '', y.surucu), el('span', 'mute', new Date(y.tarih).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })));
      if (y.benim) { const sil = el('button', 'sf-y-sil', 'Sil'); sil.type = 'button'; sil.addEventListener('click', async () => { await rpc('sefer_yorum_sil', { p_id: y.id }).catch(() => {}); ac(s.id); }); ust.append(sil); }
      li.append(ust, el('p', '', y.metin)); ol.append(li);
    }
    bol.append(ol);
    if (oturum) {
      const f = el('form', 'sf-y-form'); const ta = el('textarea'); ta.maxLength = 500; ta.rows = 3; ta.required = true; ta.placeholder = 'Bu sefer hakkında yaz'; ta.setAttribute('aria-label', 'Yorum');
      const msg = el('p', 'sf-y-msg mute'); msg.setAttribute('aria-live', 'polite');
      const gonder = el('button', 'btn btn-ana btn-kucuk', 'Yorum gönder'); gonder.type = 'submit';
      f.append(ta, el('div', 'sf-y-alt'), msg); f.children[1].append(el('span', 'mute', 'En çok 500 karakter'), gonder);
      f.addEventListener('submit', async (e) => { e.preventDefault(); gonder.disabled = true;
        try { const d = await rpc('sefer_yorum_ekle', { p_sefer: s.id, p_metin: ta.value });
          if (d.status === 'ok') return ac(s.id);
          msg.textContent = d.status === 'limit' ? 'Çok hızlı yazıyorsun, biraz bekle.' : 'Yorum gönderilemedi.'; }
        catch (err) { msg.textContent = /giris_gerekli|JWT|401/i.test(String(err?.message || err?.code)) ? 'Oturumun kapanmış. Yeniden giriş yap.' : 'Yorum gönderilemedi.'; }
        gonder.disabled = false; });
      bol.append(f);
    } else {
      const p = el('p', 'sf-y-giris'); const a = el('a', 'btn btn-ikinci btn-kucuk', 'Giriş yap');
      a.href = `/hesap/giris.html?donus=${encodeURIComponent(`/sefer/?id=${s.id}`)}`;
      p.append(el('span', 'mute', 'Yorum yazmak için ARC hesabınla giriş yap.'), a); bol.append(p);
    }
    return bol;
  }

  // ---------------------------------------------------------------- üye: görünürlük
  async function uye() {
    const kutu = $('#sf-uye');
    if (!oturum) return;
    let d; try { d = await rpc('sefer_benim', {}); } catch { return; }
    if (!d.surucu) return;
    kutu.hidden = false;
    const cb = $('#sf-gorunur'); cb.checked = d.gorunur;
    $('#sf-benim').href = `?surucu=${encodeURIComponent(d.sid)}`;
    cb.addEventListener('change', async () => { cb.disabled = true; try { await rpc('sefer_benim', { p_gorunur: cb.checked }); } catch { cb.checked = !cb.checked; } cb.disabled = false; ozet(); liste(); });
  }

  // ---------------------------------------------------------------- olaylar
  document.querySelectorAll('[data-sf-suz]').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('[data-sf-suz]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    durumSec.suz = b.dataset.sfSuz; liste();
  }));
  let bekle; $('#sf-ara').addEventListener('input', (e) => { clearTimeout(bekle); bekle = setTimeout(() => { durumSec.ara = e.target.value.trim(); liste(); }, 300); });
  $('#sf-daha').addEventListener('click', () => { durumSec.sayfa++; liste(true); });
  $('#sf-detay').addEventListener('close', () => { const u = new URL(location.href); u.searchParams.delete('id'); history.replaceState(null, '', u); });
  $('#sf-detay').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });

  (async () => {
    try { const { data } = await sb.auth.getSession(); oturum = data.session; } catch {}
    ozet().catch(() => {}); liste(); uye();
    const id = new URLSearchParams(location.search).get('id'); if (id) ac(id);
    setInterval(() => { if (!document.hidden && !$('#sf-detay').open && !durumSec.sayfa) { ozet().catch(() => {}); liste(); } }, 30000);
  })();
})();
