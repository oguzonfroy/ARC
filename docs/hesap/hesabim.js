(() => {
  const { sb, $, mesaj, turkce, KOK, mesgul, donus } = window.ARC;
  const q = new URLSearchParams(location.search);
  const TIKTOK_EPOSTA = /@tiktok\.arcappss\.com\.tr$/i;
  const YONTEM = { email: 'E-posta', google: 'Google', tiktok: 'TikTok' };
  let kullanici = null, p = null;

  function bant(metin, tur = 'ok') {
    const d = document.createElement('div');
    d.className = `bant ${tur}`;
    d.textContent = metin;
    $('#bantlar').append(d);
  }
  // Ana sayfadaki "Hesabım" düğmesi için özet (ana sayfa Supabase yüklemez)
  const ozetYaz = () => { try { localStorage.setItem('arc_hesap_ozet', JSON.stringify({ ad: p.ad || '', avatar: p.avatar_url || '' })); } catch {} };
  const basHarf = () => (p.ad || kullanici.email || '?').trim().charAt(0).toLocaleUpperCase('tr-TR');

  // ---- Sekmeler (adres #ucretsiz / #guvenlik / #discord ile açılabilir) ----
  const SEKME = ['profil', 'uygulamalar', 'ucretsiz', 'guvenlik', 'discord'];
  function sekmeAc(ad, odakla) {
    if (!SEKME.includes(ad)) ad = 'profil';
    for (const s of SEKME) {
      const acik = s === ad;
      $(`#sek-${s}`).setAttribute('aria-selected', String(acik));
      $(`#sek-${s}`).tabIndex = acik ? 0 : -1;
      $(`#pan-${s}`).hidden = !acik;
    }
    if (odakla) $(`#sek-${ad}`).focus();
    history.replaceState(null, '', ad === 'profil' ? location.pathname + location.search : `#${ad}`);
  }
  for (const s of SEKME) $(`#sek-${s}`).onclick = () => sekmeAc(s);
  $('.yan').addEventListener('keydown', (e) => {
    const i = SEKME.findIndex((s) => $(`#sek-${s}`).getAttribute('aria-selected') === 'true');
    const yon = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (yon) { e.preventDefault(); sekmeAc(SEKME[(i + yon + SEKME.length) % SEKME.length], true); }
    else if (e.key === 'Home') { e.preventDefault(); sekmeAc(SEKME[0], true); }
    else if (e.key === 'End') { e.preventDefault(); sekmeAc(SEKME[SEKME.length - 1], true); }
  });
  // girişe gidip dönerken seçilen bölüm kaybolmasın
  let ilkSekme = location.hash.slice(1);
  try { ilkSekme = SEKME.includes(ilkSekme) ? ilkSekme : sessionStorage.getItem('arc_sekme') || ''; } catch {}
  sekmeAc(ilkSekme);

  // ---- Üst menü ----
  const menuKapat = () => { $('#menu').hidden = true; $('#menu-btn').setAttribute('aria-expanded', 'false'); };
  $('#menu-btn').onclick = (e) => {
    e.stopPropagation();
    const ac = $('#menu').hidden;
    $('#menu').hidden = !ac;
    $('#menu-btn').setAttribute('aria-expanded', String(ac));
    if (ac) $('#menu [role=menuitem]').focus();
  };
  document.addEventListener('click', (e) => { if (!e.target.closest('.menu-kap')) menuKapat(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#menu').hidden) { menuKapat(); $('#menu-btn').focus(); } });

  // ---- Profil çizimi: üst çubuk + profil aynı veriden ----
  function avatarEl(sinif) {
    if (p.avatar_url) {
      const img = document.createElement('img');
      img.className = sinif; img.alt = sinif === 'foto' ? 'Profil fotoğrafı' : ''; img.referrerPolicy = 'no-referrer'; img.src = p.avatar_url;
      img.onerror = () => img.replaceWith(Object.assign(document.createElement('div'), { className: sinif === 'foto' ? 'bas-harf' : '', textContent: basHarf() }));
      return img;
    }
    const d = document.createElement('div');
    d.className = sinif === 'foto' ? 'bas-harf' : '';
    d.textContent = basHarf();
    return d;
  }
  function profilCiz() {
    const ad = p.ad || 'ARC üyesi';
    $('#gorunen-ad').textContent = ad;
    $('#menu-ad').textContent = p.ad ? `${p.ad} · ${$('#eposta').value}` : $('#eposta').value;
    const kutu = $('#avatar');
    kutu.querySelector('.foto, .bas-harf')?.remove();
    kutu.prepend(avatarEl('foto'));
    const mini = $('#mini-avatar');
    mini.replaceChildren(p.avatar_url ? avatarEl('mini') : document.createTextNode(basHarf()));
    // Discord rolü: "verildi" yalnız bot sunucuda rolü atayıp onayladığında (sybv_rol_verildi)
    const verildi = !!(p.discord_id && p.sybv_rol_verildi);
    $('#rol-metin').textContent = verildi ? 'SYBV rolü verildi' : p.discord_id ? 'SYBV rolü bekleniyor' : 'Discord bağlı değil';
    $('#rol-ikon').classList.toggle('gizli', !verildi);
    $('#rol-bag').classList.toggle('gizli', !!p.discord_id);
    $('#dc-nokta').className = `nokta ${verildi ? 'ok' : p.discord_id ? 'bekle' : ''}`;
    $('#dc-durum').textContent = verildi ? 'SYBV rolün Discord sunucumuzda verildi.'
      : p.discord_id ? 'ID kaydedildi. Sunucumuzdaysan rolün birkaç dakika içinde verilecek.'
      : 'Discord ID eklenmedi.';
    ozetYaz();
  }

  async function profilOku() {
    const { data, error } = await sb.from('profiller').select('ad, avatar_url, discord_id, sybv_rol_verildi').eq('id', kullanici.id).maybeSingle();
    if (error) throw error;
    return data || { ad: '', avatar_url: '', discord_id: null, sybv_rol_verildi: false };
  }

  async function yukle() {
    const { data } = await sb.auth.getSession();
    if (!data.session) { try { if (ilkSekme) sessionStorage.setItem('arc_sekme', ilkSekme); } catch {} location.replace(`${KOK}giris.html`); return; }
    try { sessionStorage.removeItem('arc_sekme'); } catch {}
    // Google/TikTok dönüşü buraya gelir; giriş öncesi seçilen sayfa varsa oraya git
    const d = donus.al();
    if (d) { location.replace(d); return; }
    kullanici = data.session.user;
    p = await profilOku();
    const tiktok = TIKTOK_EPOSTA.test(kullanici.email || '');
    $('#eposta').value = tiktok ? 'Yok (TikTok ile açıldı)' : (kullanici.email || 'Yok');
    $('#sifre-kullanici').value = tiktok ? '' : (kullanici.email || '');
    const yontemler = tiktok ? ['tiktok'] : (kullanici.app_metadata?.providers || [kullanici.app_metadata?.provider]).filter(Boolean);
    $('#yontem').value = yontemler.map((y) => YONTEM[y] || y).join(', ') || '-';
    if (tiktok) {
      $('#sifre-acik').textContent = 'TikTok ile açılan hesaplar şifre kullanmaz; her seferinde TikTok ile giriş yaparsın.';
      $('#sifre-alanlar').classList.add('gizli');
    }
    $('#ad').value = p.ad || '';
    $('#discord').value = p.discord_id || '';
    profilCiz();
    yonetimEkle();
  }

  // Yalnız ARC Fleet yöneticisine: sunucu admin_panel_benim ile söyler (sayfa yetki vermez, panel RPC'leri ayrıca denetler)
  async function yonetimEkle() {
    let data = null;
    try { ({ data } = await sb.rpc('admin_panel_benim')); } catch { return; }
    if (!data?.admin || $('#sek-yonetim')) return;
    const b = document.createElement('button');
    b.id = 'sek-yonetim'; b.type = 'button';
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="7" cy="18" r="2" fill="currentColor"/></svg>Yönetim';
    b.onclick = () => { location.href = '/sefer/yonetim/'; };
    $('.yan').append(b);
  }

  async function guncelle(alanlar) {
    const { error } = await sb.from('profiller').update(alanlar).eq('id', kullanici.id);
    if (error) {
      if (error.code === '23505') throw new Error('Bu Discord ID başka bir hesapta kayıtlı.');
      if (error.code === '23514') throw new Error('Girilen değer geçersiz.');
      throw new Error(turkce(error));
    }
    Object.assign(p, alanlar);
    if ('discord_id' in alanlar) p.sybv_rol_verildi = false; // veritabanı tetikleyicisi de sıfırlar
  }

  // ---- Profil bilgileri ----
  $('#profil-form').onsubmit = async (e) => {
    e.preventDefault();
    const btn = $('#ad-kaydet'), ad = $('#ad').value.trim().slice(0, 40);
    mesgul(btn, true, 'Kaydediliyor…');
    try { await guncelle({ ad: ad || null }); p.ad = ad; profilCiz(); mesaj($('#hesap-mesaj'), 'Değişiklikler kaydedildi.', 'ok'); }
    catch (err) { mesaj($('#hesap-mesaj'), err.message, 'hata'); }
    mesgul(btn, false);
  };
  $('#ad').addEventListener('input', () => mesaj($('#hesap-mesaj'), ''));

  // ---- Fotoğraf ----
  $('#foto').onchange = async () => {
    const f = $('#foto').files?.[0];
    $('#foto').value = '';
    if (!f) return;
    const TUR = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
    if (!TUR[f.type]) { mesaj($('#foto-mesaj'), 'Yalnız PNG, JPG veya WEBP yükleyebilirsin.', 'hata'); return; }
    if (f.size > 1_500_000) { mesaj($('#foto-mesaj'), 'Görsel en fazla 1,5 MB olabilir.', 'hata'); return; }
    const etiket = $('#foto-btn');
    etiket.setAttribute('aria-busy', 'true');
    etiket.querySelector('span').textContent = 'Yükleniyor…';
    mesaj($('#foto-mesaj'), '');
    try {
      const yol = `${kullanici.id}/avatar.${TUR[f.type]}`;
      const { error } = await sb.storage.from('avatarlar').upload(yol, f, { contentType: f.type, upsert: true, cacheControl: '3600' });
      if (error) throw new Error('Yüklenemedi: ' + turkce(error));
      const url = `${sb.storage.from('avatarlar').getPublicUrl(yol).data.publicUrl}?v=${Date.now()}`;
      await guncelle({ avatar_url: url });
      profilCiz();
      mesaj($('#foto-mesaj'), 'Profil fotoğrafın güncellendi.', 'ok');
    } catch (err) { mesaj($('#foto-mesaj'), err.message, 'hata'); }
    etiket.removeAttribute('aria-busy');
    etiket.querySelector('span').textContent = 'Fotoğrafı değiştir';
  };

  // ---- Discord ----
  $('#rol-bag').onclick = () => { sekmeAc('discord', true); $('#discord').focus(); };
  $('#discord-form').onsubmit = async (e) => {
    e.preventDefault();
    const id = $('#discord').value.trim(), btn = $('#discord-kaydet');
    if (!/^\d{17,20}$/.test(id)) { $('#discord').setAttribute('aria-invalid', 'true'); $('#discord').focus(); mesaj($('#discord-mesaj'), 'Discord ID 17-20 haneli bir sayıdır. Aşağıdaki adımlarla kopyala.', 'hata'); return; }
    if (id === p.discord_id) { mesaj($('#discord-mesaj'), 'Bu ID zaten kayıtlı.', 'ok'); return; }
    mesgul(btn, true, 'Kaydediliyor…');
    try { await guncelle({ discord_id: id }); profilCiz(); mesaj($('#discord-mesaj'), 'Kaydedildi.', 'ok'); }
    catch (err) { mesaj($('#discord-mesaj'), err.message, 'hata'); }
    mesgul(btn, false);
  };
  $('#discord').addEventListener('input', () => $('#discord').removeAttribute('aria-invalid'));
  $('#discord-sil').onclick = async () => {
    const btn = $('#discord-sil');
    if (!p.discord_id) { $('#discord').value = ''; mesaj($('#discord-mesaj'), 'Kayıtlı bir Discord ID yok.'); return; }
    mesgul(btn, true, 'Kaldırılıyor…');
    try { await guncelle({ discord_id: null }); $('#discord').value = ''; profilCiz(); mesaj($('#discord-mesaj'), 'Discord ID kaldırıldı.', 'ok'); }
    catch (err) { mesaj($('#discord-mesaj'), err.message, 'hata'); }
    mesgul(btn, false);
  };

  // ---- Güvenlik ----
  $('#sifre-form').onsubmit = async (e) => {
    e.preventDefault();
    const s = $('#yeni-sifre').value, btn = $('#sifre-kaydet');
    if (s.length < 8) { $('#yeni-sifre').focus(); mesaj($('#sifre-mesaj'), 'Şifre en az 8 karakter olmalı.', 'hata'); return; }
    if (s !== $('#yeni-sifre2').value) { $('#yeni-sifre2').focus(); mesaj($('#sifre-mesaj'), 'Şifreler aynı değil.', 'hata'); return; }
    mesgul(btn, true, 'Kaydediliyor…');
    const { error } = await sb.auth.updateUser({ password: s });
    mesgul(btn, false);
    if (error) { mesaj($('#sifre-mesaj'), turkce(error), 'hata'); return; }
    $('#yeni-sifre').value = ''; $('#yeni-sifre2').value = '';
    mesaj($('#sifre-mesaj'), 'Şifren kaydedildi.', 'ok');
  };
  const cikis = async () => {
    await sb.auth.signOut().catch(() => {});
    try { localStorage.removeItem('arc_hesap_ozet'); } catch {}
    location.replace(`${KOK}giris.html`);
  };
  $('#cikis').onclick = cikis;
  $('#cikis-2').onclick = cikis;

  if (q.get('yeni')) bant('Hesabın açıldı. SYBV rozetin profilinde. İstersen Discord sekmesinden ID ekleyerek sunucumuzda SYBV rolünü al.');
  yukle().catch((e) => bant(turkce(e), 'uyari'));
})();
