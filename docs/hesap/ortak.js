/* ARC site hesabı: Supabase Auth istemcisi + küçük yardımcılar. supabase.js (MIT, @supabase/supabase-js 2.119.1) önce yüklenir. */
window.ARC = (() => {
  const URL_ = 'https://vzibpccxwknhakzgmxfy.supabase.co';
  const ANAHTAR = 'sb_publishable_jGZPav4_4lXkdlf7ZRFnoA_19FXcP_p'; // genel (publishable) anahtar; yetki RLS'te
  const sb = window.supabase.createClient(URL_, ANAHTAR, { auth: { flowType: 'implicit', persistSession: true, detectSessionInUrl: true, autoRefreshToken: true } });
  const $ = (s) => document.querySelector(s);
  const mesaj = (el, metin, tur = '') => { el.textContent = metin; el.className = `mesaj ${tur}`; };
  const KOK = new URL('./', document.currentScript.src).pathname; // .../hesap/
  // Supabase'in İngilizce hatalarını Türkçeye çevir
  const SOZLUK = [
    [/invalid login credentials/i, 'E-posta veya şifre hatalı.'],
    [/already registered|already been registered|user_already_exists|email_exists/i, 'Bu e-postayla zaten bir hesap var. Giriş yapmayı dene.'],
    [/password should be at least|weak_password|weak password/i, 'Şifre çok zayıf: en az 8 karakter, harf ve rakam kullan.'],
    [/unable to validate email|invalid format|email_address_invalid/i, 'Geçerli bir e-posta adresi yaz.'],
    [/rate limit|too many|over_request_rate_limit|over_email_send_rate_limit/i, 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.'],
    [/email not confirmed/i, 'E-posta adresin henüz doğrulanmadı.'],
    [/signups not allowed|signup_disabled/i, 'Yeni kayıtlar şu an kapalı.'],
    [/same_password|should be different/i, 'Yeni şifre eskisinden farklı olmalı.'],
    [/failed to fetch|network/i, 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.'],
  ];
  const turkce = (h) => { const m = `${h?.code || ''} ${h?.message || h || ''}`; for (const [d, t] of SOZLUK) if (d.test(m)) return t; return 'Bir şeyler ters gitti. Tekrar dene.'; };

  // Düğme yükleniyor durumu: metni korur, döner simge gösterir
  const mesgul = (btn, acik, metin) => {
    if (acik) { btn.dataset.metin ??= btn.textContent; if (metin) btn.textContent = metin; btn.setAttribute('aria-busy', 'true'); btn.disabled = true; }
    else { if (btn.dataset.metin) btn.textContent = btn.dataset.metin; delete btn.dataset.metin; btn.removeAttribute('aria-busy'); btn.disabled = false; }
  };

  // Girişten sonra dönülecek sayfa (ör. ?donus=/oyun/). Yalnız aynı sitedeki, hesap/ dışındaki yollar kabul edilir.
  const DONUS_ANAHTAR = 'arc_donus';
  const donusTemizle = (d) => {
    if (!d) return '';
    try {
      const u = new URL(d, location.origin);
      if (u.origin !== location.origin || u.pathname.startsWith(KOK)) return '';
      return u.pathname + u.search + u.hash;
    } catch { return ''; }
  };
  const donus = {
    kaydet(d) { const t = donusTemizle(d || ''); try { t ? sessionStorage.setItem(DONUS_ANAHTAR, t) : sessionStorage.removeItem(DONUS_ANAHTAR); } catch {} return t; },
    oku() { try { return donusTemizle(sessionStorage.getItem(DONUS_ANAHTAR) || ''); } catch { return ''; } },
    al() { const t = donus.oku(); try { sessionStorage.removeItem(DONUS_ANAHTAR); } catch {} return t; },
  };

  // Giriş sağlayıcılarının gerçek durumu: Google = Supabase Auth ayarı, TikTok = tiktok-giris işlevinin sırları
  const saglayicilar = async () => {
    const [g, t] = await Promise.allSettled([
      fetch(`${URL_}/auth/v1/settings`, { headers: { apikey: ANAHTAR } }).then((r) => r.json()),
      fetch(`${URL_}/functions/v1/tiktok-giris?durum=1`).then((r) => (r.ok ? r.json() : {})),
    ]);
    return { google: g.status === 'fulfilled' && !!g.value?.external?.google, tiktok: t.status === 'fulfilled' && t.value?.acik === true };
  };

  return { sb, $, mesaj, turkce, KOK, mesgul, donus, saglayicilar, TIKTOK_URL: `${URL_}/functions/v1/tiktok-giris` };
})();
