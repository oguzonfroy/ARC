/* ARC Translate girişi: üye onaylayınca tek kullanımlık kod bu bilgisayardaki uygulamaya (127.0.0.1) verilir. */
(() => {
  // Başka sitenin çerçevesinde "Bağlan" tıklatılamasın (GitHub Pages başlık veremez).
  if (window.top !== window.self) return;
  const { sb, $ } = window.ARC;
  const q = new URLSearchParams(location.search);
  const c = q.get('c') || '', s = q.get('s') || '', k = q.get('k') || '';
  const goster = (id, g) => { $(id).hidden = !g; };
  const hata = (m) => { goster('#bekle', false); goster('#onay', false); $('#mesaj').textContent = m; };
  const gecerli = /^[A-Za-z0-9_-]{43}$/.test(c) && /^[A-Za-z0-9_-]{43}$/.test(s) && /^[0-9]{4,5}$/.test(k) && Number(k) >= 1024 && Number(k) <= 65535;
  if (!gecerli) return hata('Bu bağlantı geçersiz. ARC Translate\'ten yeniden giriş yapmayı dene.');
  const yon = `http://127.0.0.1:${k}/donus`;
  const don = (ek) => { location.replace(`${yon}?${new URLSearchParams({ ...ek, state: s })}`); };
  const buraya = `/translate/baglan.html?c=${c}&s=${s}&k=${k}`;
  const giris = (mod) => location.replace(`/hesap/giris.html?donus=${encodeURIComponent(buraya)}${mod ? '&mod=kayit' : ''}`);

  sb.auth.getUser().then(async ({ data, error }) => {
    if (error || !data.user) return giris(q.get('mod') === 'kayit');
    $('#kim').textContent = data.user.email || 'ARC';
    goster('#bekle', false); goster('#onay', true); $('#izin').focus();
  }).catch(() => hata('Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.'));

  $('#izin').onclick = async () => {
    $('#izin').disabled = true; $('#mesaj').textContent = '';
    const { data, error } = await sb.rpc('uygulama_kod_ver', { p_challenge: c, p_redirect: yon });
    if (error) { if (error.code === '42501') return giris(false); $('#izin').disabled = false; $('#mesaj').textContent = 'Bağlanılamadı. Tekrar dene.'; return; }
    if (data.durum === 'ok') return don({ code: data.kod });
    $('#izin').disabled = false;
    $('#mesaj').textContent = { kapali: 'ARC Translate şu an kapalı testte.', engelli: 'Bu hesap engellenmiş. Discord\'dan bize yaz.', yavas: 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.', silinmis: 'Bu hesap silinmiş.' }[data.durum] || 'Bağlanılamadı. Uygulamadan yeniden dene.';
  };
  $('#ret').onclick = () => don({ error: 'reddedildi' });
  $('#baska').onclick = async (e) => { e.preventDefault(); await sb.auth.signOut(); giris(false); };
})();
