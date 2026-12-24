/* Free Access sayfasındaki durum kutusu. Değerler yalnız sunucudan (ucretsiz_durum); örnek ya da tahmini süre gösterilmez.
   Oturum bu sitenin localStorage'ında (hesap/ sayfaları yeniler); süresi dolmuşsa Hesabım'a yönlendirir. */
(() => {
  'use strict';
  const SB = 'https://vzibpccxwknhakzgmxfy.supabase.co', ANAHTAR = 'sb_publishable_jGZPav4_4lXkdlf7ZRFnoA_19FXcP_p';
  const $ = (s) => document.querySelector(s);
  let o = null;
  try { o = JSON.parse(localStorage.getItem('sb-vzibpccxwknhakzgmxfy-auth-token') || 'null'); } catch {}
  if (!o || !o.user || !o.access_token) return; // girişsiz: "Hemen başla" kutusu kalır
  $('.fa-k-girissiz').hidden = true; $('.fa-k-girisli').hidden = false;
  const DURUM = { bekliyor: 'Hazır, etkinleştirilmedi', aktif: 'Aktif', doldu: 'Süresi doldu', iptal: 'İptal edildi' };
  const saat = (ms) => { const dk = Math.ceil(ms / 60000); return dk >= 60 ? `${Math.floor(dk / 60)} sa ${dk % 60} dk` : `${dk} dk`; };
  const yaz = (sec, t) => { $(sec).textContent = t; };
  if (o.expires_at && o.expires_at * 1000 < Date.now()) {
    yaz('#fk-durum', 'Oturum yenilenmeli'); yaz('#fk-not', 'Durumunu görmek için Hesabım sayfasını aç; oturumun orada yenilenir.'); return;
  }
  fetch(`${SB}/rest/v1/rpc/ucretsiz_durum`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: ANAHTAR, Authorization: 'Bearer ' + o.access_token }, body: '{}' })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((d) => {
      if (!d || !d.now) throw 0;
      const simdi = Date.parse(d.now), k = d.key;
      if (!d.acik) { yaz('#fk-durum', 'Free Access şu an kapalı'); return; }
      if (d.engelli) { yaz('#fk-durum', 'Hesap Free Access\'e kapalı'); yaz('#fk-not', 'Destek için Discord\'dan yaz.'); return; }
      if (!d.dogrulandi) { yaz('#fk-durum', 'E-posta doğrulaması bekliyor'); yaz('#fk-not', 'Hesabım › Free Access\'te e-postanı doğrula; keyin hemen hazırlanır.'); }
      else yaz('#fk-durum', k ? DURUM[k.durum] || k.durum : 'Hesabım › Free Access\'i açınca hazırlanır');
      if (k && k.durum === 'aktif' && k.bitis) yaz('#fk-kalan', saat(Math.max(0, Date.parse(k.bitis) - simdi)));
      else if (k && k.durum === 'bekliyor') yaz('#fk-kalan', `${saat(k.sure_dk * 60000)} (etkinleştirince başlar)`);
      else yaz('#fk-kalan', 'Yok');
      yaz('#fk-hak', d.sonraki_hak && Date.parse(d.sonraki_hak) > simdi
        ? new Date(Date.parse(d.sonraki_hak)).toLocaleString(window.ARC_DIL?.yerel || 'tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
        : d.dogrulandi ? 'Şimdi kullanılabilir' : '—');
    })
    .catch(() => { yaz('#fk-durum', 'Durum alınamadı'); yaz('#fk-not', 'Hesabım sayfasından tekrar dene.'); });
})();
