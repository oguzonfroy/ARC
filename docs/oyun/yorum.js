/* /oyun/ sayfası: oyunu isteyince açar, yorumları gösterir ve gönderir. */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s), OYUN = 'planlandigi-gibi';
  const SB = 'https://vzibpccxwknhakzgmxfy.supabase.co', ANAHTAR = 'sb_publishable_jGZPav4_4lXkdlf7ZRFnoA_19FXcP_p'; // genel anahtar; yetki sunucudaki işlevlerde
  const yap = (ad, sinif, metin) => { const e = document.createElement(ad); if (sinif) e.className = sinif; if (metin !== undefined) e.textContent = metin; return e; };

  /* ---- oyun: 20 MB'lık klasör yalnız düğmeye basınca inmeye başlar ---- */
  const kutu = $('#oyun-kutu'), form = $('#yorum-form'), metin = $('#yorum-metin'); let cerceve = null;
  $('#oyun-ac').addEventListener('click', () => {
    cerceve = document.createElement('iframe'); cerceve.src = '/oyun/oyna/'; cerceve.title = 'Planlandığı Gibi, tarayıcı denemesi'; cerceve.allow = 'fullscreen; autoplay'; cerceve.allowFullscreen = true;
    cerceve.addEventListener('load', () => cerceve.contentWindow.focus()); kutu.replaceChildren(cerceve); kutu.scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  // ana sayfadan "Tarayıcıda oyna" ile gelen: oyun kendiliğinden açılır (telefonda açılmaz)
  if (location.hash === '#oyna' && !matchMedia('(hover: none) and (pointer: coarse)').matches) Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => { if (!cerceve) $('#oyun-ac').click(); });
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || !cerceve || e.source !== cerceve.contentWindow || e.data?.oyun !== OYUN || e.data.ne !== 'yorum') return;
    form.scrollIntoView({ block: 'center' }); metin.focus({ preventScroll: true });
  });
  const kopya = $('#oyun-kopya'); kopya.addEventListener('click', async () => { try { await navigator.clipboard.writeText('https://arcappss.com.tr/oyun/'); kopya.textContent = 'Kopyalandı'; } catch { kopya.textContent = 'arcappss.com.tr/oyun'; } });

  /* ---- sunucu: üye değilse genel anahtar, üyeyse hesabın kendi oturumu ---- */
  let hesap = null;
  const betik = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  const uye = () => { try { return !!JSON.parse(localStorage.getItem('sb-vzibpccxwknhakzgmxfy-auth-token') || 'null')?.user; } catch { return false; } };
  const jeton = async () => { if (!uye()) return ''; try { hesap ??= (async () => { if (!window.supabase) await betik('/hesap/supabase.js'); if (!window.ARC) await betik('/hesap/ortak.js'); return window.ARC.sb; })(); return (await (await hesap).auth.getSession()).data.session?.access_token || ''; } catch { return ''; } };
  const cagir = async (ad, govde) => {
    const j = await jeton(), b = { 'Content-Type': 'application/json', apikey: ANAHTAR }; if (j) b.Authorization = 'Bearer ' + j;
    const r = await fetch(`${SB}/rest/v1/rpc/${ad}`, { method: 'POST', headers: b, body: JSON.stringify(govde), signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(r.status); return r.json();
  };

  /* ---- liste ---- */
  const liste = $('#yorum-liste'), ozet = $('#yorum-ozet'), devam = $('#yorum-devam'); let enEski = null;
  const tarih = (t) => { const d = new Date(t), dk = (Date.now() - d) / 60000; if (dk < 1) return 'az önce'; if (dk < 60) return Math.floor(dk) + ' dakika önce'; if (dk < 1440) return Math.floor(dk / 60) + ' saat önce'; return d.toLocaleDateString(window.ARC_DIL?.yerel || 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }); };
  const yildizlar = (n) => { const s = yap('span', 'yildiz', '★'.repeat(n) + '☆'.repeat(5 - n)); s.setAttribute('role', 'img'); s.setAttribute('aria-label', `5 üzerinden ${n}`); return s; };
  const aynen = (e) => { e.setAttribute('translate', 'no'); return e; }; // insanların yazdığı, sitenin sözlüğünden geçmez
  const ciz = (y) => {
    const a = yap('article', 'yorum-tek'), k = yap('div', 'yorum-kim'); const kim = yap('b', '', y.ad); k.append(y.ad === 'Misafir' ? kim : aynen(kim)); if (y.ekip) k.append(yap('span', 'rz', 'Geliştirici')); if (y.puan) k.append(yildizlar(y.puan));
    const t = yap('time', '', tarih(y.tarih)); t.dateTime = y.tarih; k.append(t);
    if (y.silebilir) { const s = yap('button', '', 'Sil'); s.type = 'button'; let emin = 0; s.addEventListener('click', async () => { if (!emin) { emin = 1; s.textContent = 'Silinsin mi?'; setTimeout(() => { emin = 0; s.textContent = 'Sil'; }, 4000); return; } s.disabled = true; try { const r = await cagir('oyun_yorum_sil', { p_id: y.id }); if (r.status !== 'ok') throw 0; await getir(); } catch { s.disabled = false; s.textContent = 'Silinemedi'; } }); k.append(s); }
    a.append(k, aynen(yap('p', '', y.metin))); return a;
  };
  async function getir(once = null, yeni = null) {
    const r = await cagir('oyun_yorum_liste', { p_oyun: OYUN, p_once: once }); if (r.status !== 'ok') throw new Error(r.status);
    const l = r.yorumlar.map((y) => { const a = ciz(y); if (y.id === yeni) a.classList.add('yeni'); return a; });
    if (once) liste.append(...l); else liste.replaceChildren(...(l.length ? l : [yap('p', 'yorum-bos', 'Henüz yorum yok. İlkini sen yaz.')]));
    if (r.yorumlar.length) enEski = r.yorumlar.at(-1).id; devam.hidden = r.yorumlar.length < 20 || liste.querySelectorAll('.yorum-tek').length >= r.toplam;
    ozet.replaceChildren(); if (r.puanlayan) ozet.append(yildizlar(Math.round(r.ortalama)), yap('b', '', Number(r.ortalama).toLocaleString(window.ARC_DIL?.yerel || 'tr-TR') + ' / 5')); if (r.toplam) ozet.append(yap('span', '', r.toplam + ' yorum'));
  }
  const olmadi = () => { const p = yap('p', 'yorum-bos', 'Yorumlar şu an açılamadı. '), b = yap('button', 'btn btn-ikinci btn-kucuk', 'Tekrar dene'); b.type = 'button'; b.addEventListener('click', () => getir().catch(olmadi)); p.append(b); liste.replaceChildren(p); devam.hidden = true; };
  devam.addEventListener('click', async () => { devam.disabled = true; try { await getir(enEski); } catch { devam.textContent = 'Açılamadı, tekrar dene'; } devam.disabled = false; });
  getir().catch(olmadi);

  /* ---- yazma ---- */
  const msg = $('#yorum-msg'), dugme = $('#yorum-gonder'), say = $('#yorum-say'), puanlar = [...form.querySelectorAll('.puan input')], puanSil = $('#puan-sil');
  const soyle = (m, tur) => { msg.textContent = m; msg.className = 'yorum-msg ' + tur; };
  const puan = () => +(puanlar.find((p) => p.checked)?.value || 0);
  const boyaPuan = (n = puan()) => { puanlar.forEach((p) => { const e = p.nextElementSibling, d = +p.value <= n; e.classList.toggle('dolu', d); }); puanSil.hidden = !puan(); };
  puanlar.forEach((p) => { p.addEventListener('change', () => boyaPuan()); p.nextElementSibling.addEventListener('pointerenter', () => boyaPuan(+p.value)); p.nextElementSibling.addEventListener('pointerleave', () => boyaPuan()); });
  puanSil.addEventListener('click', () => { puanlar.forEach((p) => { p.checked = false; }); boyaPuan(); });
  const sayYaz = () => { say.textContent = metin.value.length + ' / 1000'; metin.removeAttribute('aria-invalid'); }; metin.addEventListener('input', sayYaz); sayYaz(); boyaPuan();
  const HATA = { limit: 'Çok hızlı yazıyorsun. Bir dakika bekleyip tekrar gönder.', link: 'Yoruma bağlantı eklenemiyor. Bağlantıyı silip tekrar gönder.', bad_name: 'Bu ad kullanılamıyor. Başka bir ad yaz.', tekrar: 'Aynı yorum zaten gönderilmiş.', bad_text: 'Yorum en az 3, en çok 1000 harf olmalı.' };
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (dugme.disabled) return; const m = metin.value.trim();
    if (m.length < 3) { soyle('Önce birkaç kelime yaz.', 'err'); metin.setAttribute('aria-invalid', 'true'); metin.focus(); return; }
    dugme.disabled = true; dugme.textContent = 'Gönderiliyor'; soyle('', '');
    try {
      const r = await cagir('oyun_yorum_ekle', { p_oyun: OYUN, p_ad: $('#yorum-ad').value.trim(), p_metin: m, p_puan: puan() || null, p_adres: $('#yorum-adres').value });
      if (r.status !== 'ok') { soyle(HATA[r.status] || 'Yorum gönderilemedi. Biraz sonra tekrar dene.', 'err'); return; }
      metin.value = ''; sayYaz(); puanlar.forEach((p) => { p.checked = false; }); boyaPuan(); soyle('Yorumun yayında. Teşekkürler!', 'ok'); getir(null, r.id).catch(olmadi);
    } catch { soyle('Sunucuya ulaşılamadı. Yazdıkların duruyor, tekrar dene.', 'err'); } finally { dugme.disabled = false; dugme.textContent = 'Yorumu gönder'; }
  });
})();
