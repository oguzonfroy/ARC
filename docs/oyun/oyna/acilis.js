// Oyun dosyasından önce çalışır: tarayıcı 3B çizemiyorsa ya da dosya inmezse oyuncuya söyler.
(() => {
  const dur = m => { const b = document.getElementById('basla'), o = document.getElementById('ozet'); b.hidden = true; document.getElementById('cubuk').hidden = true; o.textContent = m; o.setAttribute('role', 'alert'); };
  let var3b = false; try { const g = document.createElement('canvas').getContext('webgl2'); var3b = !!g; g?.getExtension('WEBGL_lose_context')?.loseContext(); } catch {}
  if (!var3b) { dur('Bu tarayıcı üç boyutlu görüntüyü açamadı. Tarayıcı ayarlarından donanım hızlandırmayı aç ya da Chrome, Edge veya Firefox ile dene.'); return; }
  const bozuk = () => { if (document.getElementById('basla').disabled) dur('Oyun yüklenemedi. Sayfayı yenileyip tekrar dene.'); };
  addEventListener('error', e => { if (e.target?.src?.includes('oyun.js') || /oyun\.js/.test(e.filename || '')) bozuk(); }, true); addEventListener('unhandledrejection', bozuk);
})();
