// IMTELC Connect: QR code personalizado (pontos arredondados, cantos em vinho e escudo da escola ao centro)
(function () {
  const VINHO = '#7b1230', ESCURO = '#4a0d1c';
  const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); } }

  function draw(model, logo) {
    const n = model.getModuleCount(), Q = 2, S = 720, cell = S / (n + Q * 2);
    const cv = document.createElement('canvas'); cv.width = cv.height = S;
    cv.style.cssText = 'width:240px;height:240px;max-width:100%;border-radius:16px;display:block';
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
    const at = v => (v + Q) * cell;
    // área do escudo (só se o logo carregou): ~22% da largura
    const L = logo ? Math.round(n * 0.22) | 1 : 0, a = Math.floor((n - L) / 2), b = a + L;
    const inLogo = (r, c) => logo && r >= a - 1 && r <= b && c >= a - 1 && c <= b;
    const inEye = (r, c) => (r < 8 && c < 8) || (r < 8 && c > n - 9) || (r > n - 9 && c < 8);
    const grad = g.createLinearGradient(0, 0, S, S); grad.addColorStop(0, VINHO); grad.addColorStop(1, ESCURO);
    g.fillStyle = grad;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (!model.isDark(r, c) || inEye(r, c) || inLogo(r, c)) continue;
      rr(g, at(c) + cell * .02, at(r) + cell * .02, cell * .96, cell * .96, cell * .25); g.fill();
    }
    // cantos de localização
    [[0, 0], [0, n - 7], [n - 7, 0]].forEach(([r, c]) => {
      const x = at(c), y = at(r);
      g.fillStyle = ESCURO; rr(g, x, y, cell * 7, cell * 7, cell * 1); g.fill();
      g.fillStyle = '#fff'; rr(g, x + cell, y + cell, cell * 5, cell * 5, cell * .6); g.fill();
      g.fillStyle = VINHO; rr(g, x + cell * 2, y + cell * 2, cell * 3, cell * 3, cell * 1); g.fill();
    });
    if (logo) {
      const x = at(a), y = at(a), s = L * cell, pad = s * .1;
      g.save(); g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = cell * .8; g.fillStyle = '#fff'; rr(g, x, y, s, s, s * .2); g.fill(); g.restore();
      g.lineWidth = cell * .25; g.strokeStyle = VINHO; rr(g, x, y, s, s, s * .2); g.stroke();
      const k = Math.min((s - pad * 2) / logo.width, (s - pad * 2) / logo.height), w = logo.width * k, h = logo.height * k;
      g.drawImage(logo, x + (s - w) / 2, y + (s - h) / 2, w, h);
    }
    return cv;
  }

  async function styleQr() {
    const host = document.getElementById('qr'); if (!host) return;
    const show = () => { host.style.visibility = ''; host.style.minHeight = ''; };
    let model; try { const tmp = document.createElement('div'); model = new QRCode(tmp, { text: location.origin + '/', width: 256, height: 256, correctLevel: QRCode.CorrectLevel.H })._oQRCode; } catch (e) { return show(); }
    if (!model || !model.getModuleCount) return show(); // mantém o QR simples se a biblioteca for diferente
    const logo = await loadImg('/img/qr-logo.png').catch(() => null);
    if (!document.getElementById('qr')) return;
    const cv = draw(model, logo); host.innerHTML = ''; host.appendChild(cv); show();
    if (document.getElementById('qr-save')) return;
    const b = document.createElement('button'); b.id = 'qr-save'; b.className = 'b s sm'; b.style.marginTop = '8px'; b.textContent = '⬇️ Guardar imagem do QR';
    b.onclick = () => cv.toBlob(async blob => {
      const f = new File([blob], 'imtelc-connect-qr.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: 'IMTELC Connect' }); return; } catch (e) { return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'imtelc-connect-qr.png'; document.body.appendChild(a); a.click(); a.remove();
    }, 'image/png');
    host.after(b);
  }
  loadImg('/img/qr-logo.png').catch(() => null);
  try { const _sh = share; share = function () { _sh.apply(this, arguments); const h = document.getElementById('qr'); if (h) { h.style.visibility = 'hidden'; h.style.minHeight = '256px'; } styleQr(); }; } catch (e) {}
})();
