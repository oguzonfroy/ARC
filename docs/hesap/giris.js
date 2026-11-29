(() => {
  const { sb, $, mesaj, turkce, KOK, mesgul, donus, saglayicilar, TIKTOK_URL } = window.ARC;
  const q = new URLSearchParams(location.search);
  const HESABIM = location.origin + KOK;
  // ?donus=/yol: girişten sonra o sayfaya dön (Google/TikTok dönüşü de hesap/ sayfasından buraya yönlenir)
  if (q.has('donus')) donus.kaydet(q.get('donus'));
  const bitir = () => location.replace(donus.al() || KOK);
  if (donus.oku()) $('#misafir').href = donus.oku();

  let mod = ['kayit', 'sifirla'].includes(q.get('mod')) ? q.get('mod') : 'giris';
  if (q.get('hata')) $('#ust-hata').textContent = q.get('hata').slice(0, 200);
  sb.auth.getSession().then(({ data }) => { if (data.session) bitir(); });

  const METIN = {
    giris: { baslik: 'Giriş yap', aciklama: 'ARC hesabınla devam et.', gonder: 'Giriş yap', degis: 'Hesap oluştur', title: 'Giriş yap' },
    kayit: { baslik: 'Hesap oluştur', aciklama: 'Ücretsiz ARC hesabını aç. E-posta doğrulaması gerekmez.', gonder: 'Hesap oluştur', degis: 'Giriş yap', title: 'Hesap oluştur' },
    sifirla: { baslik: 'Şifremi unuttum', aciklama: 'E-postanı yaz, sıfırlama bağlantısı gönderelim.', gonder: 'Bağlantı gönder', degis: 'Girişe dön', title: 'Şifre sıfırla' },
  };
  function modu_ciz(odakla) {
    const m = METIN[mod];
    $('#baslik').textContent = m.baslik;
    $('#aciklama').textContent = m.aciklama;
    $('#gonder').textContent = m.gonder;
    $('#mod-degis').textContent = m.degis;
    document.title = `${m.title} · ARC`;
    $('#ad-alan').classList.toggle('gizli', mod !== 'kayit');
    $('#sifre-alan').classList.toggle('gizli', mod === 'sifirla');
    $('#unuttum-satir').classList.toggle('gizli', mod !== 'giris');
    $('#saglayicilar').classList.toggle('gizli', mod === 'sifirla');
    $('#sifre').autocomplete = mod === 'kayit' ? 'new-password' : 'current-password';
    $('#sifre').placeholder = mod === 'kayit' ? 'En az 8 karakter' : '';
    mesaj($('#mesaj'), '');
    const u = new URL(location.href);
    mod === 'giris' ? u.searchParams.delete('mod') : u.searchParams.set('mod', mod);
    history.replaceState(null, '', u);
    if (odakla) (mod === 'kayit' ? $('#ad') : $('#eposta')).focus();
  }
  $('#mod-degis').onclick = () => { mod = mod === 'giris' ? 'kayit' : 'giris'; modu_ciz(true); };
  $('#unuttum').onclick = () => { mod = 'sifirla'; modu_ciz(true); };
  modu_ciz(false);

  $('#goz').onclick = () => {
    const acik = $('#sifre').type === 'password';
    $('#sifre').type = acik ? 'text' : 'password';
    $('#sifre').classList.toggle('sifre-acik', acik);
    $('#goz').setAttribute('aria-pressed', String(acik));
    $('#goz').setAttribute('aria-label', acik ? 'Şifreyi gizle' : 'Şifreyi göster');
  };

  // Sağlayıcılar: yalnız gerçekten kapalı olan "Yakında" etiketi alır
  const durum = { google: false, tiktok: false };
  saglayicilar().then((s) => {
    for (const ad of ['google', 'tiktok']) {
      durum[ad] = s[ad];
      const el = $(`#${ad}`);
      el.removeAttribute('data-durum');
      if (s[ad]) { el.removeAttribute('aria-disabled'); if (ad === 'tiktok') el.href = TIKTOK_URL; }
      else { el.setAttribute('aria-disabled', 'true'); $(`#${ad}-not`).classList.remove('gizli'); }
    }
  });
  const kapali = (ad) => mesaj($('#mesaj'), `${ad} ile giriş yakında açılacak. Şimdilik e-posta ile devam edebilirsin.`, 'hata');
  $('#google').onclick = async (e) => {
    e.preventDefault();
    if (!durum.google) return kapali('Google');
    const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: HESABIM } });
    if (error) mesaj($('#mesaj'), turkce(error), 'hata');
  };
  $('#tiktok').onclick = (e) => { if (!durum.tiktok) { e.preventDefault(); kapali('TikTok'); } };

  const hataGoster = (alan, metin) => { alan.setAttribute('aria-invalid', 'true'); alan.focus(); mesaj($('#mesaj'), metin, 'hata'); };
  for (const id of ['#eposta', '#sifre']) $(id).addEventListener('input', () => $(id).removeAttribute('aria-invalid'));

  $('#form').onsubmit = async (e) => {
    e.preventDefault();
    const eposta = $('#eposta').value.trim(), sifre = $('#sifre').value, btn = $('#gonder');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta)) return hataGoster($('#eposta'), 'Geçerli bir e-posta adresi yaz.');
    if (mod !== 'sifirla' && sifre.length < 8) return hataGoster($('#sifre'), 'Şifre en az 8 karakter olmalı.');
    mesaj($('#mesaj'), '');
    mesgul(btn, true, { giris: 'Giriş yapılıyor…', kayit: 'Hesap açılıyor…', sifirla: 'Gönderiliyor…' }[mod]);
    try {
      if (mod === 'sifirla') {
        const { error } = await sb.auth.resetPasswordForEmail(eposta, { redirectTo: `${location.origin}${KOK}sifre.html` });
        if (error && /rate|limit/i.test(error.message)) throw error;
        mesaj($('#mesaj'), 'Bu e-postayla bir hesap varsa sıfırlama bağlantısı gönderildi. Gereksiz (spam) klasörüne de bak.', 'ok');
      } else if (mod === 'kayit') {
        const ad = $('#ad').value.trim().slice(0, 40);
        const { data, error } = await sb.auth.signUp({ email: eposta, password: sifre, options: { data: ad ? { ad } : {}, emailRedirectTo: HESABIM } });
        if (error) throw error;
        // Aynı e-posta zaten kayıtlıysa Supabase hata yerine kimliksiz kullanıcı döndürür
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw new Error('already registered');
        if (!data.session) { mesgul(btn, false); mod = 'giris'; modu_ciz(false); mesaj($('#mesaj'), 'Hesabın açıldı. Şimdi giriş yapabilirsin.', 'ok'); return; }
        mesaj($('#mesaj'), 'Hesabın açıldı, yönlendiriliyorsun…', 'ok');
        location.replace(donus.oku() ? donus.al() : `${KOK}?yeni=1`);
        return;
      } else {
        const { error } = await sb.auth.signInWithPassword({ email: eposta, password: sifre });
        if (error) throw error;
        mesaj($('#mesaj'), 'Giriş yapıldı, yönlendiriliyorsun…', 'ok');
        bitir();
        return;
      }
    } catch (err) {
      mesaj($('#mesaj'), turkce(err), 'hata');
    }
    mesgul(btn, false);
  };
})();
