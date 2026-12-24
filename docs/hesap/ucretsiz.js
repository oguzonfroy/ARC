/* ARC FREE ACCESS paneli. Bütün kararlar sunucuda; burada yalnız gösterim var. Geri sayım sunucunun "now" değerinden
   başlayıp performance.now() ile sayar: bilgisayarın saati değişse de etkilenmez. */
(() => {
  const { sb, $, mesaj, mesgul, turkce } = window.ARC;
  const DL = 'https://vzibpccxwknhakzgmxfy.supabase.co/functions/v1/download';
  const DURUM = { bekliyor: 'Etkinleştirilmedi', aktif: 'Aktif', doldu: 'Süresi Doldu', iptal: 'İptal Edildi' };
  const HATA = {
    bekle: 'Yeni ücretsiz key için bekleme süren dolmadı.', limit: 'Çok fazla deneme yapıldı. Biraz sonra tekrar dene.',
    kapali: 'Ücretsiz erişim şu an kapalı.', engelli: 'Hesabın ücretsiz erişime kapatıldı. Destek için Discord\'dan yaz.',
    dogrulama_gerekli: 'Önce e-posta adresini doğrula.', ip_sinir: 'Bu internet bağlantısından bugün çok sayıda hesap ücretsiz key aldı. Daha sonra tekrar dene.',
    eposta_uygun_degil: 'Bu hesabın e-postası ücretsiz erişim için uygun değil. Gerçek bir e-posta adresiyle üye ol.',
    kod_yanlis: 'Kod yanlış. Kontrol edip tekrar dene.', kod_gecersiz: 'Kodun süresi doldu ya da çok fazla yanlış denendi. Yeni kod iste.',
    mail_hatasi: 'E-posta gönderilemedi. Biraz sonra tekrar dene.', giris_gerekli: 'Oturumun kapanmış. Yeniden giriş yap.',
  };
  const BITTI = 'Ücretsiz kullanım süreniz sona erdi. ARC APP\'i kesintisiz kullanmaya devam etmek için sınırsız lisans satın alabilir veya bir sonraki ücretsiz erişim hakkınızı bekleyebilirsiniz.';
  let d = null, alindi = 0, kodAcik = false, yenileniyor = false, otoDenendi = false;

  const simdi = () => Date.parse(d.now) + (performance.now() - alindi);
  const kalan = (z) => (z ? Math.max(0, Date.parse(z) - simdi()) : 0);
  const sure = (dk) => (dk % 1440 === 0 && dk > 1440 ? `${dk / 1440} gün` : dk % 60 === 0 ? `${dk / 60} saat` : `${dk} dakika`);
  const goster = (sec, acik) => { const el = $(sec); if (acik && el.hidden) el.classList.add('gir'); el.hidden = !acik; };
  const soyle = (metin, tur) => mesaj($('#fa-mesaj'), metin, tur);

  function saatYaz(kutu, ms, toplam, canli) {
    const s = Math.ceil(ms / 1000);
    $(`${kutu} .s`).textContent = String(Math.floor(s / 3600)).padStart(2, '0');
    $(`${kutu} .d`).textContent = String(Math.floor(s / 60) % 60).padStart(2, '0');
    $(`${kutu} .n`).textContent = String(s % 60).padStart(2, '0');
    $(`${kutu} .fa-cubuk i`).style.width = `${toplam ? Math.min(100, (ms / toplam) * 100) : 0}%`;
    $(kutu).classList.toggle('canli', canli);
  }

  function sayaclar() {
    const k = d.key;
    const aktif = k && k.durum === 'aktif';
    const bekliyor = k && k.durum === 'bekliyor';
    const kMs = aktif ? kalan(k.bitis) : bekliyor ? k.sure_dk * 60000 : 0;
    saatYaz('#fa-kullanim', kMs, (k ? k.sure_dk : d.sure_dk) * 60000, !!aktif);
    $('#fa-kullanim').classList.toggle('az', !!aktif && kMs < 600000);
    const hMs = kalan(d.sonraki_hak);
    saatYaz('#fa-hak', hMs, d.bekleme_dk * 60000, hMs > 0);
    // sıfıra inince yeni durumu sunucudan al
    if ((aktif && kMs <= 0) || (d.sonraki_hak && hMs <= 0)) yenile();
  }

  function ciz() {
    const k = d.key, durum = k ? k.durum : '';
    const ek = (dk, e) => { const m = sure(dk); return m + e[m.split(' ')[1]]; };
    $('#fa-ozet').textContent = `Her ${ek(d.bekleme_dk, { saat: 'te', 'gün': 'de', dakika: 'da' })} bir ${ek(d.sure_dk, { saat: 'lik', 'gün': 'lük', dakika: 'lık' })} ücretsiz erişim. Süren, keyi ARC APP'te ilk etkinleştirdiğin anda başlar.`;
    const r = $('#fa-durum'); r.className = `fa-durum ${durum}`; r.querySelector('span').textContent = DURUM[durum] || 'Key yok';
    goster('#fa-dogrula', !d.dogrulandi && !!d.eposta && !d.engelli && d.acik);
    goster('#fa-govde', d.dogrulandi || !!k);
    $('#fa-eposta').textContent = d.eposta || '';
    goster('#fa-kod-form', kodAcik);
    goster('#fa-key-satir', !!k);
    if (k) { $('#fa-key').textContent = k.key; $('#fa-key-satir').classList.toggle('pasif', durum === 'doldu' || durum === 'iptal'); }
    $('#fa-kopyala').hidden = !(durum === 'bekliyor' || durum === 'aktif');
    const bitti = k && durum === 'doldu' && !!k.aktif_at;
    goster('#fa-son', !!bitti); $('#fa-son').textContent = bitti ? BITTI : '';
    const alabilir = d.acik && d.dogrulandi && !d.engelli && !d.sonraki_hak;
    $('#fa-al').disabled = !alabilir;
    $('#fa-al').hidden = !(d.dogrulandi);
    $('#fa-indir').hidden = !(durum === 'bekliyor' || durum === 'aktif');
    const not = !d.acik ? HATA.kapali : d.engelli ? HATA.engelli : !d.eposta ? HATA.eposta_uygun_degil
      : durum === 'bekliyor' && d.cihaz_hak ? `Key hazır. Aynı bilgisayarda yeni ücretsiz kullanım ${new Date(d.cihaz_hak).toLocaleString(window.ARC_DIL?.yerel || 'tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })} tarihinde açılır.`
      : durum === 'bekliyor' ? 'Key hazır. ARC APP\'i indir, açılışta bu keyi gir; süren o anda başlar. Kullanmazsan bir sonraki hakkınla birlikte geçersiz olur.'
      : durum === 'aktif' ? 'Süre uygulama kapalıyken de ilerler. Key yalnız ilk etkinleştirildiği bilgisayarda çalışır; bir bilgisayar her bekleme süresinde bir kez ücretsiz kullanılabilir.' : '';
    $('#fa-not').textContent = not;
    sayaclar();
  }
  function al(veri) { if (veri && veri.now) { d = veri; alindi = performance.now(); ciz(); return true; } return false; }

  async function yenile() {
    if (yenileniyor) return;
    yenileniyor = true;
    const { data, error } = await sb.rpc('ucretsiz_durum');
    if (error) { if (!d) soyle(turkce(error), 'hata'); }
    else if (!al(data)) soyle(HATA[data?.status] || 'Bir şeyler ters gitti.', 'hata');
    else otoKey();
    // sunucu saniye yuvarlamasıyla hâlâ "dolmadı" diyebilir: art arda istek atma
    setTimeout(() => { yenileniyor = false; }, 3000);
  }

  // Kullanılabilir key yoksa ve sunucu izin veriyorsa key'i kendiliğinden hazırla (sayfa başına bir kez).
  // Aynı ucretsiz_key_al çağrısı: süre ve 24 saat kuralı sunucuda; süre keyi ARC APP'te etkinleştirince başlar.
  function otoKey() {
    const k = d.key, kullanilir = k && (k.durum === 'bekliyor' || k.durum === 'aktif');
    if (!d || $('#pan-ucretsiz').hidden || otoDenendi || kullanilir || !(d.acik && d.dogrulandi && !d.engelli && !d.sonraki_hak)) return;
    otoDenendi = true; $('#fa-al').click();
  }
  $('#fa-al').onclick = async () => {
    const b = $('#fa-al');
    mesgul(b, true, 'Oluşturuluyor…'); soyle('');
    const { data, error } = await sb.rpc('ucretsiz_key_al');
    mesgul(b, false);
    if (error) { soyle(turkce(error), 'hata'); return; }
    if (data.panel) al(data.panel); else ciz();
    if (data.status === 'ok') soyle('Ücretsiz keyin hazır.', 'ok'); else soyle(HATA[data.status] || 'Bir şeyler ters gitti.', 'hata');
  };
  $('#fa-kopyala').onclick = async () => {
    const b = $('#fa-kopyala');
    try { await navigator.clipboard.writeText(d.key.key); }
    catch { const s = getSelection(); s.selectAllChildren($('#fa-key')); if (!document.execCommand('copy')) { soyle('Kopyalanamadı, keyi elle seç.', 'hata'); return; } s.removeAllRanges(); }
    b.textContent = 'Kopyalandı'; setTimeout(() => { b.textContent = 'Kopyala'; }, 1600);
  };
  $('#fa-indir').onclick = async () => {
    const b = $('#fa-indir');
    mesgul(b, true, 'Bağlantı alınıyor…'); soyle('');
    try {
      const r = await (await fetch(DL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: d.key.key }) })).json();
      if (r.status === 'ok' && r.url) { const a = document.createElement('a'); a.href = r.url; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); soyle('İndirme başladı.', 'ok'); }
      else soyle(r.status === 'limit' ? 'Bu key ile indirme sınırına ulaşıldı.' : r.status === 'expired' ? 'Bu keyin süresi dolmuş.' : 'İndirme başlatılamadı. Biraz sonra tekrar dene.', 'hata');
    } catch { soyle('Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.', 'hata'); }
    mesgul(b, false);
  };
  async function kodGonder(b) {
    mesgul(b, true, 'Gönderiliyor…'); soyle('');
    const { data, error } = await sb.functions.invoke('ucretsiz-eposta', { method: 'POST', body: {} });
    let st = data?.status;
    if (error) { try { st = (await error.context.json()).status; } catch { st = ''; } }
    mesgul(b, false);
    if (st === 'ok') { kodAcik = true; ciz(); $('#fa-kod').focus(); soyle('Kod e-postana gönderildi. Gereksiz (spam) klasörüne de bak.', 'ok'); }
    else if (st === 'dogrulandi') yenile();
    else if (st === 'bekle') { kodAcik = true; ciz(); soyle('Az önce kod gönderildi. Yeni kod için bir dakika bekle.', 'hata'); }
    else soyle(HATA[st] || 'Kod gönderilemedi. Biraz sonra tekrar dene.', 'hata');
  }
  $('#fa-kod-gonder').onclick = (e) => kodGonder(e.currentTarget);
  $('#fa-kod').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); });
  $('#fa-kod-form').onsubmit = async (e) => {
    e.preventDefault();
    const kod = $('#fa-kod').value, b = $('#fa-kod-onay');
    if (!/^\d{6}$/.test(kod)) { soyle('Kod 6 haneli olmalı.', 'hata'); $('#fa-kod').focus(); return; }
    mesgul(b, true, 'Doğrulanıyor…');
    const { data, error } = await sb.rpc('ucretsiz_kod_dogrula', { p_kod: kod });
    mesgul(b, false);
    if (error) { soyle(turkce(error), 'hata'); return; }
    if (data.status === 'ok') { kodAcik = false; $('#fa-kod').value = ''; al(data.panel); soyle('E-posta adresin doğrulandı. Keyin hazırlanıyor…', 'ok'); otoKey(); }
    else soyle(HATA[data.status] || 'Bir şeyler ters gitti.', 'hata');
  };

  sb.auth.getSession().then(({ data }) => {
    if (!data.session) return; // hesabim.js girişe yollar
    yenile();
    setInterval(() => { if (d && !$('#pan-ucretsiz').hidden) sayaclar(); }, 1000);
    // başka sekme/cihazda ya da ARC APP'te değişen durum: sayfaya dönünce ve dakikada bir tazele
    document.addEventListener('visibilitychange', () => { if (!document.hidden) yenile(); });
    new MutationObserver(() => otoKey()).observe($('#pan-ucretsiz'), { attributes: true, attributeFilter: ['hidden'] });
    setInterval(() => { if (!document.hidden && !$('#pan-ucretsiz').hidden) yenile(); }, 60000);
  });
})();
