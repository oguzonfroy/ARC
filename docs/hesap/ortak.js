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
    [/already registered|already been registered|user_already_exists|email_exists/i, 'Bu e-postayla zaten bir hesap var. Giriş yap sekmesini kullan.'],
    [/password should be at least|weak_password|weak password/i, 'Şifre çok zayıf: en az 8 karakter, harf ve rakam kullan.'],
    [/unable to validate email|invalid format|email_address_invalid/i, 'Geçerli bir e-posta adresi yaz.'],
    [/rate limit|too many|over_request_rate_limit|over_email_send_rate_limit/i, 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.'],
    [/email not confirmed/i, 'E-posta adresin henüz doğrulanmadı.'],
    [/signups not allowed|signup_disabled/i, 'Yeni kayıtlar şu an kapalı.'],
    [/same_password|should be different/i, 'Yeni şifre eskisinden farklı olmalı.'],
    [/failed to fetch|network/i, 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.'],
  ];
  const turkce = (h) => { const m = `${h?.code || ''} ${h?.message || h || ''}`; for (const [d, t] of SOZLUK) if (d.test(m)) return t; return 'Bir şeyler ters gitti. Tekrar dene.'; };
  return { sb, $, mesaj, turkce, KOK };
})();
