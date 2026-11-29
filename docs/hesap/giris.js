(() => {
  const { sb, $, mesaj, turkce, KOK } = window.ARC;
  const q = new URLSearchParams(location.search);
  const HESABIM = location.origin + KOK;
  let kayit = q.get('mod') === 'kayit';

  if (q.get('hata')) $('#ust-hata').textContent = q.get('hata').slice(0, 200);
  sb.auth.getSession().then(({ data }) => { if (data.session) location.replace(KOK); });

  // Google sağlayıcısı panelde açılmamışsa düğmeyi pasif göster
  fetch('https://vzibpccxwknhakzgmxfy.supabase.co/auth/v1/settings', { headers: { apikey: 'sb_publishable_jGZPav4_4lXkdlf7ZRFnoA_19FXcP_p' } })
    .then((r) => r.json()).then((a) => {
      if (!a?.external?.google) { $('#google-not').textContent = 'henüz açılmadı'; $('#google').setAttribute('aria-disabled', 'true'); }
    }).catch(() => {});

  $('#google').onclick = async (e) => {
    e.preventDefault();
    if ($('#google').getAttribute('aria-disabled') === 'true') { mesaj($('#mesaj'), 'Google ile giriş henüz açılmadı. E-posta ile devam edebilirsin.', 'hata'); return; }
    const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: HESABIM } });
    if (error) mesaj($('#mesaj'), turkce(error), 'hata');
  };

  function modu_ciz() {
    $('#baslik').textContent = kayit ? 'Hesap oluştur' : 'Giriş yap';
    $('#gonder').textContent = kayit ? 'Hesap oluştur' : 'Giriş yap';
    $('#sek-giris').setAttribute('aria-selected', String(!kayit));
    $('#sek-kayit').setAttribute('aria-selected', String(kayit));
    $('#ad-alan').classList.toggle('gizli', !kayit);
    $('#unuttum-satir').classList.toggle('gizli', kayit);
    $('#sifre').autocomplete = kayit ? 'new-password' : 'current-password';
    mesaj($('#mesaj'), kayit ? 'Şifre en az 8 karakter. E-posta doğrulaması gerekmez; hesabın hemen açılır.' : '');
  }
  $('#sek-giris').onclick = () => { kayit = false; modu_ciz(); };
  $('#sek-kayit').onclick = () => { kayit = true; modu_ciz(); };
  modu_ciz();

  $('#form').onsubmit = async (e) => {
    e.preventDefault();
    const eposta = $('#eposta').value.trim(), sifre = $('#sifre').value, btn = $('#gonder');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta)) { mesaj($('#mesaj'), 'Geçerli bir e-posta adresi yaz.', 'hata'); return; }
    if (sifre.length < 8) { mesaj($('#mesaj'), 'Şifre en az 8 karakter olmalı.', 'hata'); return; }
    btn.disabled = true;
    try {
      if (kayit) {
        const ad = $('#ad').value.trim().slice(0, 40);
        const { data, error } = await sb.auth.signUp({ email: eposta, password: sifre, options: { data: ad ? { ad } : {}, emailRedirectTo: HESABIM } });
        if (error) throw error;
        // Aynı e-posta zaten kayıtlıysa Supabase hata yerine kimliksiz kullanıcı döndürür
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw new Error('already registered');
        if (!data.session) { mesaj($('#mesaj'), 'Hesabın açıldı. Giriş yap sekmesinden giriş yapabilirsin.', 'ok'); btn.disabled = false; return; }
        location.replace(`${KOK}?yeni=1`);
      } else {
        const { error } = await sb.auth.signInWithPassword({ email: eposta, password: sifre });
        if (error) throw error;
        location.replace(KOK);
      }
    } catch (err) {
      mesaj($('#mesaj'), turkce(err), 'hata');
      btn.disabled = false;
    }
  };

  $('#unuttum').onclick = async () => {
    const eposta = $('#eposta').value.trim();
    if (!eposta) { mesaj($('#mesaj'), 'Önce e-posta adresini yaz.', 'hata'); return; }
    const { error } = await sb.auth.resetPasswordForEmail(eposta, { redirectTo: `${location.origin}${KOK}sifre.html` });
    if (error && /rate|limit/i.test(error.message)) { mesaj($('#mesaj'), turkce(error), 'hata'); return; }
    mesaj($('#mesaj'), 'Bu e-postayla bir hesap varsa sıfırlama bağlantısı gönderildi. Gereksiz (spam) klasörüne de bak.', 'ok');
  };
})();
