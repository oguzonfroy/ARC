/* ARC sitesinin dili. Türkiye'den giren Türkçe, Rusya ve Belarus'tan giren Rusça, öbür ülkelerden giren İngilizce görür; seçici her zaman üstündür.
   Ülke, cihazın saat diliminden anlaşılır: hiçbir sunucuya sorulmaz, IP adresine bakılmaz. ?dil=en ile de seçilebilir.
   Sayfalar Türkçe yazılır; öbür dillerde yazılar /dil/<dil>.js sözlüğünden değiştirilir. Sözlükte olmayan yazı Türkçe kalır.
   Bu dosya <head> içinde, defer olmadan durmalı: yazılar öbür betiklerden önce çevrilir. data-ek: ek sözlükler (yasal, oyun). */
(() => {
  'use strict';
  const SURUM = 'ff07664bb4', DILLER = { tr: ['TR', 'tr-TR'], en: ['EN', 'en-GB'], ru: ['RU', 'ru-RU'] }, SAKLI = 'arc_dil';
  const kok = document.documentElement, ek = (document.currentScript.dataset.ek || '').split(' ').filter(Boolean), gecerli = (k) => Object.hasOwn(DILLER, k || '');
  const sakla = (k) => { try { localStorage.setItem(SAKLI, k); } catch {} };
  const RUSCA = /^(Europe\/(Moscow|Kaliningrad|Samara|Saratov|Ulyanovsk|Volgograd|Astrakhan|Kirov|Minsk)|Asia\/(Yekaterinburg|Omsk|Novosibirsk|Barnaul|Tomsk|Novokuznetsk|Krasnoyarsk|Irkutsk|Chita|Yakutsk|Khandyga|Vladivostok|Ust-Nera|Magadan|Sakhalin|Srednekolymsk|Kamchatka|Anadyr))$/;
  const otomatik = () => {
    let yer = ''; try { yer = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
    const dil = (navigator.language || '').slice(0, 2).toLowerCase();
    // arama motorları sayfanın asıl (Türkçe) hâlini görsün
    if (/bot\b|crawl|spider|slurp|facebookexternalhit|embed|preview/i.test(navigator.userAgent) || /^(Europe\/Istanbul|Asia\/Istanbul|Turkey)$/.test(yer) || dil === 'tr') return 'tr';
    return dil === 'ru' || RUSCA.test(yer) ? 'ru' : 'en';
  };
  const sorulan = new URLSearchParams(location.search).get('dil'); let kod = sorulan;
  if (gecerli(sorulan)) sakla(sorulan); else { kod = null; try { kod = localStorage.getItem(SAKLI); } catch {} if (!gecerli(kod)) kod = otomatik(); }

  const S = Object.create(null), K = [], HARF = /\p{L}/u, DOLU = /[\p{L}\d]/u, ATLA = 'script,style,svg,noscript,[translate="no"]';
  const bul = (k) => {
    if (k in S) return S[k]; for (const [r, y] of K) if (r.test(k)) return k.replace(r, y);
    if (k.includes(' · ') && !k.includes('<')) { const y = k.split(' · ').map((p) => bul(p) ?? p).join(' · '); if (y !== k) return y; } // "Destek · Kurulum"
  };
  const c = (m) => { const k = String(m).trim().replace(/\s+/g, ' '), y = k && bul(k); return y === undefined || y === '' ? m : m.match(/^\s*/)[0] + y + m.match(/\s*$/)[0]; };
  window.ARC_DIL = { kod, yerel: DILLER[kod][1], c, ekle: (s, k = []) => { Object.assign(S, s); K.push(...k); } };
  kok.lang = kod;

  /* ---- sayfayı çevirme ---- */
  const bitti = new WeakMap(); // yazı düğümü -> bizim koyduğumuz yazı
  const yaziCevir = (n) => { if (!HARF.test(n.data) || bitti.get(n) === n.data) return; const y = c(n.data); if (y !== n.data) n.data = y; bitti.set(n, y); };
  const nitelik = (e) => { for (const a of ['placeholder', 'title', 'aria-label', 'alt']) { const v = e.getAttribute(a); if (v && HARF.test(v)) { const y = c(v); if (y !== v) e.setAttribute(a, y); } } };
  // Cümlenin içinde <b>, <a> gibi etiketler varsa cümle bütün çevrilir: "<1>Başla</1>'ya tıkla"
  const anahtar = (e, o) => [...e.childNodes].map((n) => {
    if (n.nodeType === 3) return n.data; if (n.nodeType !== 1) return '';
    const i = o.push(n), ic = n.matches(ATLA) || !DOLU.test(n.textContent) ? '' : anahtar(n, o); return ic ? `<${i}>${ic}</${i}>` : `<${i}/>`;
  }).join('').replace(/\s+/g, ' ').trim();
  const kur = (e, y, o) => { // aynı etiketler (bağlantıları, dinleyicileriyle) yeni sıraya dizilir
    const yigin = [[e, []]];
    for (const p of y.split(/(<\/?\d+\/?>)/)) {
      const m = /^<(\/?)(\d+)(\/?)>$/.exec(p), son = yigin.at(-1);
      if (!m) { if (p) { const t = document.createTextNode(p); bitti.set(t, p); son[1].push(t); } }
      else if (m[1]) { son[0].replaceChildren(...son[1]); yigin.pop(); }
      else { const d = o[m[2] - 1]; son[1].push(d); if (!m[3]) yigin.push([d, []]); }
    }
    e.replaceChildren(...yigin[0][1]);
  };
  const karisik = (e) => { const l = [...e.childNodes]; return l.some((n) => n.nodeType === 3 && HARF.test(n.data)) && l.some((n) => n.nodeType === 1 && !n.matches(ATLA) && DOLU.test(n.textContent)); };
  const gez = (e) => {
    if (e.matches(ATLA)) return; nitelik(e);
    if (karisik(e)) { const o = [], y = bul(anahtar(e, o)); if (y !== undefined) { kur(e, y, o); e.querySelectorAll('*').forEach(nitelik); return; } }
    for (const n of [...e.childNodes]) if (n.nodeType === 3) yaziCevir(n); else if (n.nodeType === 1) gez(n);
  };
  const izle = () => {
    const goz = new MutationObserver((l) => {
      const is = new Set();
      for (const m of l) {
        if (m.type === 'attributes') { if (!m.target.closest(ATLA)) nitelik(m.target); } else if (m.type === 'characterData') is.add(m.target.parentElement);
        else if (m.addedNodes.length) { if ([...m.target.childNodes].some((n) => n.nodeType === 3 && HARF.test(n.data))) is.add(m.target); else m.addedNodes.forEach((n) => { if (n.nodeType === 1) is.add(n); }); }
      }
      for (const e of is) if (e && e.isConnected && !e.closest(ATLA)) gez(e);
      goz.takeRecords(); // kendi değiştirdiklerimiz
    });
    goz.observe(kok, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label', 'alt'] });
  };

  /* ---- seçici ---- */
  const YER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg><span></span><select aria-label="Dil / Language / Язык"><option value="tr">Türkçe</option><option value="en">English</option><option value="ru">Русский</option></select>';
  const secici = () => {
    let l = document.querySelectorAll('.dil-sec');
    if (!l.length && window.top === window) { const d = document.createElement('label'); d.className = 'dil-sec dil-kose'; d.setAttribute('translate', 'no'); d.innerHTML = YER; document.body.append(d); l = [d]; }
    l.forEach((d) => {
      const s = d.querySelector('select'); s.value = kod; d.querySelector('span').textContent = DILLER[kod][0];
      s.addEventListener('change', () => { sakla(s.value); const u = new URL(location.href); u.searchParams.delete('dil'); if (u.href === location.href) location.reload(); else location.replace(u.href); });
    });
  };

  const hazir = (f) => { if (document.readyState !== 'loading') f(); else document.addEventListener('readystatechange', f, { once: true }); }; // defer betiklerinden önce
  if (kod === 'tr') { hazir(secici); return; }
  for (const d of ['', ...ek]) document.write(`<script src="/dil/${kod}${d && '-' + d}.js?v=${SURUM}"><\/script>`);
  // tabelalar tuvale çizilir
  if (ek.includes('oyun')) for (const a of ['fillText', 'strokeText', 'measureText']) { const P = CanvasRenderingContext2D.prototype, e = P[a]; P[a] = function (m, ...k) { return e.call(this, c(m), ...k); }; }
  kok.style.visibility = 'hidden'; const goster = () => { kok.style.visibility = ''; }; setTimeout(goster, 4000);
  // üstünde Türkçe tabela olan oyun kareleri: poster.jpg -> poster-en.jpg
  const resimler = () => { for (const e of document.querySelectorAll('img, source')) for (const n of ['srcset', 'src']) { const v = e.getAttribute(n), y = v && v.replace(/(\/oyun\/(?:vitrin-\w+|poster|oyna\/kapak))\.(webp|jpg)/g, `$1-${kod}.$2`); if (y !== v) e.setAttribute(n, y); } };
  let basladi = false, secildi = false;
  const basla = () => { if (basladi) return; basladi = true; try { resimler(); gez(kok); izle(); if (document.querySelector('.dil-sec')) { secildi = true; secici(); } } finally { goster(); } };
  // Sayfa sonundaki büyük betikler inerken yazılar beklemesin: ilk betiğe gelince üstündeki her şey hazırdır
  const goz0 = new MutationObserver((l) => { if (l.some((m) => [...m.addedNodes].some((n) => n.nodeName === 'SCRIPT' && n.src && n.parentNode === document.body && !n.defer && !n.async && n.type !== 'module'))) { goz0.disconnect(); basla(); } });
  goz0.observe(kok, { childList: true, subtree: true });
  hazir(() => { goz0.disconnect(); basla(); if (!secildi) secici(); });
})();
