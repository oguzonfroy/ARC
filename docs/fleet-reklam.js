// ARC Fleet tanıtım penceresi: siteye ilk girişte bir kez açılır (indirme adresi bandın data-fleet-indir'inden).
(() => {
  const ANAHTAR = 'arc-fleet-reklam-110';
  let gosterildi = false;
  try { gosterildi = !!localStorage.getItem(ANAHTAR); } catch { return; }
  const bant = document.querySelector('[data-fleet-indir]');
  if (gosterildi || !bant) return;
  const url = bant.dataset.fleetIndir;
  setTimeout(() => {
    try { localStorage.setItem(ANAHTAR, String(Date.now())); } catch {}
    const onceki = document.activeElement;
    const k = document.createElement('div');
    k.className = 'fleet-reklam';
    k.innerHTML = `<div class="fleet-reklam-kutu" role="dialog" aria-modal="true" aria-labelledby="fleet-reklam-baslik">
<button class="fleet-reklam-kapat" type="button" aria-label="Kapat">×</button>
<img src="/gorsel/arc-fleet-bant.webp" alt="" width="1160" height="345">
<div class="fleet-reklam-ic"><b class="fleet-yeni">YENİ</b>
<h2 id="fleet-reklam-baslik">ARC Fleet ile seferini kaydet</h2>
<p>ETS2'de teslim ettiğin her yük km olarak yazılır; şirket kur, konvoya katıl, forumda konuş. Hepsi uygulamanın içinde.</p>
<p class="fleet-reklam-kural">110 km/sa'yı 5 saniye boyunca aşan yük geçersiz sayılır.</p>
<div class="fleet-reklam-dugme"><a class="fleet-cta" href="${url}" rel="noopener">İndir</a><button type="button" class="fleet-reklam-sonra">Daha sonra</button></div>
<small>Windows 10/11 · ücretsiz · ARC hesabınla giriş</small></div></div>`;
    const kapat = () => { k.remove(); document.removeEventListener('keydown', tus); if (onceki && onceki.focus) onceki.focus(); };
    const tus = (e) => { if (e.key === 'Escape') kapat(); };
    k.addEventListener('click', (e) => { if (e.target === k || e.target.closest('.fleet-reklam-kapat, .fleet-reklam-sonra')) kapat(); });
    k.querySelector('.fleet-cta').addEventListener('click', () => setTimeout(kapat, 0));
    document.addEventListener('keydown', tus);
    document.body.append(k);
    k.querySelector('.fleet-cta').focus();
  }, 1200);
})();
