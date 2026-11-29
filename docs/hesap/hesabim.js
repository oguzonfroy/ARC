(() => {
  const { sb, $, mesaj, turkce, KOK } = window.ARC;
  const q = new URLSearchParams(location.search);
  const TIKTOK_EPOSTA = /@tiktok\.arcappss\.com\.tr$/i;
  const YONTEM = { email: 'E-posta', google: 'Google', tiktok: 'TikTok' };
  let kullanici = null;

  function bant(metin, tur = 'ok') {
    const d = document.createElement('div');
    d.className = `bant ${tur}`;
    d.textContent = metin;
    $('#bantlar').append(d);
  }
  // Ana sayfadaki "Hesabım" düğmesi için özet (ana sayfa Supabase yüklemez)
  const ozetYaz = (p) => { try { localStorage.setItem('arc_hesap_ozet', JSON.stringify({ ad: p.ad || '', avatar: p.avatar_url || '' })); } catch {} };

  function avatarCiz(p) {
    const kutu = $('#avatar');
    kutu.querySelector('.foto, .bas-harf')?.remove();
    let el;
    if (p.avatar_url) {
      el = document.createElement('img');
      el.className = 'foto'; el.alt = 'Profil fotoğrafı'; el.referrerPolicy = 'no-referrer'; el.src = p.avatar_url;
    } else {
      el = document.createElement('div');
      el.className = 'bas-harf';
      el.textContent = (p.ad || '?').trim().charAt(0).toLocaleUpperCase('tr-TR');
    }
    kutu.prepend(el);
  }

  async function profil() {
    const { data, error } = await sb.from('profiller').select('ad, avatar_url, discord_id, sybv_rol_verildi').eq('id', kullanici.id).maybeSingle();
    if (error) throw error;
    return data || { ad: '', avatar_url: '', discord_id: null, sybv_rol_verildi: false };
  }

  async function yukle() {
    const { data } = await sb.auth.getSession();
    if (!data.session) { location.replace(`${KOK}giris.html`); return; }
    kullanici = data.session.user;
    const p = await profil();
    ozetYaz(p);
    const tiktok = TIKTOK_EPOSTA.test(kullanici.email || '');
    $('#merhaba').textContent = `Merhaba, ${p.ad || 'ARC üyesi'}`;
    $('#ad').value = p.ad || '';
    $('#eposta').textContent = tiktok ? 'yok (TikTok ile açıldı)' : (kullanici.email || 'yok');
    const yontemler = tiktok ? ['tiktok'] : (kullanici.app_metadata?.providers || [kullanici.app_metadata?.provider]).filter(Boolean);
    $('#yontem').textContent = yontemler.map((y) => YONTEM[y] || y).join(', ') || '-';
    $('#sifre-kart').classList.toggle('gizli', tiktok);
    $('#discord').value = p.discord_id || '';
    $('#rol-durum').textContent = !p.discord_id ? 'Discord ID eklenmedi.'
      : p.sybv_rol_verildi ? 'SYBV rolün Discord sunucumuzda verildi.'
      : 'Kaydedildi. Discord sunucumuzdaysan SYBV rolün birkaç dakika içinde verilecek.';
    avatarCiz(p);
  }

  async function guncelle(alanlar) {
    const { error } = await sb.from('profiller').update(alanlar).eq('id', kullanici.id);
    if (error) {
      if (error.code === '23505') throw new Error('Bu Discord ID başka bir hesapta kayıtlı.');
      if (error.code === '23514') throw new Error('Girilen değer geçersiz.');
      throw new Error(turkce(error));
    }
  }

  $('#discord-kaydet').onclick = async () => {
    const id = $('#discord').value.trim();
    if (!/^\d{17,20}$/.test(id)) { mesaj($('#discord-mesaj'), "Discord ID 17-20 haneli bir sayıdır. Aşağıdaki adımlarla kopyala.", 'hata'); return; }
    try { await guncelle({ discord_id: id }); mesaj($('#discord-mesaj'), 'Kaydedildi.', 'ok'); yukle(); }
    catch (e) { mesaj($('#discord-mesaj'), e.message, 'hata'); }
  };
  $('#discord-sil').onclick = async () => {
    try { await guncelle({ discord_id: null }); $('#discord').value = ''; mesaj($('#discord-mesaj'), 'Discord ID kaldırıldı.', 'ok'); yukle(); }
    catch (e) { mesaj($('#discord-mesaj'), e.message, 'hata'); }
  };
  $('#ad-kaydet').onclick = async () => {
    const ad = $('#ad').value.trim().slice(0, 40);
    try { await guncelle({ ad: ad || null }); mesaj($('#hesap-mesaj'), 'Ad kaydedildi.', 'ok'); yukle(); }
    catch (e) { mesaj($('#hesap-mesaj'), e.message, 'hata'); }
  };
  $('#foto').onchange = async () => {
    const f = $('#foto').files?.[0];
    $('#foto').value = '';
    if (!f) return;
    const TUR = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
    if (!TUR[f.type]) { mesaj($('#foto-mesaj'), 'Yalnız PNG, JPG veya WEBP yükleyebilirsin.', 'hata'); return; }
    if (f.size > 1_500_000) { mesaj($('#foto-mesaj'), 'Görsel en fazla 1,5 MB olabilir.', 'hata'); return; }
    mesaj($('#foto-mesaj'), 'Yükleniyor…');
    const yol = `${kullanici.id}/avatar.${TUR[f.type]}`;
    const { error } = await sb.storage.from('avatarlar').upload(yol, f, { contentType: f.type, upsert: true, cacheControl: '3600' });
    if (error) { mesaj($('#foto-mesaj'), 'Yüklenemedi: ' + turkce(error), 'hata'); return; }
    const url = `${sb.storage.from('avatarlar').getPublicUrl(yol).data.publicUrl}?v=${Date.now()}`;
    try { await guncelle({ avatar_url: url }); mesaj($('#foto-mesaj'), 'Profil fotoğrafın güncellendi.', 'ok'); yukle(); }
    catch (e) { mesaj($('#foto-mesaj'), e.message, 'hata'); }
  };
  $('#sifre-kaydet').onclick = async () => {
    const s = $('#yeni-sifre').value;
    if (s.length < 8) { mesaj($('#sifre-mesaj'), 'Şifre en az 8 karakter olmalı.', 'hata'); return; }
    const { error } = await sb.auth.updateUser({ password: s });
    if (error) { mesaj($('#sifre-mesaj'), turkce(error), 'hata'); return; }
    $('#yeni-sifre').value = '';
    mesaj($('#sifre-mesaj'), 'Şifren kaydedildi.', 'ok');
  };
  $('#cikis').onclick = async () => {
    await sb.auth.signOut().catch(() => {});
    try { localStorage.removeItem('arc_hesap_ozet'); } catch {}
    location.replace(`${KOK}giris.html`);
  };

  if (q.get('yeni')) bant('Hesabın açıldı. SYBV rozetin profilinde. İstersen Discord ID ekleyerek sunucumuzda SYBV rolünü al.');
  yukle().catch((e) => bant(turkce(e), 'uyari'));
})();
