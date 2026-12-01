// IMTELC Connect: atualização automática + botão "Atualizar" (sem precisar de recarregar a página)
(function () {
  let busy = false, hooked = null, last = 0, hiddenAt = 0;
  const sig = a => (a || []).map(m => m.id + ':' + (m.edited ? 1 : 0) + ':' + String(m.body || '').length + ':' + (m.read_at ? 2 : m.delivered_at ? 1 : 0)).join(',');
  const ready = () => typeof ME !== 'undefined' && ME && typeof T !== 'undefined' && T;

  async function sync(full) {
    if (busy) return true;
    if (!ready() || (typeof MR !== 'undefined' && MR)) return false;
    busy = true;
    try {
      const inChat = V === 'chat' && C !== null;
      if (full) {
        await load();
        if (V === 'grupo' && P) { try { GD = await api('GET', '/groups/' + P); } catch (e) {} }
        if (typeof C === 'string' && C[0] === 'G') { try { GM[C.slice(1)] = await api('GET', '/groups/' + C.slice(1) + '/messages'); } catch (e) {} }
        const typing = ['INPUT', 'TEXTAREA'].includes(document.activeElement && document.activeElement.tagName);
        if (!inChat && V !== 'perfil' && !typing && !SVW && !SC && !modal.classList.contains('on')) render(); else refreshChat();
      } else {
        let ch = false;
        const [m, d, g] = await Promise.all([api('GET', '/messages'), api('GET', '/dms'), api('GET', '/groups').catch(() => null)]);
        if (sig(m) !== sig(MSGS)) { MSGS = m; ch = true; }
        if (sig(d) !== sig(DMS)) { DMS = d; ch = true; }
        if (g && JSON.stringify(g) !== JSON.stringify(GR)) { GR = g; ch = true; }
        if (typeof C === 'string' && C[0] === 'G') {
          const id = C.slice(1), gm = await api('GET', '/groups/' + id + '/messages').catch(() => null);
          if (gm && sig(gm) !== sig(GM[id])) { GM[id] = gm; ch = true; }
        }
        if (ch) refreshChat();
      }
      return true;
    } catch (e) { return false; /* sem rede: tenta outra vez no próximo ciclo */ }
    finally { busy = false; last = Date.now(); }
  }

  function wake() {
    if (!ready()) return;
    if (SOCK && !SOCK.connected && !SOCK.active) SOCK.connect();
    sync(Date.now() - hiddenAt > 30000);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else wake(); });
  addEventListener('focus', wake); addEventListener('pageshow', wake); addEventListener('online', wake);

  // Botão "Atualizar" ao lado de "Partilhar"
  function addBtn() {
    const sh = document.querySelector('header button[onclick^="share"]');
    if (!sh || document.getElementById('upd-btn')) return;
    const st = document.createElement('style');
    st.textContent = '@keyframes updspin{to{transform:rotate(360deg)}}#upd-btn svg{display:block}#upd-btn.spin svg{animation:updspin .8s linear infinite}';
    document.head.appendChild(st);
    const b = document.createElement('button');
    b.id = 'upd-btn'; b.className = 'b s sm'; b.setAttribute('aria-label', 'Atualizar'); b.title = 'Atualizar';
    b.style.cssText = 'color:#fff;border-color:#fff;padding:6px 9px';
    b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 11-2.3-5.7M20 4v5h-5"/></svg>';
    b.onclick = async () => {
      if (b.classList.contains('spin')) return;
      if (!ready()) return toast('Entra na tua conta primeiro.');
      b.classList.add('spin');
      if (SOCK && !SOCK.connected && !SOCK.active) SOCK.connect();
      let ok = false;
      for (let i = 0; i < 3 && !ok; i++) { ok = await sync(true); if (!ok) await new Promise(r => setTimeout(r, 800)); }
      b.classList.remove('spin');
      toast(ok ? 'Atualizado ✓' : 'Sem ligação. Tenta outra vez.');
    };
    sh.after(b);
  }
  addBtn();

  setInterval(() => {
    addBtn();
    if (!ready() || document.hidden) return;
    if (SOCK && SOCK !== hooked) { hooked = SOCK; SOCK.on('connect', () => sync(true)); } // depois de cair a ligação, volta a carregar tudo
    const down = !SOCK || !SOCK.connected;
    if (down && SOCK && !SOCK.active) SOCK.connect();
    if (Date.now() - last >= (down ? 5000 : 20000)) sync(false);
  }, 2500);
})();
