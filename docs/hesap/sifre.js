(() => {
  const { sb, $, mesaj, turkce, KOK, mesgul } = window.ARC;
  // E-postadaki bağlantı oturumu adres çubuğuyla getirir (supabase.js bunu otomatik alır)
  sb.auth.getSession().then(({ data }) => {
    if (!data.session) mesaj($('#mesaj'), 'Bağlantının süresi dolmuş olabilir. Giriş sayfasından yeni bağlantı iste.', 'hata');
  });
  $('#form').onsubmit = async (e) => {
    e.preventDefault();
    const s = $('#sifre').value, btn = $('#gonder');
    if (s.length < 8) { $('#sifre').focus(); return mesaj($('#mesaj'), 'Şifre en az 8 karakter olmalı.', 'hata'); }
    if (s !== $('#sifre2').value) { $('#sifre2').focus(); return mesaj($('#mesaj'), 'Şifreler aynı değil.', 'hata'); }
    mesgul(btn, true, 'Kaydediliyor…');
    const { error } = await sb.auth.updateUser({ password: s });
    if (error) { mesgul(btn, false); return mesaj($('#mesaj'), turkce(error), 'hata'); }
    mesaj($('#mesaj'), 'Şifren değişti. Yönlendiriliyorsun…', 'ok');
    setTimeout(() => location.replace(KOK), 900);
  };
})();
