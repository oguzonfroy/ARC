/* Anahtarla indirme: sunucu anahtarı doğrular, 2 dakikalık bağlantı verir. ?dc=<bot bağlantısı> anahtarı Discord hesabına da bağlar. */
(() => {
  let sonSurum = null;
  fetch('/surum_notlari.json', { cache: 'no-cache' }).then((r) => r.json()).then((v) => { sonSurum = v.surumler[0] || null; }).catch(() => {});
  // Key-gated download: the server checks the key and returns a short-lived (2 min) link to the private file.
  // Discord is optional: a personal link from the bot (?dc=<token>) still binds the key to that Discord account
  // and triggers the bot's DM + role, but the key alone is enough to download.
  const DL = 'https://vzibpccxwknhakzgmxfy.supabase.co/functions/v1/download';
  const dlMsg = document.getElementById('dl-msg'), dlBtn = document.getElementById('dl-btn'), dlKey = document.getElementById('dl-key');
  const dlOk = document.getElementById('dl-ok'), dlLink = document.getElementById('dl-link');
  const say = (t, cls) => { dlMsg.textContent = t; dlMsg.className = 'dl-msg' + (cls ? ' ' + cls : ''); };
  let dcToken = '';
  try {
    const q = new URLSearchParams(location.search).get('dc');
    if (q && /^[0-9a-f]{64}$/i.test(q)) { sessionStorage.setItem('arc_dc', q); history.replaceState(null, '', location.pathname); }
    dcToken = sessionStorage.getItem('arc_dc') || '';
  } catch { dcToken = (new URLSearchParams(location.search).get('dc') || ''); }
  if (dcToken) say('Discord doğrulaması alındı. Anahtarını girince Discord hesabına da bağlanacak.', 'ok');
  fetch(DL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"action":"info"}' })
    .then((r) => r.json()).then((d) => {
      document.getElementById('dl-ver').textContent = d.version ? 'Güncel sürüm: ' + d.version : 'Yakında';
    })
    .catch(() => { document.getElementById('dl-ver').textContent = ''; });

  const indirmeyiBaslat = (url) => { const a = document.createElement('a'); a.href = url; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); };
  let sonKey = '', linkZamani = 0, sonUrl = '';
  async function iste(key) {
    const r = await fetch(DL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, token: dcToken }) });
    return r.json().catch(() => ({}));
  }
  const hataMesaji = (d) => ({
    other_discord: 'Bu anahtar başka bir Discord hesabına bağlı. Senin değilse Discord\'dan bize yaz.',
    expired: 'Bu anahtarın süresi dolmuş. Yenilemek için Discord\'dan bize yaz.',
    limit: 'Bu anahtarla bugün çok fazla indirme yapıldı. Yarın tekrar dene ya da Discord\'dan yaz.',
    none: 'Şu an indirilebilir sürüm yok. Discord\'dan yaz.',
    invalid: 'Bu anahtar geçerli değil. Doğru yazdığından emin ol ya da Discord\'dan yaz.',
    need_discord: 'Sunucu henüz Discord doğrulaması istiyor. #license-verify kanalındaki butondan gelen linkle tekrar dene.',
  }[d.status] || 'Sunucuya ulaşılamadı. Birazdan tekrar dene.');
  function basarili(d) {
    sonUrl = d.url; linkZamani = Date.now();
    say('');
    document.getElementById('dl-ok-t').textContent = 'Anahtar geçerli · ARC ' + d.version;
    document.getElementById('dl-ok-s').textContent = dcToken ? 'İndirme başladı. Discord hesabına bağlandı, sana DM geldi.' : 'İndirme başladı. Başlamadıysa aşağıdaki butona bas.';
    const liste = document.getElementById('dl-yeni-l'); liste.textContent = '';
    if (sonSurum && sonSurum.surum === d.version) {
      (sonSurum[window.ARC_DIL?.kod] || (window.ARC_DIL && sonSurum.en) || sonSurum.tr).slice(0, 4).forEach((m) => { const li = document.createElement('li'); li.textContent = m.baslik; liste.append(li); });
      document.getElementById('dl-yeni').hidden = !liste.children.length;
    }
    dlOk.hidden = false;
    indirmeyiBaslat(d.url);
  }
  document.getElementById('dl-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const key = dlKey.value.trim();
    if (key.replace(/[^0-9a-z]/gi, '').length < 20) { say('Anahtar ARC-XXXXX-XXXXX-XXXXX-XXXXX biçiminde olmalı.', 'err'); dlKey.focus(); return; }
    dlBtn.disabled = true; dlOk.hidden = true; say('Anahtar doğrulanıyor...');
    try {
      const d = await iste(key);
      if (d.status === 'ok' && d.url) { sonKey = key; basarili(d); }
      else {
        if (d.status === 'need_discord') { try { sessionStorage.removeItem('arc_dc'); } catch {} dcToken = ''; }
        say(hataMesaji(d), 'err');
      }
    } catch { say('Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.', 'err'); }
    dlBtn.disabled = false;
  });
  // The signed link lives 2 minutes; after that the button asks the server for a fresh one
  dlLink.addEventListener('click', async () => {
    if (Date.now() - linkZamani < 100000 && sonUrl) { indirmeyiBaslat(sonUrl); return; }
    dlLink.disabled = true;
    try { const d = await iste(sonKey); if (d.status === 'ok' && d.url) basarili(d); else { dlOk.hidden = true; say(hataMesaji(d), 'err'); } }
    catch { say('Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.', 'err'); }
    dlLink.disabled = false;
  });

  // Satın alma sayfasından gelen anahtar kutuya yazılır
  // Üst menüdeki "Key'im var" penceresinden gelen key kendiliğinden doğrulanır
  try {
    const k = sessionStorage.getItem('arc_key'), oto = sessionStorage.getItem('arc_key_oto');
    if (k) { dlKey.value = k; sessionStorage.removeItem('arc_key'); dlBtn.focus(); }
    if (k && oto) { sessionStorage.removeItem('arc_key_oto'); document.getElementById('dl-form').requestSubmit(); }
  } catch {}
})();
