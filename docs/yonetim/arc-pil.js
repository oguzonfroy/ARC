/* ARC pil izleyici yönetim istatistikleri. Yönetici anahtarı yalnız bu sekmenin sessionStorage'ında tutulur ve
   her istekte sunucuya gider; doğrulama sunucuda (private.is_admin) yapılır. Veri yoksa örnek rakam gösterilmez. */
(() => {
  const URL_ = 'https://vzibpccxwknhakzgmxfy.supabase.co';
  const GENEL = 'sb_publishable_jGZPav4_4lXkdlf7ZRFnoA_19FXcP_p';
  const DEPO = 'arc_yonetim_anahtar';
  const $ = (s) => document.querySelector(s);
  const bugun = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const gunEkle = (t, n) => { const d = new Date(t + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const sayi = (n) => Number(n).toLocaleString('tr-TR');

  const anahtar = () => { try { return sessionStorage.getItem(DEPO) || ''; } catch { return ''; } };
  const anahtarYaz = (v) => { try { v ? sessionStorage.setItem(DEPO, v) : sessionStorage.removeItem(DEPO); } catch {} };

  async function istatistik(bas, bit, surum) {
    const r = await fetch(`${URL_}/rest/v1/rpc/admin_arc_pil_istatistik`, {
      method: 'POST',
      headers: { apikey: GENEL, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_secret: anahtar(), p_bas: bas || null, p_bit: bit || null, p_surum: surum || null }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const e = new Error(/unauthorized/i.test(j.message || '') ? 'Yönetici anahtarı geçersiz.' : (r.status === 404 ? 'İstatistik işlevi sunucuda henüz kurulu değil.' : 'İstatistikler alınamadı.'));
      e.yetkisiz = /unauthorized/i.test(j.message || '');
      throw e;
    }
    return j;
  }

  function grafik(gunluk) {
    const kap = $('#grafik');
    const toplam = gunluk.reduce((t, g) => t + g.i + g.y + g.a, 0);
    if (!gunluk.length || toplam === 0) {
      kap.innerHTML = '<div class="bos">Bu aralıkta kayıt yok.<br>Veri geldikçe burada görünecek.</div>';
      return;
    }
    const W = 1000, H = 260, sol = 40, alt = 28, ust = 10, sag = 10;
    const enb = Math.max(1, ...gunluk.map((g) => Math.max(g.i, g.y, g.a)));
    const x = (i) => sol + (gunluk.length === 1 ? (W - sol - sag) / 2 : (i * (W - sol - sag)) / (gunluk.length - 1));
    const y = (v) => ust + (H - ust - alt) * (1 - v / enb);
    const cizgi = (k, renk) => `<polyline fill="none" stroke="${renk}" stroke-width="2.2" stroke-linejoin="round" points="${gunluk.map((g, i) => `${x(i).toFixed(1)},${y(g[k]).toFixed(1)}`).join(' ')}"/>`
      + gunluk.map((g, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(g[k]).toFixed(1)}" r="2.6" fill="${renk}"><title>${g.g}: ${g[k]}</title></circle>`).join('');
    const izgara = [0, 0.5, 1].map((o) => { const v = Math.round(enb * o); return `<line x1="${sol}" x2="${W - sag}" y1="${y(v)}" y2="${y(v)}" stroke="#27262d"/><text x="${sol - 8}" y="${y(v) + 4}" fill="#9c97a3" font-size="12" text-anchor="end">${v}</text>`; }).join('');
    const adim = Math.max(1, Math.ceil(gunluk.length / 8));
    const etiket = gunluk.map((g, i) => (i % adim === 0 || i === gunluk.length - 1)
      ? `<text x="${x(i)}" y="${H - 8}" fill="#9c97a3" font-size="12" text-anchor="middle">${g.g.slice(8, 10)}.${g.g.slice(5, 7)}</text>` : '').join('');
    kap.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${izgara}${etiket}${cizgi('i', '#7cc4ff')}${cizgi('y', '#7ee2b0')}${cizgi('a', '#b997f6')}</svg>`;
  }

  function tablo(gunluk) {
    $('#tablo').innerHTML = gunluk.slice().reverse().map((g) => `<tr><td>${g.g}</td><td>${g.i}</td><td>${g.y}</td><td>${g.a}</td></tr>`).join('');
  }

  async function yukle() {
    const btn = $('#suzgec .btn');
    btn.setAttribute('aria-busy', 'true');
    $('#pano-mesaj').textContent = '';
    try {
      const v = await istatistik($('#bas').value, $('#bit').value, $('#surum').value);
      $('#k-indirme').textContent = sayi(v.indirme);
      $('#k-ilk').textContent = sayi(v.ilk_acilis);
      $('#k-a1').textContent = sayi(v.aktif_1);
      $('#k-a7').textContent = sayi(v.aktif_7);
      $('#k-a30').textContent = sayi(v.aktif_30);
      const sec = $('#surum').value;
      $('#surum').innerHTML = '<option value="">Tüm sürümler</option>' + (v.surumler || []).map((s) => `<option${s === sec ? ' selected' : ''}>${String(s).replace(/[^0-9.]/g, '')}</option>`).join('');
      $('#bas').value = v.bas; $('#bit').value = v.bit;
      grafik(v.gunluk || []);
      tablo(v.gunluk || []);
      return true;
    } catch (e) {
      ['#k-indirme', '#k-ilk', '#k-a1', '#k-a7', '#k-a30'].forEach((s) => { $(s).textContent = '—'; });
      $('#grafik').innerHTML = '';
      if (e.yetkisiz) { anahtarYaz(''); goster(false, e.message); } else { $('#pano-mesaj').textContent = e.message; }
      return false;
    } finally {
      btn.removeAttribute('aria-busy');
    }
  }

  function goster(pano, mesaj = '') {
    $('#giris').classList.toggle('gizli', pano);
    $('#pano').classList.toggle('gizli', !pano);
    $('#cikis').classList.toggle('gizli', !pano);
    $('#giris-mesaj').textContent = mesaj;
    if (!pano) $('#anahtar').focus();
  }

  $('#giris').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('#gir');
    btn.setAttribute('aria-busy', 'true'); btn.disabled = true;
    anahtarYaz($('#anahtar').value.trim());
    $('#anahtar').value = '';
    goster(true);
    if (!(await yukle())) btn.focus();
    btn.removeAttribute('aria-busy'); btn.disabled = false;
  });
  $('#suzgec').addEventListener('submit', (e) => { e.preventDefault(); yukle(); });
  $('#surum').addEventListener('change', yukle);
  document.querySelectorAll('.hizli button').forEach((b) => b.addEventListener('click', () => {
    $('#bit').value = bugun(); $('#bas').value = gunEkle(bugun(), -(Number(b.dataset.gun) - 1)); yukle();
  }));
  $('#cikis').addEventListener('click', () => { anahtarYaz(''); goster(false); });

  $('#bit').value = bugun(); $('#bas').value = gunEkle(bugun(), -29);
  if (anahtar()) { goster(true); yukle(); } else { goster(false); }
})();
