/* IMTELC Connect · camada técnica (carrega por último)
   - ecrã de entrada novo e boas-vindas depois de criar conta
   - mensagens a entrar com animação (só as novas) + botão "ir para o fim"
   - indicador "a escrever" com três pontos em onda */
(function () {
  'use strict';
  const $q = (s, r) => (r || document).querySelector(s);
  const safe = (f) => { try { return f(); } catch (e) { return undefined; } };
  const E = (t) => (typeof esc === 'function' ? esc(t) : String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  /* ---------- Ecrã de entrada ---------- */
  const I = {
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.5A8 8 0 1121 12z"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 5c4.5 0 8 3.6 9.5 7-1.5 3.4-5 7-9.5 7s-8-3.6-9.5-7C4 8.6 7.5 5 12 5z"/></svg>',
  };

  window.authView = function () {
    const reg = A === 'reg';
    return `<div class="au">
 <div class="au-top"><img class="au-logo" src="/img/logo-grande.png" alt="Logótipo IMTELC"><h1>IMTELC<span>Connect</span></h1><p>Ensino médio · 10ª a 13ª classe</p><h2 class="au-hi">${reg ? 'Cria a tua conta' : greet() + (lsg('pro-lastname', '') ? ', ' + E(lsg('pro-lastname', '')) : '')}</h2><p class="au-sub">${reg ? 'Junta-te à comunidade da escola.' : lsg('pro-lastname', '') ? 'Que bom ver-te de volta. Entra para continuar.' : 'Seja bem-vindo ao IMTELC Connect.'}</p></div>
 <div class="au-card">
  <div class="au-tabs" role="tablist"><button type="button" role="tab" class="${reg ? '' : 'on'}" onclick="A='login';ERR='';render()">Entrar</button><button type="button" role="tab" class="${reg ? 'on' : ''}" onclick="A='reg';ERR='';render()">Criar conta</button></div>
  ${ERR ? `<p class="warn" role="alert">${E(ERR)}</p>` : ''}
  <form onsubmit="event.preventDefault();doAuth();return false" autocomplete="on">
  ${reg ? '<label for="n">Nome completo</label><input id="n" maxlength="60" autocomplete="name">' : ''}
  <label for="us">Utilizador</label><input id="us" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="20" autocomplete="username">
  <label for="pw">Palavra-passe</label><div class="au-pw"><input id="pw" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}"><button type="button" class="au-eye" onclick="PRO_eye(this)" aria-label="Mostrar palavra-passe">${SV('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>', 20)}</button></div>
  ${reg ? `<div class="au-row"><div><label for="g">Género</label><select id="g"><option value="M">Masculino</option><option value="F">Feminino</option></select></div><div><label for="c">Classe</label><select id="c">${opts(CL, 10, clab)}</select></div><div><label for="s">Sala</label><input id="s" maxlength="10"></div></div>
  <label for="cu">Curso</label><select id="cu">${opts(CUR)}</select><label>Como te descreves?</label><div class="au-chk">${chk()}</div>` : ''}
  <button class="b au-go" type="submit">${reg ? 'Criar conta' : 'Entrar'}${SV('<path d="M5 12h14M13 6l6 6-6 6"/>', 20)}</button>
  </form>
 </div>
 ${reg ? '' : `<div class="au-feat"><div>${I.chat}Chats e grupos</div><div>${I.mic}Áudios</div><div>${I.eye}Estados 24 h</div></div>`}
 <p class="au-foot">${reg ? 'Ao criar conta aceitas as regras da escola.' : 'Escola IMTELC · acesso só para alunos'}</p>
</div>`;
  };

  /* ---------- Boas-vindas ---------- */
  function welcome() {
    if (!ME || $q('#pro-welcome')) return;
    const nome = String(ME.name || ME.username || '').trim().split(/\s+/)[0] || '';
    const d = document.createElement('div');
    d.id = 'pro-welcome';
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Boas-vindas');
    d.innerHTML = `<div class="wl-in">
 <div class="wl-badge"><svg viewBox="0 0 96 96"><circle class="wl-ring" cx="48" cy="48" r="46"/><path class="wl-tick" d="M29 49l13 13 25-27"/></svg></div>
 <div class="wl-k">Conta criada</div>
 <h1>${greet()}${nome ? ', ' + E(nome) : ''}</h1>
 <p class="wl-p">Seja muito bem-vindo ao IMTELC Connect. Eu sou o teu guia e vou mostrar-te, em menos de um minuto, como tudo funciona.</p>
 <div class="wl-steps">
  <div class="wl-step"><span class="wl-n">01</span><div><b>Conversas</b><span>Chat geral, grupos e mensagens directas.</span></div></div>
  <div class="wl-step"><span class="wl-n">02</span><div><b>Feed e estados</b><span>Publica e partilha momentos de 24 h.</span></div></div>
  <div class="wl-step"><span class="wl-n">03</span><div><b>O teu perfil</b><span>Foto, capa, temas e muito mais.</span></div></div>
 </div>
 <button class="b wl-go" id="wl-perfil" type="button">Começar o guia</button>
 <button class="wl-alt" id="wl-chat" type="button">Agora não, obrigado</button>
 <div class="wl-meta">IMTELC CONNECT · ENSINO MÉDIO</div>
</div>`;
    document.body.appendChild(d);
    const close = (v) => { d.remove(); if (v) { lss('pro-tour:' + ME.id, '2'); setTimeout(() => startTour(0), 250); } else { lss('pro-tour:' + ME.id, 'done'); safe(() => go('chat')); } };
    $q('#wl-perfil', d).onclick = () => close(true);
    $q('#wl-chat', d).onclick = () => close(false);
  }
  const od = window.doAuth;
  if (typeof od === 'function') {
    window.doAuth = async function () {
      const reg = A === 'reg';
      const r = await od.apply(this, arguments);
      if (reg && ME && !ERR) { lss('pro-tour:' + ME.id, '1'); wbDone = true; welcome(); }
      return r;
    };
  }

  /* ---------- Mensagens novas: animação + botão para o fim ---------- */
  const seen = new Map();   // scope -> { max, first: Map(id -> t) }
  let unread = 0;
  const box = () => $q('#chatbox');
  const near = (b) => b.scrollHeight - b.scrollTop - b.clientHeight < 90;

  function downBtn() {
    const cv = $q('.cv');
    if (!cv) return null;
    let b = $q('#pro-down', cv);
    if (!b) {
      b = document.createElement('button');
      b.id = 'pro-down'; b.type = 'button'; b.setAttribute('aria-label', 'Ir para as mensagens mais recentes');
      b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg><b></b>';
      b.onclick = () => { const x = box(); if (x) x.scrollTo({ top: x.scrollHeight, behavior: 'smooth' }); unread = 0; paintDown(); };
      cv.appendChild(b);
    }
    return b;
  }
  function paintDown() {
    const x = box(); if (!x) return;
    const b = downBtn(); if (!b) return;
    const far = !near(x);
    b.classList.toggle('on', far);
    if (!far) unread = 0;
    const c = $q('b', b); if (c) c.textContent = unread ? String(unread) : '';
  }

  function scan() {
    const b = box(); if (!b) return;
    const key = String(C);
    const bws = b.querySelectorAll('.bw[data-id]');
    let st = seen.get(key);
    const now = Date.now();
    if (!st) {
      st = { max: 0, first: new Map() };
      bws.forEach((w) => { st.max = Math.max(st.max, +w.dataset.id || 0); });
      seen.set(key, st);
      paintDown();
      return;
    }
    const list = [...bws].slice(-30);
    const fresh = list.filter((w) => (+w.dataset.id || 0) > st.max);
    const burst = fresh.length > 0 && fresh.length <= 3;
    let mine = 0;
    fresh.forEach((w) => {
      const id = +w.dataset.id;
      st.max = Math.max(st.max, id);
      if (burst) st.first.set(id, now);
      if (!w.classList.contains('me')) mine++;
    });
    list.forEach((w) => {
      const t = st.first.get(+w.dataset.id);
      if (t == null) return;
      const el = now - t;
      if (el < 320) { w.classList.add('nw'); const bb = $q('.bb', w); if (bb) bb.style.animationDelay = (-el) + 'ms'; }
    });
    if (burst && mine && !near(b)) unread += mine;
    paintDown();
  }

  /* ---------- A escrever… (três pontos em onda) ---------- */
  const typing = new Map(); // room:uid -> { room, uid, until }
  const typOf = () => {
    const now = Date.now(), r = String(C);
    for (const [k, t] of typing) if (t.until < now) typing.delete(k);
    return [...typing.values()].filter((t) => t.room === r && !(ME && t.uid === ME.id));
  };
  function drawTyp() {
    const b = box();
    const old = $q('#pro-typ');
    if (!b) { if (old) old.remove(); return; }
    const who = typOf();
    if (!who.length) { if (old) old.remove(); return; }
    const g = typeof C === "string";
    const nm = who.map((t) => safe(() => USERS.find((u) => u.id === t.uid).name)).filter(Boolean);
    const label = g ? E(nm.length > 1 ? nm.length + ' pessoas' : (nm[0] || '')) : '';
    if (old && old.parentNode === b && old === b.lastElementChild) { return; }
    if (old) old.remove();
    const w = document.createElement('div');
    w.id = 'pro-typ'; w.className = 'bw typ';
    w.setAttribute('role', 'status'); w.setAttribute('aria-label', 'A escrever');
    const ph = Date.now() % 1250;
    w.innerHTML = `<div class="bb">${label ? `<div class="bn">${label}</div>` : ''}<div class="tdots"><i style="animation-delay:${-ph}ms"></i><i style="animation-delay:${-ph + 160}ms"></i><i style="animation-delay:${-ph + 320}ms"></i></div></div>`;
    const was = near(b);
    b.appendChild(w);
    if (was) b.scrollTop = 1e9;
  }
  const hooked = new WeakSet();
  function hook() {
    const s = SOCK;
    if (!s || hooked.has(s)) return;
    hooked.add(s);
    s.on('typing', (p) => {
      if (!p || (ME && p.uid === ME.id)) return;
      typing.set(p.room + ':' + p.uid, { room: String(p.room), uid: p.uid, until: Date.now() + 3600 });
      drawTyp();
    });
    s.on('vo', (p) => { if (p && p.id) { VO.set(+p.id, { alive: false, at: Date.now() }); voPaint(); } });
    // mensagem recebida do mesmo autor limpa o indicador
    ['msg', 'dm', 'gmsg'].forEach((ev) => s.on(ev, (m) => {
      const u = m && (m.user_id || m.from_id || m.uid);
      if (!u) return;
      for (const [k, t] of typing) if (t.uid === u) typing.delete(k);
      drawTyp();
    }));
  }


  /* ---------- Partilhar / QR / Instalar nas Configurações ---------- */
  const qrSvg = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="6" height="6" rx="1"/><rect x="14.5" y="3.5" width="6" height="6" rx="1"/><rect x="3.5" y="14.5" width="6" height="6" rx="1"/><path d="M14.5 14.5h2.5v2.5M20.5 14.5v.01M14.5 20.5h2.5M20.5 17v3.5"/></svg>';
  const dlSvg = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14"/></svg>';
  const chev = '<span class="ch2" aria-hidden="true" style="margin-left:auto;color:var(--m)">›</span>';
  function settingsExtra() {
    if (typeof V === 'undefined' || V !== 'perfil' || $q('#pro-share')) return;
    const h = $q('#app .shd h2');
    if (!h || h.textContent.trim() !== 'Configurações') return;
    const first = $q('#app .sg');
    if (!first) return;
    const can = safe(() => !!DP);
    const row = (id, ic, t, sub, on) => `<button class="sr" id="${id}" onclick="${on}"><span class="ic">${ic}</span><span class="tx"><b>${t}</b><small>${sub}</small></span>${chev}</button>`;
    const g = document.createElement('div');
    g.className = 'sg'; g.id = 'pro-share';
    g.innerHTML = row('pro-qr', qrSvg, 'Partilhar e QR code', 'Link e QR para convidar', 'share()') + (can ? row('pro-inst', dlSvg, 'Instalar aplicação', 'Adicionar ao ecrã inicial', 'inst();this.remove()') : '');
    first.after(g);
  }


  /* ======================================================================
     Pressão longa nas mensagens · menu em vidro · afixar · visualização única
     ====================================================================== */
  const SV = (p, w) => `<svg viewBox="0 0 24 24" width="${w || 22}" height="${w || 22}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const PIN = '<path d="M9 3.5h6l-.8 5.2 3 3.3v1.8H6.8V12l3-3.3z"/><path d="M12 13.8V20.5"/>';
  const SEARCH = '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>';
  const STAR = '<path d="M12 4l2.5 5.2 5.5.8-4 3.9.9 5.6L12 16.9 7.1 19.5 8 13.9 4 10l5.5-.8z"/>';
  const ONCE = '<circle cx="12" cy="12" r="9" stroke-dasharray="3.6 2.6"/><path d="M10.2 9.6L12.4 8v8"/>';
  const toastS = (t) => safe(() => toast(t));
  const isDmNow = () => /^\d+$/.test(String(C));

  /* --- afixar mensagens (guardado neste dispositivo, por conversa) --- */
  const pmKey = () => 'pro-pm:' + (ME ? ME.id : 0);
  const pmAll = () => { try { return JSON.parse(localStorage.getItem(pmKey())) || {}; } catch (e) { return {}; } };
  const pmList = () => pmAll()[String(C)] || [];
  const pmHas = (id) => pmList().some((x) => +x.id === +id);
  function pmToggle(id) {
    const m = safe(() => itemsAll().find((x) => +x.id === +id)); if (!m) return;
    const all = pmAll(), k = String(C), cur = all[k] || [], had = cur.some((x) => +x.id === +id);
    all[k] = had ? cur.filter((x) => +x.id !== +id) : [{ id: +id, name: safe(() => who(m)) || '', body: String(m.body).slice(0, 160), t: m.t || m.created_at || '' }, ...cur].slice(0, 20);
    try { localStorage.setItem(pmKey(), JSON.stringify(all)); } catch (e) {}
    modal.classList.remove('on'); toastS(had ? 'Mensagem desafixada.' : 'Mensagem afixada.');
    safe(() => refreshChat());
  }
  window.PRO_pm = pmToggle;
  function pmOpen() {
    const l = pmList();
    const rows = l.map((x) => `<div class="pm-row"><button type="button" class="pm-go" onclick="PRO_pmGo(${x.id})"><b>${E(x.name || 'Mensagem')}</b><span>${safe(() => pvt(x.body)) || E(x.body)}</span></button><button type="button" class="pm-un" aria-label="Desafixar" onclick="PRO_pm(${x.id});PRO_pmOpen()">${SV(PIN, 20)}</button></div>`).join('');
    mbox.innerHTML = `<div class="shx"><div class="grip"></div><h3 class="om-t">Mensagens afixadas</h3>${rows || '<p class="om-n">Pressiona numa mensagem e escolhe «Afixar mensagem».</p>'}</div>`;
    modal.classList.add('on'); glassify();
  }
  window.PRO_pmOpen = pmOpen;
  window.PRO_pmGo = (id) => {
    modal.classList.remove('on');
    const el = document.getElementById('m' + id);
    if (!el) return toastS('Essa mensagem está fora do histórico carregado.');
    el.scrollIntoView({ block: 'center' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1400);
  };

  /* --- menu em vidro --- */
  function glassify() { const sh = mbox.querySelector('.shx'); if (sh) mbox.classList.add('glass'); }
  let LP = false, hot = null;
  const mmOrig = window.msgMenu;
  if (typeof mmOrig === 'function') {
    window.msgMenu = function (id) {
      if (!LP) return;                       // o toque simples já não abre o menu
      mmOrig.apply(this, arguments);
      safe(() => {
        if (!modal.classList.contains('on')) return;
        const sh = mbox.querySelector('.shx'); if (!sh) return;
        const m = itemsAll().find((x) => +x.id === +id);
        const vo = m && VORE.test(String(m.body));
        if (vo) sh.querySelectorAll('.act').forEach((b) => { const o = b.getAttribute('onclick') || ''; if (/^(cp2|fwdOpen|editMsg)\(/.test(o)) b.remove(); });
        const pinned = pmHas(id);
        const btn = document.createElement('button'); btn.className = 'act'; btn.type = 'button';
        btn.setAttribute('onclick', `PRO_pm(${+id})`);
        btn.innerHTML = SV(PIN) + `<span>${pinned ? 'Desafixar mensagem' : 'Afixar mensagem'}</span>`;
        const fw = [...sh.querySelectorAll('.act')].find((b) => /fwdOpen/.test(b.getAttribute('onclick') || ''));
        (fw || sh.querySelector('.act'))?.after(btn);
        if (!sh.querySelector('.act')) sh.appendChild(btn);
        sh.parentElement.classList.add('glass');
        if (hot) hot.classList.remove('lp-hot');
        hot = document.getElementById('m' + id); if (hot) hot.classList.add('lp-hot');
      });
    };
  }
  new MutationObserver(() => { if (!modal.classList.contains('on')) { if (hot) hot.classList.remove('lp-hot'); hot = null; } }).observe(modal, { attributes: true, attributeFilter: ['class'] });
  // marca qualquer folha de baixo como vidro
  new MutationObserver(() => { const sh = mbox && mbox.querySelector('.shx'); if (sh && sh.parentElement) sh.parentElement.classList.add('glass'); }).observe(mbox, { childList: true });

  /* --- gesto de pressão --- */
  let t0 = 0, px = 0, py = 0, lpAt = 0;
  const cancel = () => { clearTimeout(t0); t0 = 0; };
  document.addEventListener('pointerdown', (e) => {
    const bb = e.target.closest && e.target.closest('#chatbox .bb'); if (!bb || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (e.target.closest('button, audio, input, textarea')) return;
    const w = bb.closest('.bw'); const id = w && +w.dataset.id; if (!id) return;
    px = e.clientX; py = e.clientY; cancel();
    t0 = setTimeout(() => { t0 = 0; lpAt = Date.now(); if (navigator.vibrate) safe(() => navigator.vibrate(14)); LP = true; try { msgMenu(id); } finally { LP = false; } }, 360);
  }, true);
  document.addEventListener('pointermove', (e) => { if (t0 && Math.hypot(e.clientX - px, e.clientY - py) > 9) cancel(); }, true);
  ['pointerup', 'pointercancel', 'scroll'].forEach((t) => document.addEventListener(t, cancel, true));
  document.addEventListener('click', (e) => { if (Date.now() - lpAt < 700 && e.target.closest && e.target.closest('#chatbox .bb')) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('#chatbox .bb, .ci[data-cc-key], #pl .card')) e.preventDefault(); }, true);
  document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('#chatbox .bb')) { LP = true; setTimeout(() => { LP = false; }, 0); } }, true);

  /* --- Pessoas: pressionar para afixar a conversa --- */
  let pt = 0, ppx = 0, ppy = 0, pAt = 0;
  document.addEventListener('pointerdown', (e) => {
    const card = e.target.closest && e.target.closest('#pl .card'); if (!card || e.target.closest('button')) return;
    const row = card.querySelector('.row[onclick]'); const mm = row && /go\('perfil',(\d+)\)/.exec(row.getAttribute('onclick') || ''); if (!mm) return;
    const name = (card.querySelector('b') || {}).textContent || '';
    ppx = e.clientX; ppy = e.clientY; clearTimeout(pt);
    pt = setTimeout(() => { pAt = Date.now(); if (navigator.vibrate) safe(() => navigator.vibrate(14)); safe(() => ConnectChat.pinMenu(mm[1], name)); }, 480);
  }, true);
  document.addEventListener('pointermove', (e) => { if (pt && Math.hypot(e.clientX - ppx, e.clientY - ppy) > 10) { clearTimeout(pt); pt = 0; } }, true);
  ['pointerup', 'pointercancel', 'scroll'].forEach((t) => document.addEventListener(t, () => { clearTimeout(pt); pt = 0; }, true));
  document.addEventListener('click', (e) => { if (Date.now() - pAt < 700 && e.target.closest && e.target.closest('#pl .card')) { e.stopPropagation(); e.preventDefault(); } }, true);

  /* --- 3 pontos: pesquisar, afixadas, favoritas --- */
  const cmOrig = window.chatMenu;
  if (typeof cmOrig === 'function') {
    window.chatMenu = async function () {
      await cmOrig.apply(this, arguments);
      safe(() => {
        const sh = mbox.querySelector('.shx'), t = sh && sh.querySelector('.om-t'); if (!t || sh.querySelector('.pro-om')) return;
        const R = (on, ic, tt, sub) => `<button type="button" class="om-r pro-om" onclick="${on}"><span class="om-i">${SV(ic)}</span><span class="om-x"><b>${tt}</b><small>${sub}</small></span><span class="om-c" aria-hidden="true">›</span></button>`;
        const n = pmList().length;
        t.insertAdjacentHTML('afterend',
          R('modal.classList.remove(\'on\');ConnectChat.search()', SEARCH, 'Pesquisar na conversa', 'Procurar no histórico') +
          R('PRO_pmOpen()', PIN, 'Mensagens afixadas', n ? n + ' nesta conversa' : 'Nenhuma ainda') +
          R('modal.classList.remove(\'on\');ConnectChat.favourites()', STAR, 'Mensagens favoritas', 'Guardadas neste dispositivo'));
        sh.parentElement.classList.add('glass');
      });
    };
  }

  /* --- visualização única --- */
  const VORE = /^🔒1x:(\d+)$/;
  const VO = new Map();            // id -> { alive, at }
  let voAsk = 0;
  function voFetch(ids) {
    if (!ids.length) return;
    api('GET', '/vo/status?ids=' + ids.join(',')).then((r) => {
      const al = new Set((r && r.alive) || []), au = new Set((r && r.aud) || []), now = Date.now();
      ids.forEach((i) => { const o = VO.get(i); VO.set(i, { alive: al.has(i), at: now, aud: au.has(i) || !!(o && o.aud) }); });
      voPaint(); paintList();
    }).catch(() => {});
  }
  function voCheck(ids) {
    const now = Date.now();
    const need = [...new Set(ids)].filter((i) => { const v = VO.get(i); return !v || (v.alive && now - v.at > 30000); });
    need.forEach((i) => { const v = VO.get(i); VO.set(i, { alive: v ? v.alive : true, at: now, aud: v ? v.aud : false }); });
    if (need.length) voFetch(need);
  }
  function voPaint() {
    const b = box(); if (!b) return;
    const ids = [];
    b.querySelectorAll('.bw[data-id]').forEach((w) => {
      const sp = w.querySelector('.bb > span'); if (!sp) return;
      const mm = VORE.exec(sp.textContent.trim()); if (!mm) { return; }
      const id = +mm[1], mine = w.classList.contains('me'), v = VO.get(id), alive = v ? v.alive : true;
      ids.push(id);
      sp.className = 'vo ' + (alive ? 'alive' : 'gone') + (mine ? ' mine' : '');
      sp.dataset.vo = id;
      sp.innerHTML = `<i class="vo-i">${SV(alive ? ONCE : '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.3l2.4 2.4 4.6-5"/>', 20)}</i><i class="vo-x"><b>${alive ? (v && v.aud ? 'Áudio privado' : 'Mensagem privada') : (v && v.aud ? 'Áudio de visualização única' : 'Visualização única')}</b><em>${alive ? (mine ? 'Enviada · por abrir' : 'Toca para abrir') : (mine ? 'Aberta' : 'Já aberta')}</em></i>${alive && !mine ? `<i class="vo-g">${SV('<path d="M9 6l6 6-6 6"/>', 18)}</i>` : ''}`;
    });
    voCheck(ids);
  }
  function paintList() {
    document.querySelectorAll('#chatbox .qt, .rpb .rx span').forEach((p) => { if (p.textContent.indexOf('🔒1x:') > -1) p.innerHTML = p.innerHTML.replace(/🔒1x:\d+/, SV(ONCE, 14).replace('<svg', '<svg class="vo-s"') + ' Visualização única'); });
    document.querySelectorAll('.ci .pv').forEach((p) => { if (p.textContent.indexOf('🔒1x:') > -1) p.innerHTML = p.innerHTML.replace(/🔒1x:\d+/, SV(ONCE, 14).replace('<svg', '<svg class="vo-s"') + ' Visualização única'); });
  }
  /* ---- leitor de visualização única (ecrã inteiro) ---- */
  const NAT = () => safe(() => window.IMTELCNative && window.IMTELCNative.secure ? window.IMTELCNative : null);
  const MICP = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>';
  const LOCK = '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>';
  const SHIELD = '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>';
  function voWm() {
    const t = E(((ME && ME.name) || 'IMTELC') + ' · ' + new Date().toLocaleDateString('pt-PT'));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="130"><text x="10" y="80" transform="rotate(-24 110 65)" font-family="monospace" font-size="13" fill="white" fill-opacity=".09">${t}</text></svg>`;
    return 'url("data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '")';
  }
  function voClose() {
    const o = document.getElementById('pro-vov'); if (!o) return;
    safe(() => { const a = o.querySelector('audio'); if (a) { a.pause(); a.removeAttribute('src'); a.load(); } });
    o.classList.add('out'); const n = NAT(); if (n) safe(() => n.secure(false));
    document.removeEventListener('visibilitychange', voHide); window.removeEventListener('blur', voHide);
    setTimeout(() => o.remove(), 220);
  }
  function voHide() { const o = document.getElementById('pro-vov'); if (o) o.classList.toggle('hid', document.hidden || !document.hasFocus()); }
  window.PRO_voClose = voClose;
  function voPlayer() {
    return `<div class="vov-a"><button type="button" class="vov-pl" aria-label="Reproduzir">${SV('<path d="M8 5l11 7-11 7z" fill="currentColor"/>', 30)}</button><div class="vov-bar"><i></i></div><span class="vov-tm">0:00</span></div><audio preload="auto" playsinline></audio>`;
  }
  const mmss = (s) => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function voAudioInit(o, src) {
    const a = o.querySelector('audio'), btn = o.querySelector('.vov-pl'), bar = o.querySelector('.vov-bar i'), tm = o.querySelector('.vov-tm');
    a.src = src; let dur = 0;
    const PL = SV('<path d="M8 5l11 7-11 7z" fill="currentColor"/>', 30), PA = SV('<path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/>', 30);
    a.onloadedmetadata = () => { if (isFinite(a.duration)) { dur = a.duration; tm.textContent = mmss(dur); } };
    a.ontimeupdate = () => { const d = isFinite(a.duration) && a.duration ? a.duration : dur; if (d) bar.style.width = Math.min(100, a.currentTime / d * 100) + '%'; tm.textContent = mmss(a.currentTime) + (d ? ' / ' + mmss(d) : ''); };
    a.onended = () => { btn.innerHTML = PL; bar.style.width = '100%'; };
    btn.onclick = () => { if (a.paused) { if (a.ended) a.currentTime = 0; a.play().then(() => { btn.innerHTML = PA; }).catch(() => {}); } else { a.pause(); btn.innerHTML = PL; } };
  }
  window.PRO_voAudio = (tgt) => !!(voOn && /^\d+$/.test(String(tgt)));
  window.PRO_voSent = (id) => { VO.set(id, { alive: true, at: Date.now(), aud: true }); voSet(false); return '🔒1x:' + id; };

  window.PRO_voOpen = async function (id) {
    try {
      const r = await api('POST', '/vo/' + id + '/open');
      VO.set(id, { alive: false, at: Date.now(), aud: !!r.audio });
      const u = safe(() => USERS.find((x) => x.id === C)), nm = u ? u.name : 'Mensagem privada', n = NAT();
      if (n) safe(() => n.secure(true));
      const len = String(r.text || '').length, o = document.createElement('div');
      o.id = 'pro-vov';
      o.innerHTML = `<div class="vov-wm" style="background-image:${voWm()}"></div>
<div class="vov-top"><span class="vov-k">${SV(ONCE, 16)} Visualização única</span><button type="button" class="vov-x" aria-label="Fechar" onclick="PRO_voClose()">${SV('<path d="M6 6l12 12M18 6L6 18"/>', 22)}</button></div>
<div class="vov-mid"><div class="vov-c"><div class="vov-from"><i>${SV(LOCK, 18)}</i><span><b>${E(nm)}</b><small>enviou-te uma mensagem privada</small></span></div>${r.audio ? voPlayer() : `<p class="vov-t${len < 60 ? ' big' : ''}">${E(r.text)}</p>`}</div></div>
<div class="vov-bot"><p class="vov-n">${SV(SHIELD, 16)}<span>${n ? 'Capturas de ecrã bloqueadas.' : 'Só podes ver uma vez.'} Esta mensagem desaparece ao fechar.</span></p><button type="button" class="vov-b" onclick="PRO_voClose()">Fechar e apagar</button></div>`;
      document.body.appendChild(o);
      if (r.audio) voAudioInit(o, r.audio);
      document.addEventListener('visibilitychange', voHide); window.addEventListener('blur', voHide);
      voPaint();
    } catch (e) { VO.set(id, { alive: false, at: Date.now() }); voPaint(); toastS(e.message || 'Já foi aberta.'); }
  };
  document.addEventListener('click', (e) => {
    const v = e.target.closest && e.target.closest('.vo.alive:not(.mine)'); if (!v || Date.now() - lpAt < 700) return;
    e.stopPropagation(); PRO_voOpen(+v.dataset.vo);
  }, true);

  let voOn = false, voScope = '';
  function voSet(on) {
    voOn = !!on; voScope = String(C);
    const b = $q('#pro-vo'), i = $q('#cm');
    if (b) { b.classList.toggle('on', voOn); b.setAttribute('aria-pressed', String(voOn)); }
    if (i) i.placeholder = voOn ? 'Visualização única…' : 'Mensagem';
    voBanner();
  }
  function voBanner() {
    const bar = $q('.cv .cin'); let bn = document.getElementById('pro-vobn');
    if (voOn && bar && isDmNow()) {
      if (bn) return;
      bn = document.createElement('div'); bn.id = 'pro-vobn';
      bn.innerHTML = `<i>${SV(ONCE, 18)}</i><span><b>Visualização única</b><small>Texto ou áudio · só abre uma vez</small></span><button type="button" aria-label="Desligar visualização única">${SV('<path d="M6 6l12 12M18 6L6 18"/>', 16)}</button>`;
      bn.querySelector('button').onclick = () => voSet(false);
      bar.before(bn);
    } else if (bn) bn.remove();
  }
  function voButton() {
    voBanner();
    const pill = $q('.cv .cpill');
    if (!pill) return;
    if (!isDmNow()) { const o = $q('#pro-vo'); if (o) o.remove(); return; }
    if (voOn && voScope !== String(C)) voOn = false;
    if ($q('#pro-vo')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'pro-vo'; b.className = 'ibt' + (voOn ? ' on' : ''); b.setAttribute('aria-label', 'Enviar em visualização única'); b.setAttribute('aria-pressed', String(voOn));
    b.innerHTML = SV(ONCE, 22);
    b.onclick = () => { voSet(!voOn); const i = $q('#cm'); if (i) i.focus(); };
    pill.appendChild(b);
    const i = $q('#cm'); if (i && voOn) i.placeholder = 'Visualização única…';
  }
  const sendOrig = window.send;
  if (typeof sendOrig === 'function') {
    window.send = async function () {
      const i = $q('#cm');
      if (!voOn || !i || !isDmNow() || (typeof ED !== 'undefined' && ED)) return sendOrig.apply(this, arguments);
      const x = i.value.trim(); if (!x || !can() || i.dataset.sending) return;
      const bar = i.closest('.cin'); i.dataset.sending = '1';
      i.value = ''; if (bar) bar.classList.remove('tx'); safe(() => ConnectChat.draft(''));
      try {
        const r = await api('POST', '/vo', { text: x });
        VO.set(r.id, { alive: true, at: Date.now() });
        await sendRaw('🔒1x:' + r.id, {});
        voSet(false);
      } catch (e) { toastS(e.message); if (!i.value) { i.value = x; if (bar) bar.classList.add('tx'); } }
      finally { delete i.dataset.sending; }
    };
  }


  /* ---------- Links clicáveis + pré-visualização ---------- */
  const URLRE = /(https?:\/\/[^\s<>"']+)/i;
  const LK = new Map();     // url -> dados | null (sem pré-visualização) | 'load'
  const trimUrl = (u) => u.replace(/[).,;:!?]+$/, '');
  function lkCard(d) {
    const a = document.createElement('a');
    a.className = 'lkp'; a.href = d.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.innerHTML = (d.img ? `<img src="${E(d.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : '') +
      `<span class="lk-t"><em>${E(d.site || d.host || '')}</em>${d.title ? `<b>${E(d.title)}</b>` : ''}${d.desc ? `<small>${E(d.desc)}</small>` : ''}</span>`;
    return a;
  }
  function links() {
    const b = box(); if (!b) return;
    const list = [...b.querySelectorAll('.bw[data-id]')].slice(-40);
    list.forEach((w) => {
      const sp = w.querySelector('.bb > span'); if (!sp || sp.classList.contains('vo') || sp.querySelector('div,img,svg')) return;
      if (!sp.dataset.lk) {
        if (!URLRE.test(sp.textContent)) return;
        sp.dataset.lk = '1';
        sp.innerHTML = sp.innerHTML.replace(/(https?:\/\/[^\s<]+)/g, (m) => { const u = trimUrl(m), rest = m.slice(u.length); return `<a class="lk" href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>${rest}`; });
      }
      if (w.querySelector('.lkp')) return;
      const a0 = sp.querySelector('a.lk'); if (!a0) return;
      const url = a0.getAttribute('href').replace(/&amp;/g, '&');
      const d = LK.get(url);
      const put = (dd) => { if (!w.isConnected || w.querySelector('.lkp') || !(dd && (dd.title || dd.img))) return; const was = near(b); sp.after(lkCard({ ...dd, url })); if (was) b.scrollTop = 1e9; };
      if (d && d !== 'load') return put(d);
      if (d === 'load') return;
      if (d === null) return;
      LK.set(url, 'load');
      api('GET', '/linkpreview?url=' + encodeURIComponent(url)).then((r) => { LK.set(url, r && (r.title || r.img) ? r : null); document.querySelectorAll('#chatbox .bw').forEach((x) => { const s2 = x.querySelector('.bb > span a.lk'); if (s2 && s2.getAttribute('href').replace(/&amp;/g, '&') === url && r && (r.title || r.img)) { const sp2 = x.querySelector('.bb > span'), was = near(b); if (!x.querySelector('.lkp')) { sp2.after(lkCard({ ...r, url })); if (was) b.scrollTop = 1e9; } } }); }).catch(() => LK.set(url, null));
    });
  }


  /* ---------- Pedidos de amizade (lista de Chats) ---------- */
  function friendReq() {
    const c = [...document.querySelectorAll('#app > .card')].find((x) => x.firstElementChild && x.firstElementChild.tagName === 'B' && x.firstElementChild.textContent.trim() === 'Pedidos de amizade');
    if (!c || c.classList.contains('fq')) return;
    const req = safe(() => USERS.filter((u) => u.rel === 'recebido')) || []; if (!req.length) return;
    const ok = SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 18), no = SV('<path d="M6 6l12 12M18 6L6 18"/>', 18);
    c.className = 'card fq';
    c.innerHTML = `<div class="fq-h"><span class="fq-i">${SV('<circle cx="9" cy="8" r="3.4"/><path d="M2.8 19c.6-3.4 3.2-5.2 6.2-5.2s5.6 1.8 6.2 5.2M18 8v6M15 11h6"/>', 20)}</span><div><b>Pedidos de amizade</b><small>${req.length === 1 ? '1 pessoa quer ser tua amiga' : req.length + ' pessoas querem ser tuas amigas'}</small></div><span class="fq-n">${req.length}</span></div>` +
      req.map((u) => `<div class="fq-r"><div class="fq-p" onclick="go('perfil',${u.id})">${avatar({ ...u, id: 0 })}<span><b>${E(u.name)}</b><small>${u.classe ? u.classe + 'ª classe' : ''}${u.curso ? ' · ' + E(u.curso) : ''}${false ? ' · ' + u.classe + 'ª' : ''}</small></span></div><div class="fq-a"><button type="button" class="fq-no" aria-label="Recusar pedido de ${E(u.name)}" onclick="reject(${u.id})">${no}</button><button type="button" class="fq-ok" onclick="friend(${u.id})">${ok}<span>Aceitar</span></button></div></div>`).join('');
  }


  /* ======================================================================
     Aparência: tema (original · branco · preto · preto e branco) e fonte
     ====================================================================== */
  const PT = [
    ['orig', 'Original', 'Vinho e creme, como era', ['#fbf6f2', '#ffffff', '#a3203f']],
    ['white', 'Branco', 'Fundo branco, limpo', ['#ffffff', '#f4f4f5', '#a3203f']],
    ['black', 'Preto', 'Fundo preto puro', ['#000000', '#141414', '#e08aa0']],
    ['bw', 'Preto e branco', 'Só tons de cinzento', ['#f2f2f2', '#ffffff', '#1a1a1a']],
    ['ocean', 'Oceano', 'Azul fresco e claro', ['#eef5fc', '#ffffff', '#1f6fd1']],
    ['forest', 'Floresta', 'Verde suave e natural', ['#eff7f1', '#ffffff', '#1f8a52']],
    ['violet', 'Violeta', 'Roxo moderno', ['#f5f0fc', '#ffffff', '#7a3fd1']],
    ['sunset', 'Pôr do sol', 'Laranja quente', ['#fdf3ec', '#ffffff', '#e2602a']],
    ['rose', 'Rosa', 'Rosa elegante', ['#fdf0f4', '#ffffff', '#d6336c']],
    ['night', 'Meia-noite', 'Escuro em azul profundo', ['#0b1220', '#141d33', '#6ea8ff']],
  ];
  const PDARK = ['black', 'night'], PLIGHT = ['white', 'bw', 'ocean', 'forest', 'violet', 'sunset', 'rose'];
  const PMETA = { black: '#000000', bw: '#1a1a1a', ocean: '#1f6fd1', forest: '#1f8a52', violet: '#7a3fd1', sunset: '#e2602a', rose: '#d6336c', night: '#0b1220' };
  const PF = [
    ['orig', 'Original', ''],
    ['sys', 'Sistema', 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",sans-serif'],
    ['mod', 'Moderna', '"Poppins",system-ui,sans-serif', 'Poppins:wght@400;500;600;700'],
    ['rnd', 'Arredondada', '"Nunito",system-ui,sans-serif', 'Nunito:wght@400;600;700;800'],
    ['ser', 'Serifada', '"Lora",Georgia,"Times New Roman",serif', 'Lora:wght@400;500;600;700'],
    ['mono', 'Técnica', 'ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace'],
  ];
  const lsg = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const lss = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  function applyLook() {
    const r = document.documentElement, pt = lsg('pro-pt', 'orig'), pf = lsg('pro-pf', 'mod');
    if (pt === 'orig') r.removeAttribute('data-pt'); else r.setAttribute('data-pt', pt);
    const has = !!lsg('pro-pt', '');
    const lg = !has ? null : PDARK.includes(pt) ? 'dark' : PLIGHT.includes(pt) ? 'light' : 'auto';
    if (lg) lss('theme', lg);
    if (!lg) { /* mantém o tema anterior */ } else if (lg === 'auto') { r.removeAttribute('data-theme'); r.style.colorScheme = ''; } else { r.setAttribute('data-theme', lg); r.style.colorScheme = lg; }
    const f = PF.find((x) => x[0] === pf) || PF[0];
    if (f[0] === 'orig') { r.removeAttribute('data-pf'); r.style.removeProperty('--ff'); } else {
      r.setAttribute('data-pf', f[0]); r.style.setProperty('--ff', f[2]);
      if (f[3] && !document.getElementById('pf-' + f[0])) { const l = document.createElement('link'); l.id = 'pf-' + f[0]; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + f[3] + '&display=swap'; document.head.appendChild(l); }
    }
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = PMETA[pt] || '#7b1230';
  }
  window.PRO_look = function () {
    const pt = lsg('pro-pt', 'orig'), pf = lsg('pro-pf', 'mod');
    const sw = PT.map(([k, n, d, c]) => `<button type="button" class="lk-th${pt === k ? ' on' : ''}" onclick="PRO_setPt('${k}')" aria-pressed="${pt === k}"><span class="lk-pv" style="background:${c[0]}"><i style="background:${c[1]}"></i><i style="background:${c[1]};width:55%"></i><em style="background:${c[2]}"></em></span><b>${n}</b><small>${d}</small></button>`).join('');
    const fs = PF.map(([k, n, ff]) => `<button type="button" class="lk-fr${pf === k ? ' on' : ''}" onclick="PRO_setPf('${k}')" aria-pressed="${pf === k}"><span class="lk-aa" style="${ff ? 'font-family:' + ff : ''}">Aa</span><span class="lk-fn" style="${ff ? 'font-family:' + ff : ''}"><b>${n}</b><small>Olá, tudo bem? 0123456789</small></span>${pf === k ? SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 20) : ''}</button>`).join('');
    mbox.innerHTML = `<div class="shx"><div class="grip"></div><h3 class="om-t">Aparência</h3><div class="lk-k">Tema</div><div class="lk-g">${sw}</div><div class="lk-k">Fonte</div><div class="lk-fl">${fs}</div></div>`;
    modal.classList.add('on');
  };
  window.PRO_setPt = (k) => { lss('pro-pt', k); applyLook(); PRO_look(); };
  window.PRO_setPf = (k) => { lss('pro-pf', k); applyLook(); PRO_look(); };
  function lookRows() {
    document.querySelectorAll('#app button.sr[onclick="IS_pick(\'theme\')"]').forEach((b) => {
      b.setAttribute('onclick', 'PRO_look()');
      const sub = b.querySelector('small'); if (sub) sub.textContent = 'Tema e fonte';
      const v = b.querySelector('.val'); if (v) v.textContent = (PT.find((x) => x[0] === lsg('pro-pt', 'orig')) || PT[0])[1] + ' ›';
    });
    if (typeof V !== 'undefined' && V === 'perfil' && !document.getElementById('pro-look')) {
      const h = $q('#app .shd h2'); const sh = document.getElementById('pro-share');
      if (h && h.textContent.trim() === 'Configurações' && sh) {
        const g = document.createElement('div'); g.className = 'sg'; g.id = 'pro-look';
        g.innerHTML = `<button class="sr" onclick="PRO_look()"><span class="ic">${SV('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M12 3.5a8.5 8.5 0 010 17" fill="currentColor" stroke="none"/>', 20)}</span><span class="tx"><b>Aparência</b><small>Tema e fonte</small></span>${chev}</button>`;
        sh.after(g);
      }
    }
  }

  /* ======================================================================
     Notificações no APK (serviço nativo) · ligação do token + abrir a conversa
     ====================================================================== */
  let tokSent = null;
  function syncTok() {
    const n = NAT(); if (!n || !n.setToken) return;
    const t = safe(() => localStorage.getItem('tk')) || '';
    if (t === tokSent) return; tokSent = t; safe(() => n.setToken(t));
  }
  window.PRO_nativeOpen = function (tag, tries) {
    tries = tries || 0;
    if (typeof ME === 'undefined' || !ME) { if (tries < 40) setTimeout(() => PRO_nativeOpen(tag, tries + 1), 300); return; }
    let m;
    safe(() => {
      if ((m = /^dm(\d+)$/.exec(tag))) openChat(+m[1]);
      else if ((m = /^g(\d+)$/.exec(tag))) openGroup(+m[1]);
      else if (tag === 'chat') openChat('g');
      else if (/^fr/.test(tag)) go('pessoas');
      else if (/^staff/.test(tag)) go('eventos');
      else go('chat');
    });
  };
  window.PRO_ntf = function () {
    const n = NAT(); if (!n) return;
    const ok = safe(() => n.batteryOk());
    mbox.innerHTML = `<div class="shx"><div class="grip"></div><h3 class="om-t">Notificações</h3>
<p class="om-n" style="margin:0 4px 12px">As notificações chegam mesmo com a app fechada: mensagens privadas e de grupos, pedidos de amizade, comunicados e reações.</p>
<button type="button" class="om-r" onclick="IMTELCNative.notifSettings()"><span class="om-i">${SV('<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15zM10 20a2 2 0 004 0"/>', 22)}</span><span class="om-x"><b>Som, vibração e canais</b><small>Mensagens, Chat geral, Pedidos e avisos</small></span><span class="om-c" aria-hidden="true">›</span></button>
<button type="button" class="om-r" onclick="IMTELCNative.batteryOpt();modal.classList.remove('on')"><span class="om-i">${SV('<rect x="3" y="8" width="16" height="9" rx="2"/><path d="M21 11v3M7 12h6"/>', 22)}</span><span class="om-x"><b>Manter sempre ligadas</b><small>${ok ? 'Já está permitido. Nada a fazer.' : 'Recomendado: evita que o telemóvel atrase as notificações'}</small></span><span class="om-c" aria-hidden="true">›</span></button></div>`;
    modal.classList.add('on');
  };
  function ntfRows() {
    if (!NAT() || typeof V === 'undefined' || V !== 'perfil' || document.getElementById('pro-ntf')) return;
    const h = $q('#app .shd h2'); const anchor = document.getElementById('pro-look') || document.getElementById('pro-share');
    if (!h || h.textContent.trim() !== 'Configurações' || !anchor) return;
    const g = document.createElement('div'); g.className = 'sg'; g.id = 'pro-ntf';
    g.innerHTML = `<button class="sr" onclick="PRO_ntf()"><span class="ic">${SV('<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15zM10 20a2 2 0 004 0"/>', 20)}</span><span class="tx"><b>Notificações</b><small>Som, canais e bateria</small></span>${chev}</button>`;
    anchor.after(g);
  }
  syncTok(); setInterval(syncTok, 4000);
  applyLook();

  function pinMarks() {
    const b = box(); if (!b) return; const l = pmList(); if (!l.length) return;
    const set = new Set(l.map((x) => +x.id));
    b.querySelectorAll('.bw[data-id]').forEach((w) => { if (!set.has(+w.dataset.id)) return; const sm = w.querySelector('.bb > small'); if (sm && !sm.querySelector('.pmk')) sm.insertAdjacentHTML('afterbegin', `<span class="pmk" aria-label="Afixada">${SV(PIN, 11)}</span>`); });
  }


  /* ======================================================================
     Conversas: silenciar · arquivar · ocultar (guardado neste aparelho)
     ====================================================================== */
  const CL_BELL = '<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15zM10 20a2 2 0 004 0"/>';
  const CL_BELLX = '<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15zM10 20a2 2 0 004 0"/><path d="M3 3l18 18"/>';
  const CL_ARCH = '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 002 2h10a2 2 0 002-2V9M10 13h4"/>';
  const CL_EYEX = '<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.6"/><path d="M4 4l16 16"/>';
  const CL_PIN = '<path d="M9 3h6l-1 6 3 3v2H7v-2l3-3zM12 14v7"/>';
  let CLV = 'main', clSent = '';
  const clKey = () => 'pro-cl:' + ((typeof ME !== 'undefined' && ME) ? ME.id : 0);
  const clGet = () => { try { const d = JSON.parse(lsg(clKey(), '{}')); return { arch: d.arch || {}, hid: d.hid || {}, mute: d.mute || {} }; } catch (e) { return { arch: {}, hid: {}, mute: {} }; } };
  const clSet = (d) => lss(clKey(), JSON.stringify(d));
  const clTag = (k) => k === 'g' ? 'chat' : /^G\d+$/.test(k) ? 'g' + k.slice(1) : /^\d+$/.test(k) ? 'dm' + k : '';
  function clSync() {
    const n = NAT(); if (!n || !n.setMuted) return;
    const d = clGet(), o = {}, now = Date.now();
    Object.keys(d.mute).forEach((k) => { if (d.mute[k] > now && clTag(k)) o[clTag(k)] = d.mute[k]; });
    Object.keys(d.hid).forEach((k) => { if (clTag(k)) o[clTag(k)] = 4e12; });
    const j = JSON.stringify(o); if (j !== clSent) { clSent = j; safe(() => n.setMuted(j)); }
  }
  const clRefresh = () => { modal.classList.remove('on'); clSync(); safe(() => { if (V === 'chat' && C === null) render(); }); };
  window.PRO_clArch = (k) => { const d = clGet(); if (d.arch[k] != null) { delete d.arch[k]; toastS('Conversa desarquivada.'); } else { d.arch[k] = Date.now() + 1000; toastS('Conversa arquivada.'); } clSet(d); if (CLV === 'arch' && !Object.keys(d.arch).length) CLV = 'main'; clRefresh(); };
  window.PRO_clHide = (k) => { const d = clGet(); if (d.hid[k]) { delete d.hid[k]; toastS('Conversa visível outra vez.'); } else { d.hid[k] = 1; toastS('Conversa oculta. Está em "Ocultas".'); } clSet(d); if (CLV === 'hid' && !Object.keys(d.hid).length) CLV = 'main'; clRefresh(); };
  window.PRO_clMute = (k, ms) => { const d = clGet(); if (!ms) { delete d.mute[k]; toastS('Som reativado.'); } else { d.mute[k] = Date.now() + ms; toastS('Conversa silenciada.'); } clSet(d); clRefresh(); };
  window.PRO_clView = (v) => { CLV = v; safe(() => render()); };
  window.PRO_clMuteMenu = (k, name) => {
    const r = (ms, t, s) => `<button type="button" class="act" onclick="PRO_clMute('${k}',${ms})"><span class="cl-i">${SV(CL_BELLX, 22)}</span><span>${t}${s ? `<small class="cl-s">${s}</small>` : ''}</span></button>`;
    mbox.innerHTML = `<div class="shx"><div class="grip"></div><h3 class="om-t">Silenciar · ${E(name || 'Conversa')}</h3>${r(8 * 36e5, '8 horas')}${r(7 * 864e5, '1 semana')}${r(4e12, 'Sempre', 'Até reativares')}</div>`;
    modal.classList.add('on');
  };
  const cc = window.ConnectChat;
  if (cc && cc.pinMenu) {
    const pm0 = cc.pinMenu;
    cc.pinMenu = function (key, name) {
      key = String(key);
      if (!/^(g|G\d+|\d+)$/.test(key)) return pm0.apply(this, arguments);
      const d = clGet(), pin = cc.isPinned(key), mu = (d.mute[key] || 0) > Date.now(), ar = d.arch[key] != null, hi = !!d.hid[key];
      const r = (on, ic, t, s) => `<button type="button" class="act" onclick="${on}"><span class="cl-i">${SV(ic, 22)}</span><span>${t}${s ? `<small class="cl-s">${s}</small>` : ''}</span></button>`;
      mbox.innerHTML = `<div class="shx"><div class="grip"></div><h3 class="om-t">${E(name || 'Conversa')}</h3>
${r(`ConnectChat.pin('${key}')`, CL_PIN, pin ? 'Desafixar' : 'Afixar no topo')}
${mu ? r(`PRO_clMute('${key}',0)`, CL_BELL, 'Reativar som') : r(`PRO_clMuteMenu('${key}',${JSON.stringify(name || '').replace(/"/g, '&quot;')})`, CL_BELLX, 'Silenciar', 'Sem notificações nem som')}
${r(`PRO_clArch('${key}')`, CL_ARCH, ar ? 'Desarquivar' : 'Arquivar', ar ? '' : 'Volta sozinha quando chegar mensagem nova')}
${r(`PRO_clHide('${key}')`, CL_EYEX, hi ? 'Mostrar na lista' : 'Ocultar', hi ? '' : 'Sai da lista e das notificações')}</div>`;
      modal.classList.add('on');
    };
  }
  function clRows() {
    if (typeof V === 'undefined' || V !== 'chat' || C !== null) { return; }
    const list = $q('#app .cl'); if (!list) return;
    const d = clGet(), now = Date.now(); let na = 0, nh = 0;
    list.querySelectorAll('.ci[data-cc-key]').forEach((r) => {
      const k = r.dataset.ccKey, t = Date.parse(r.dataset.ccT) || 0;
      const a = d.arch[k] != null && t <= d.arch[k], h = !!d.hid[k], m = (d.mute[k] || 0) > now;
      if (h) nh++; else if (a) na++;
      r.classList.toggle('pro-mute', m);
      const b = r.querySelector('.r1 > b');
      if (b) { const has = b.querySelector('.pro-bm'); if (m && !has) b.insertAdjacentHTML('beforeend', `<i class="pro-bm" aria-label="Silenciada">${SV(CL_BELLX, 13)}</i>`); else if (!m && has) has.remove(); }
      const gone = CLV === 'main' ? (a || h) : CLV === 'arch' ? !(a && !h) : !h;
      r.classList.toggle('pro-gone', gone);
    });
    if (CLV !== 'main' && !(CLV === 'arch' ? na : nh)) CLV = 'main';
    let bar = document.getElementById('pro-clh');
    const html = CLV === 'main'
      ? ((na || nh) ? `${na ? `<button type="button" class="cl-chip" onclick="PRO_clView('arch')">${SV(CL_ARCH, 16)}<span>Arquivadas</span><em>${na}</em></button>` : ''}${nh ? `<button type="button" class="cl-chip" onclick="PRO_clView('hid')">${SV(CL_EYEX, 16)}<span>Ocultas</span><em>${nh}</em></button>` : ''}` : '')
      : `<button type="button" class="cl-back" onclick="PRO_clView('main')">${SV('<path d="M15 5l-7 7 7 7"/>', 18)}<span>${CLV === 'arch' ? 'Arquivadas' : 'Ocultas'}</span></button><small class="cl-hint">Pressiona numa conversa para a repor</small>`;
    if (!html) { if (bar) bar.remove(); return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'pro-clh'; list.before(bar); }
    if (bar.dataset.k !== CLV + na + '/' + nh) { bar.innerHTML = html; bar.dataset.k = CLV + na + '/' + nh; }
    const rows = [...list.querySelectorAll('.ci:not(.pro-gone)')];
    let em = document.getElementById('pro-cl-em'); if (!rows.length && CLV === 'main') { if (!em) list.insertAdjacentHTML('afterend', '<p class="em" id="pro-cl-em">Todas as conversas estão arquivadas ou ocultas.</p>'); } else if (em) em.remove();
  }
  setInterval(clSync, 5000);


  /* ======================================================================
     Pessoas: cartões mais limpos, secções (pedidos · amigos · todos)
     ====================================================================== */
  function ppCard(u) {
    const tag = u.owner ? 'Fundador' : u.role === 'admin' ? 'Admin' : u.role === 'mod' ? 'Moderador' : '';
    const ex = (u.estados || []).slice(0, 2).map((e) => `<span class="pp-g">${E(e)}</span>`).join('');
    const MSG = '<path d="M4 5h16v11H10l-4 4v-4H4z"/>', UP = '<circle cx="10" cy="8" r="3.5"/><path d="M3.5 19a6.5 6.5 0 0113 0M18 8v6M15 11h6"/>';
    const rb = u.rel === 'amigos' ? `<button type="button" class="pp-r" onclick="openChat(${u.id})" aria-label="Enviar mensagem">${SV(MSG, 20)}</button>`
      : u.rel === 'enviado' ? `<span class="pp-wt">${SV('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', 15)}Enviado</span>`
      : u.rel === 'recebido' ? `<button type="button" class="pp-b ok" onclick="friend(${u.id})">${SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 15)}Aceitar</button><button type="button" class="pp-r ghost" onclick="reject(${u.id})" aria-label="Recusar">${SV('<path d="M6 6l12 12M18 6L6 18"/>', 18)}</button>`
      : `<button type="button" class="pp-b" onclick="friend(${u.id})">${SV(UP, 16)}Adicionar</button>`;
    return `<div class="card pp"><div class="row pp-m" onclick="go('perfil',${u.id})">${avatar(u)}<div class="pp-t"><b>${E(u.name)}${tag ? `<em>${tag}</em>` : ''}</b><small>${E(u.curso)} · ${u.classe}ª · sala ${E(u.sala || '-')}</small>${u.estado ? `<span class="pp-s">${E(u.estado)}</span>` : ''}${ex ? `<span class="pp-gs">${ex}</span>` : ''}</div><span class="pp-a" onclick="event.stopPropagation()">${rb}</span></div></div>`;
  }
  window.plist = function () {
    const f = (typeof QS === 'string' ? QS : '').toLowerCase();
    const l = USERS.filter((u) => u.id !== ME.id && u.name.toLowerCase().includes(f) && (!QC || u.classe === QC)).sort((a, b) => a.name.localeCompare(b.name, 'pt'));
    if (!l.length) return '<div class="fd-em"><b>Ninguém encontrado</b><span>Experimenta outro nome ou classe.</span></div>';
    const sec = (t, a) => a.length ? `<div class="pp-h"><span>${t}</span><em>${a.length}</em></div>${a.map(ppCard).join('')}` : '';
    const rq = l.filter((u) => u.rel === 'recebido'), am = l.filter((u) => u.rel === 'amigos'), ot = l.filter((u) => u.rel !== 'recebido' && u.rel !== 'amigos');
    return sec('Pedidos de amizade', rq) + sec('Amigos', am) + sec(rq.length || am.length ? 'Outras pessoas' : 'Todos', ot);
  };
  window.peopleView = function () {
    return `<h2 style="margin:4px 0 8px">Pessoas</h2>
<label class="pp-q">${SV('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>', 18)}<input type="search" placeholder="Procurar por nome" value="${E(QS)}" oninput="QS=this.value;$('#pl').innerHTML=plist()"></label>
<div class="pp-fl" role="tablist">${[[0, 'Todas'], ...CL.map((c) => [c, c + 'ª'])].map(([c, x]) => `<button type="button" role="tab" aria-selected="${QC === c}" class="${QC === c ? 'on' : ''}" onclick="QC=${c};render()">${x}</button>`).join('')}</div>
<div class="sep"><b>${USERS.length - 1}</b> membros</div><div id="pl">${plist()}</div>`;
  };


  /* ======================================================================
     Eventos: sectores em carrossel (Eventos · Atividades · Comunicados)
     ====================================================================== */
  const MON = (d) => d.toLocaleString('pt-PT', { month: 'short' }).replace('.', '').toUpperCase();
  const CAL = '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>';
  const EVI = { Eventos: CAL, Atividades: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>', Comunicados: '<path d="M4 10v4h3l7 4V6L7 10zM18 9a4 4 0 010 6"/>' };
  function evKind(t) {
    const s = String(t || '');
    if (/^📢\s*Comunicado:\s*/.test(s)) return ['Comunicados', s.replace(/^📢\s*Comunicado:\s*/, '')];
    if (/^🎯\s*Atividade:\s*/.test(s)) return ['Atividades', s.replace(/^🎯\s*Atividade:\s*/, '')];
    return ['Eventos', s];
  }
  function evCount(e) {
    if (!e.starts_at) return null;
    const t = new Date(e.starts_at), now = new Date(), ms = t - now;
    if (ms < -36e5 * 3) return ['Terminado', 'past'];
    if (ms <= 0) return ['A decorrer', 'live'];
    const sd = new Date(now.getFullYear(), now.getMonth(), now.getDate()), td = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    const dd = Math.round((td - sd) / 864e5);
    if (dd === 0) return ['Hoje · ' + t.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }), 'soon'];
    if (dd === 1) return ['Amanhã', 'soon'];
    return ['Em ' + dd + ' dias', dd <= 7 ? 'soon' : 'fut'];
  }
  const evWhenL = (d) => d.toLocaleString('pt-PT', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  function evCard(e) {
    const [kind, title] = evKind(e.title), cd = evCount(e), d = e.starts_at ? new Date(e.starts_at) : null;
    const bg = e.has_img ? `<img class="ev3-i" src="/api/events/${e.id}/img?t=${T}" alt="" loading="lazy">` : `<div class="ev3-ph k-${kind.toLowerCase()}">${SV(EVI[kind], 54)}</div>`;
    return `<article class="ev3${cd && cd[1] === 'past' ? ' past' : ''}" id="ev${e.id}" data-k="${kind}" onclick="PRO_evOpen(${e.id})">${bg}<div class="ev3-s"></div>
<div class="ev3-top">${d ? `<div class="ev2-d"><b>${d.getDate()}</b><span>${MON(d)}</span></div>` : '<span></span>'}${cd ? `<em class="ev3-c ${cd[1]}">${E(cd[0])}</em>` : ''}</div>
<div class="ev3-bt"><h3>${E(title)}</h3>${d ? `<div class="ev3-w">${SV('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', 14)}${E(evWhenL(d))}</div>` : ''}${e.body ? `<p>${E(e.body)}</p>` : ''}
<div class="ev3-f"><span class="ev3-by">${E(e.author || 'IMTELC')}<small>${E(dayLab(e.created_at))}</small></span><button type="button" id="lk${e.id}" class="lk${e.liked ? ' on' : ''}" aria-pressed="${!!e.liked}" aria-label="Gostar" onclick="event.stopPropagation();evLike(${e.id})">${ico('heart', 18)}<b>${e.likes || 0}</b></button></div></div></article>`;
  }
  const evOrder = (a) => a.slice().sort((x, y) => {
    const now = Date.now(), fx = x.starts_at && new Date(x.starts_at) > now - 36e5 * 3, fy = y.starts_at && new Date(y.starts_at) > now - 36e5 * 3;
    if (fx && fy) return new Date(x.starts_at) - new Date(y.starts_at); if (fx !== fy) return fx ? -1 : 1;
    return new Date(y.created_at) - new Date(x.created_at);
  });
  window.eventsView = function () {
    const hd = `<div class="row" style="justify-content:space-between;align-items:center"><h2>Eventos</h2>${isMod() ? `<button type="button" class="ev2-n" onclick="evNew()">${SV('<path d="M12 5v14M5 12h14"/>', 16)}Novo</button>` : ''}</div>`;
    if (!EV.length) return hd + `<div class="fd-em">${SV(CAL, 34)}<b>Ainda sem eventos</b><span>Quando a escola publicar algo, aparece aqui.</span></div>`;
    const groups = { Eventos: [], Atividades: [], Comunicados: [] };
    EV.forEach((e) => groups[evKind(e.title)[0]].push(e));
    return hd + Object.keys(groups).filter((k) => groups[k].length).map((k) => {
      const l = evOrder(groups[k]);
      return `<section class="ev3-sec"><div class="ev3-h"><span class="ev3-hi k-${k.toLowerCase()}">${SV(EVI[k], 18)}</span><b>${k}</b><em>${l.length}</em></div><div class="ev3-car" data-n="${l.length}">${l.map(evCard).join('')}</div>${l.length > 1 ? `<div class="ev3-dots">${l.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>` : ''}</section>`;
    }).join('');
  };
  document.addEventListener('scroll', (e) => {
    const c = e.target; if (!c || !c.classList || !c.classList.contains('ev3-car')) return;
    const f = c.firstElementChild; if (!f) return;
    const i = Math.round(c.scrollLeft / (f.offsetWidth + 12)), dots = c.parentElement.querySelectorAll('.ev3-dots i');
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
  }, true);
  /* detalhe em ecrã inteiro */
  window.PRO_evOpen = function (id) {
    const e = EV.find((x) => x.id === id); if (!e) return;
    const [kind, title] = evKind(e.title), d = e.starts_at ? new Date(e.starts_at) : null, cd = evCount(e);
    const o = document.createElement('div'); o.id = 'pro-evd';
    o.innerHTML = `<button type="button" class="evd-x" aria-label="Fechar" onclick="PRO_evClose()">${SV('<path d="M6 6l12 12M18 6L6 18"/>', 22)}</button>
<div class="evd-sc">${e.has_img ? `<div class="evd-m"><img src="/api/events/${e.id}/img?t=${T}" alt=""></div>` : `<div class="evd-m ph k-${kind.toLowerCase()}">${SV(EVI[kind], 64)}</div>`}
<div class="evd-b"><span class="evd-k">${SV(EVI[kind], 14)}${kind.slice(0, -1)}</span><h2>${E(title)}</h2>
${d ? `<div class="evd-w">${SV(CAL, 17)}<span>${E(d.toLocaleString('pt-PT', { dateStyle: 'full', timeStyle: 'short' }))}</span>${cd ? `<em class="ev3-c ${cd[1]}">${E(cd[0])}</em>` : ''}</div>` : ''}
${e.body ? `<p>${E(e.body)}</p>` : ''}
<div class="evd-a">${avatar({ ...(USERS.find((u) => u.id === e.user_id) || { name: e.author || 'IMTELC' }), name: e.author || 'IMTELC', id: 0 })}<span><b>${E(e.author || 'IMTELC')}</b><small>${E(evRole(e.author_role))} · ${E(dayLab(e.created_at))}</small></span></div></div></div>
<div class="evd-f"><button type="button" class="evd-l${e.liked ? ' on' : ''}" onclick="evLike(${e.id});setTimeout(()=>PRO_evdLike(${e.id}),0)">${ico('heart', 20)}<b>${e.likes || 0}</b><span>Gosto</span></button>${isMod() ? `<button type="button" class="evd-d" onclick="PRO_evClose();evDel(${e.id})" aria-label="Apagar">${SV('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', 20)}</button>` : ''}</div>`;
    document.body.appendChild(o);
  };
  window.PRO_evdLike = (id) => { const e = EV.find((x) => x.id === id), b = document.querySelector('#pro-evd .evd-l'); if (!e || !b) return; b.classList.toggle('on', !!e.liked); b.querySelector('b').textContent = e.likes || 0; };
  window.PRO_evClose = () => { const o = document.getElementById('pro-evd'); if (o) { o.classList.add('out'); setTimeout(() => o.remove(), 200); } };


  /* ======================================================================
     Perfil de outra pessoa: capa, avatar grande, números e secções
     ====================================================================== */
  const pv0 = window.profView;
  const PFG = [['#a3203f', '#4a0d1c'], ['#d6772b', '#8e3a12'], ['#2f6fb0', '#173c66'], ['#1f8a6a', '#0d4a3a'], ['#7b3fb0', '#3d1a66'], ['#c2185b', '#6a0d3a']];
  const pfHash = (s) => { let h = 0; String(s || '').split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return h; };
  function pfRel(u) {
    const UP = '<circle cx="10" cy="8" r="3.5"/><path d="M3.5 19a6.5 6.5 0 0113 0M18 8v6M15 11h6"/>';
    if (u.rel === 'amigos') return `<span class="pf-rel ok">${SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 16)}Amigos</span>`;
    if (u.rel === 'enviado') return `<span class="pf-rel">${SV('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', 15)}Pedido enviado</span>`;
    if (u.rel === 'recebido') return `<button type="button" class="pf-rel go" onclick="friend(${u.id})">${SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 16)}Aceitar pedido</button>`;
    return `<button type="button" class="pf-rel go" onclick="friend(${u.id})">${SV(UP, 16)}Adicionar amigo</button>`;
  }
  const PFV = {}; window.PRO_pfv = PFV;
  window.PRO_cover = function (inp) {
    const f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
    const im = new Image(), url = URL.createObjectURL(f);
    im.onload = () => {
      const W = 1200, H = 460, c = document.createElement('canvas'); c.width = W; c.height = H;
      const r = Math.max(W / im.width, H / im.height), w = im.width * r, h = im.height * r;
      c.getContext('2d').drawImage(im, (W - w) / 2, (H - h) / 2, w, h); URL.revokeObjectURL(url);
      c.toBlob((bl) => {
        if (!bl) return toast('Imagem inválida');
        fetch('/api/me/cover', { method: 'POST', headers: { Authorization: 'Bearer ' + T, 'Content-Type': 'image/jpeg' }, body: bl })
          .then((x) => { if (!x.ok) throw new Error(); PFV[ME.id] = Date.now(); render(); toast('Capa atualizada'); })
          .catch(() => toast('Não foi possível guardar a capa'));
      }, 'image/jpeg', 0.82);
    };
    im.onerror = () => toast('Imagem inválida'); im.src = url;
  };
  window.PRO_coverDel = function () {
    fetch('/api/me/cover', { method: 'DELETE', headers: { Authorization: 'Bearer ' + T } }).then(() => { PFV[ME.id] = Date.now(); render(); toast('Capa removida'); }).catch(() => {});
  };
  const astK = () => 'pro-ast:' + (typeof ME !== 'undefined' && ME ? ME.id : 0);
  const astApply = () => document.documentElement.classList.toggle('no-ast', lsg(astK(), '1') === '0');
  window.PRO_ast = function (b) { const on = lsg(astK(), '1') === '1'; lss(astK(), on ? '0' : '1'); astApply(); const w = b && b.querySelector('.sw'); if (w) w.classList.toggle('on', !on); toast(on ? 'Assistente desativado' : 'Assistente ativado'); };
  astApply();
  window.PRO_myProf = () => go('perfil', ME.id);
  function selfRow() {
    if (typeof V === 'undefined' || V !== 'perfil' || P || document.getElementById('pro-self')) return;
    const h = $q('#app .shd h2'); if (!h || h.textContent.trim() !== 'Configurações') return;
    const first = $q('#app .sg'); if (!first) return;
    const g = document.createElement('div'); g.className = 'sg'; g.id = 'pro-self';
    g.innerHTML = `<button class="sr" onclick="PRO_myProf()"><span class="ic">${SV('<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20a7.5 7.5 0 0115 0"/>', 20)}</span><span class="tx"><b>Ver o meu perfil</b><small>Como as outras pessoas te veem</small></span>${chev}</button><button class="sr" onclick="PRO_ast(this)"><span class="ic">${SV('<path d="M12 3.5l1.9 5 5 1.9-5 1.9-1.9 5-1.9-5-5-1.9 5-1.9zM18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>', 20)}</span><span class="tx"><b>Assistente</b><small>Botão de ajuda flutuante</small></span><span class="sw${lsg(astK(), '1') === '1' ? ' on' : ''}"></span></button>`;
    first.after(g);
  }
  window.profView = function (id) {
    const own = !!id && id === ME.id;
    if (!id) return pv0.apply(this, arguments);
    const u = own ? { ...ME, ...(USERS.find((x) => x.id === id) || {}) } : USERS.find((x) => x.id === id); if (!u) return pv0.apply(this, arguments);
    const g = PFG[pfHash(u.name) % PFG.length], tag = u.owner ? 'Fundador' : u.role === 'admin' ? 'Admin' : u.role === 'mod' ? 'Moderador' : '';
    const tg = (u.estados || []).map((e) => `<span class="pf-t">${E(e)}</span>`).join('');
    return `<div class="pf">
<div class="pf-cv" style="background:linear-gradient(135deg,${g[0]},${g[1]})"><img class="pf-ci" alt="" src="/api/users/${u.id}/cover?t=${encodeURIComponent(T)}&v=${PFV[u.id] || 0}" onload="this.parentNode.classList.add('has')" onerror="this.remove()"><button type="button" class="pf-bk" onclick="${own ? "go('perfil')" : "go('pessoas')"}" aria-label="Voltar">${SV('<path d="M15 5l-7 7 7 7"/>', 22)}</button></div>
<div class="pf-hero"><div class="pf-av">${avatar(u)}</div>
<h2>${E(u.name)}${tag ? `<em>${tag}</em>` : ''}</h2>
<p class="pf-st${u.estado ? '' : ' no'}">${u.estado ? E(u.estado) : 'Sem estado'}</p>
<div class="pf-ac">${own ? `<button type="button" class="pf-msg" onclick="go('perfil');IS_set('perfil')">${SV('<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>', 19)}Editar perfil</button>` : ''}${own ? '' : can() ? `<button type="button" class="pf-msg" onclick="openChat(${u.id})">${SV('<path d="M4 5h16v11H10l-4 4v-4H4z"/>', 19)}Enviar mensagem</button>` : ''}${own ? '' : `<button type="button" class="pf-ic${u.liked ? ' on' : ''}" onclick="like(${u.id})" aria-label="Gostar">${SV('<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>', 21)}</button><button type="button" class="pf-ic" onclick="share('${E(u.name).replace(/'/g, '')}')" aria-label="Partilhar perfil">${SV('<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4M8.2 13.2l7.6 4"/>', 20)}</button>`}</div>
<div class="pf-r">${own ? '' : pfRel(u)}</div></div>
<div class="pf-stats"><div><b>${u.classe}ª</b><span>Classe</span></div><div><b>${E(u.sala || '-')}</b><span>Sala</span></div><div><b>${u.likes || 0}</b><span>Curtidas</span></div></div>
<div class="card pf-c"><h3>Sobre</h3><p>${u.bio ? E(u.bio) : '<span class="mu">Sem descrição.</span>'}</p>
<div class="pf-i"><span>${SV('<path d="M3 9l9-4 9 4-9 4zM7 11v5c0 1.2 2.2 2.5 5 2.5s5-1.3 5-2.5v-5"/>', 18)}</span><div><small>Curso</small><b>${E(u.curso)}</b></div></div>
<div class="pf-i"><span>${SV('<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0114 0"/>', 18)}</span><div><small>Género</small><b>${u.genero === 'F' ? 'Feminino' : 'Masculino'}</b></div></div></div>
${tg ? `<div class="card pf-c"><h3>Como se descreve</h3><div class="pf-ts">${tg}</div></div>` : ''}
${own || can() ? '' : '<p class="warn">Estás castigado: não podes enviar mensagens.</p>'}</div>`;
  };

  /* ---------- Confirmação própria (substitui o confirm() do navegador) ---------- */
  let cfLast = null, cfOk = null;
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest && ev.target.closest('[onclick]');
    cfLast = el ? { el, code: el.getAttribute('onclick') } : null;
  }, true);
  window.confirm = function (msg) {
    msg = String(msg || '');
    if (cfOk === msg) { cfOk = null; return true; }
    const src = cfLast; if (!src) return false;
    const old = document.getElementById('pro-cf'); if (old) old.remove();
    const bad = /apagar|remover|banir|sair|repor/i.test(msg);
    const d = document.createElement('div'); d.id = 'pro-cf';
    d.innerHTML = `<div class="cf-b" role="alertdialog" aria-modal="true"><span class="cf-i${bad ? ' bad' : ''}">${SV(bad ? '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9L17.5 7M10 11v5M14 11v5"/>' : '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.1"/>', 26)}</span><h3>${E(msg)}</h3><p>${bad ? 'Esta ação não pode ser desfeita.' : 'Queres continuar?'}</p><div class="cf-a"><button type="button" class="cf-n">Cancelar</button><button type="button" class="cf-y${bad ? ' bad' : ''}">Confirmar</button></div></div>`;
    const close = () => d.remove();
    d.addEventListener('click', (e) => { if (e.target === d) close(); });
    d.querySelector('.cf-n').onclick = close;
    d.querySelector('.cf-y').onclick = () => { close(); cfOk = msg; try { new Function(src.code).call(src.el); } catch (e) {} cfOk = null; };
    document.body.appendChild(d);
    return false;
  };


  /* ======================================================================
     Layout e comportamento: barra (baixo · cima · lados · flutuante),
     transições, deslizar para voltar, vibração, compacto
     ====================================================================== */
  const uk = (k) => 'pro-' + k + ':' + (typeof ME !== 'undefined' && ME ? ME.id : 0);
  const LD = { nl: '1', pg: '1', sw: '1', vib: '0', cpt: '0' };
  const lget = (k) => lsg(uk(k), LD[k]);
  const NAVP = [
    ['bottom', 'Em baixo', 'Padrão, ao alcance do polegar'],
    ['top', 'Em cima', 'Fixa no topo do ecrã'],
    ['left', 'Lado esquerdo', 'Coluna vertical'],
    ['right', 'Lado direito', 'Coluna vertical'],
    ['float', 'Flutuante', 'Botão que se move e abre o menu'],
  ];
  const navPos = () => { const v = lsg(uk('nav'), 'bottom'); return NAVP.some((x) => x[0] === v) ? v : 'bottom'; };
  let lastKey = '';
  function layoutApply() {
    const r = document.documentElement, p = navPos();
    if (p === 'bottom') r.removeAttribute('data-nav'); else r.setAttribute('data-nav', p);
    r.classList.toggle('no-nl', lget('nl') === '0');
    r.classList.toggle('cpt', lget('cpt') === '1');
    r.classList.toggle('no-pg', lget('pg') === '0');
    floatSync();
    if (typeof V !== 'undefined' && ME && lget('pg') === '1') {
      const key = V + '|' + (typeof P !== 'undefined' ? P : '') + '|' + (typeof C !== 'undefined' ? C : '');
      if (lastKey && key !== lastKey && app) { app.classList.remove('pg-in'); void app.offsetWidth; app.classList.add('pg-in'); setTimeout(() => app && app.classList.remove('pg-in'), 320); }
      lastKey = key;
    }
  }
  window.PRO_navOpts = function () {
    const p = navPos();
    const o = NAVP.map(([k, n, d]) => `<button type="button" class="nv-o${p === k ? ' on' : ''}" onclick="PRO_setNav('${k}')" aria-pressed="${p === k}"><span class="nv-pv nv-${k}"><i></i><em></em></span><b>${n}</b><small>${d}</small></button>`).join('');
    mbox.innerHTML = `<div class="shx"><div class="grip"></div><h3 class="om-t">Barra de navegação</h3><div class="nv-g">${o}</div></div>`;
    modal.classList.add('on');
  };
  window.PRO_setNav = (k) => { lss(uk('nav'), k); layoutApply(); PRO_navOpts(); const v = document.querySelector('#pro-lay .val'); if (v) v.textContent = (NAVP.find((x) => x[0] === k) || NAVP[0])[1] + ' ›'; };
  window.PRO_tog = function (k, b) { const on = lget(k) === '1'; lss(uk(k), on ? '0' : '1'); layoutApply(); const w = b && b.querySelector('.sw'); if (w) w.classList.toggle('on', !on); };
  function layRows() {
    if (typeof V === 'undefined' || V !== 'perfil' || (typeof P !== 'undefined' && P) || document.getElementById('pro-lay')) return;
    const h = $q('#app .shd h2'); if (!h || h.textContent.trim() !== 'Configurações') return;
    const anchor = document.getElementById('pro-self') || $q('#app .sg'); if (!anchor) return;
    const tg = (k, ic, t, d) => `<button class="sr" onclick="PRO_tog('${k}',this)"><span class="ic">${SV(ic, 20)}</span><span class="tx"><b>${t}</b><small>${d}</small></span><span class="sw${lget(k) === '1' ? ' on' : ''}"></span></button>`;
    const g = document.createElement('div'); g.className = 'sg'; g.id = 'pro-lay';
    g.innerHTML = `<button class="sr" onclick="PRO_navOpts()"><span class="ic">${SV('<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 15h17"/>', 20)}</span><span class="tx"><b>Barra de navegação</b><small>Em baixo, em cima, lados ou flutuante</small></span><span class="val">${(NAVP.find((x) => x[0] === navPos()) || NAVP[0])[1]} ›</span></button>`
      + `<button class="sr" onclick="PRO_chatStyle()"><span class="ic">${SV('<path d="M5 5h14v10H10l-5 4z"/>', 20)}</span><span class="tx"><b>Estilo das conversas</b><small>Balões e vistos</small></span><span class="val cs">${(BS.find((x) => x[0] === bsGet()) || BS[0])[1]} ›</span></button>`
      + tg('nl', '<path d="M5 7h14M5 12h14M5 17h9"/>', 'Nomes na barra', 'Mostrar o texto por baixo dos ícones')
      + tg('pg', '<path d="M4 12h12M11 6l6 6-6 6"/>', 'Transições entre páginas', 'Animação suave ao mudar de ecrã')
      + tg('sw', '<path d="M15 5l-7 7 7 7"/>', 'Deslizar para voltar', 'Desliza a partir da margem esquerda')
      + tg('vib', '<rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M4 8v8M20 8v8"/>', 'Vibração ao tocar', 'Resposta tátil nos botões')
      + tg('cpt', '<path d="M5 7h14M5 12h14M5 17h14"/>', 'Modo compacto', 'Listas e cartões mais juntos');
    anchor.after(g);
  }
  /* botão flutuante */
  let flOpen = false;
  const flPos = () => { try { return JSON.parse(lsg(uk('flp'), '')) || { s: 'r', y: 0.62 }; } catch (e) { return { s: 'r', y: 0.62 }; } };
  function flPlace(f) {
    const p = flPos(), h = window.innerHeight, w = window.innerWidth, y = Math.min(Math.max(p.y * h, 70), h - 90);
    f.style.top = y + 'px'; f.style.bottom = 'auto'; f.style.left = p.s === 'l' ? '10px' : 'auto'; f.style.right = p.s === 'r' ? '10px' : 'auto';
  }
  function flClose() { flOpen = false; const x = document.getElementById('pro-flp'); if (x) x.remove(); const f = document.getElementById('pro-fl'); if (f) f.classList.remove('on'); }
  function flMenu(f) {
    flClose(); flOpen = true; f.classList.add('on');
    const bs = [...document.querySelectorAll('#nav > button')]; if (!bs.length) return;
    const m = document.createElement('div'); m.id = 'pro-flp';
    m.innerHTML = bs.map((b, i) => `<button type="button" data-i="${i}" class="${b.classList.contains('on') ? 'on' : ''}">${b.innerHTML}</button>`).join('');
    const r = f.getBoundingClientRect(), left = r.left + r.width / 2 < window.innerWidth / 2;
    m.style.cssText = `${left ? 'left:10px' : 'right:10px'};${r.top > window.innerHeight / 2 ? 'bottom:' + (window.innerHeight - r.top + 10) + 'px' : 'top:' + (r.bottom + 10) + 'px'}`;
    m.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const t = bs[+b.dataset.i]; flClose(); if (t) t.click(); });
    document.body.appendChild(m);
  }
  function floatSync() {
    const on = navPos() === 'float' && ME && document.querySelector('#nav > button');
    let f = document.getElementById('pro-fl');
    if (!on) { if (f) { f.remove(); flClose(); } return; }
    if (!f) {
      f = document.createElement('button'); f.id = 'pro-fl'; f.type = 'button'; f.setAttribute('aria-label', 'Menu de navegação');
      f.innerHTML = SV('<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>', 24) + '<b></b>';
      document.body.appendChild(f); flPlace(f);
      let sx = 0, sy = 0, ox = 0, oy = 0, mv = false, id = null;
      f.addEventListener('pointerdown', (e) => { id = e.pointerId; f.setPointerCapture(id); const r = f.getBoundingClientRect(); sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top; mv = false; });
      f.addEventListener('pointermove', (e) => {
        if (id === null) return; const dx = e.clientX - sx, dy = e.clientY - sy;
        if (!mv && Math.hypot(dx, dy) > 7) { mv = true; flClose(); f.classList.add('drag'); }
        if (mv) { f.style.left = (ox + dx) + 'px'; f.style.top = (oy + dy) + 'px'; f.style.right = 'auto'; f.style.bottom = 'auto'; }
      });
      const up = () => {
        if (id === null) return; id = null; f.classList.remove('drag');
        if (!mv) { flOpen ? flClose() : flMenu(f); return; }
        const r = f.getBoundingClientRect(); const s = r.left + r.width / 2 < window.innerWidth / 2 ? 'l' : 'r';
        lss(uk('flp'), JSON.stringify({ s, y: Math.min(Math.max(r.top / window.innerHeight, 0.08), 0.85) })); flPlace(f);
      };
      f.addEventListener('pointerup', up); f.addEventListener('pointercancel', up);
      document.addEventListener('pointerdown', (e) => { if (flOpen && !e.target.closest('#pro-flp,#pro-fl')) flClose(); }, true);
    }
    let n = 0; document.querySelectorAll('#nav .bd').forEach((b) => { n += parseInt(b.textContent, 10) || 0; });
    const bd = f.querySelector('b'); if (bd) bd.textContent = n ? (n > 99 ? '99+' : n) : '';
  }
  /* deslizar para voltar + vibração */
  (function () {
    let x0 = null, y0 = 0, t0 = 0;
    document.addEventListener('touchstart', (e) => { const t = e.touches[0]; if (e.touches.length === 1 && t.clientX < 26 && ME && lget('sw') === '1') { x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); } else x0 = null; }, { passive: true });
    document.addEventListener('touchend', (e) => {
      if (x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = Math.abs(t.clientY - y0); x0 = null;
      if (dx < 80 || dy > 60 || Date.now() - t0 > 600) return;
      const md = document.getElementById('modal'); if (md && md.classList.contains('on')) { md.classList.remove('on'); return; }
      const bk = document.querySelector('#sv .bk, #app .ch .bk, #app .gv-back, #app .pf-bk, #app .head .bk'); if (bk) { bk.click(); return; }
      if (typeof V !== 'undefined' && V === 'perfil' && typeof SS !== 'undefined') return;
    }, { passive: true });
    document.addEventListener('click', (e) => { if (lget('vib') === '1' && navigator.vibrate && e.target.closest && e.target.closest('button,.ci,.sr,a.b')) { try { navigator.vibrate(8); } catch (x) {} } }, true);
  })();
  window.PRO_eye = function (b) { const i = b.parentNode.querySelector('input'); if (!i) return; const show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.classList.toggle('on', show); };


  /* ---------- Estilo das conversas: balões e vistos ---------- */
  const BS = [['soft', 'Suave', 'Padrão'], ['round', 'Redondo', 'Bem arredondado'], ['sharp', 'Reto', 'Cantos curtos'], ['flat', 'Plano', 'Cor sólida, sem sombra'], ['line', 'Contorno', 'As tuas em contorno']];
  const TS = [['check', 'Clássico', 'Vistos ✓ ✓✓'], ['bold', 'Grosso', 'Vistos maiores'], ['dots', 'Pontos', 'Um ou dois pontos'], ['off', 'Sem vistos', 'Esconde os vistos']];
  const bsGet = () => { const v = lsg(uk('bs'), 'soft'); return BS.some((x) => x[0] === v) ? v : 'soft'; };
  const tsGet = () => { const v = lsg(uk('ts'), 'check'); return TS.some((x) => x[0] === v) ? v : 'check'; };
  function chatStyleApply() {
    const r = document.documentElement, b = bsGet(), t = tsGet();
    if (b === 'soft') r.removeAttribute('data-bs'); else r.setAttribute('data-bs', b);
    if (t === 'check') r.removeAttribute('data-ts'); else r.setAttribute('data-ts', t);
  }
  window.PRO_chatStyle = function () {
    const b = bsGet(), t = tsGet();
    const bb = BS.map(([k, n, d]) => `<button type="button" class="cs-o${b === k ? ' on' : ''}" onclick="PRO_setBs('${k}')" aria-pressed="${b === k}"><span class="cs-pv cs-${k}"><i>Olá!</i><u>Tudo bem?</u></span><b>${n}</b><small>${d}</small></button>`).join('');
    const tt = TS.map(([k, n, d]) => `<button type="button" class="cs-o cs-t${t === k ? ' on' : ''}" onclick="PRO_setTs('${k}')" aria-pressed="${t === k}"><span class="cs-tp cst-${k}">${k === 'off' ? '' : '<em class="tk" data-s="0"></em><em class="tk" data-s="1"></em><em class="tk r" data-s="2"></em>'}</span><b>${n}</b><small>${d}</small></button>`).join('');
    mbox.innerHTML = `<div class="shx"><div class="grip"></div><h3 class="om-t">Estilo das conversas</h3><div class="lk-k">Balões</div><div class="cs-g">${bb}</div><div class="lk-k">Vistos</div><div class="cs-g">${tt}</div></div>`;
    modal.classList.add('on');
  };
  const TKS = ['<svg viewBox="0 0 18 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.8l3.2 3.2L11.5 1.8"/></svg>', '<svg viewBox="0 0 18 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 5.8l3.2 3.2L10 1.8M6.5 5.8l3.2 3.2L16 1.8"/></svg>'];
  function csTicks() { document.querySelectorAll('.cs-tp .tk').forEach((e) => { if (!e.firstChild) e.innerHTML = TKS[+e.dataset.s ? 1 : 0]; }); }
  window.PRO_setBs = (k) => { lss(uk('bs'), k); chatStyleApply(); PRO_chatStyle(); csTicks(); const v = document.querySelector('#pro-lay .val.cs'); if (v) v.textContent = (BS.find((x) => x[0] === k) || BS[0])[1] + ' ›'; };
  window.PRO_setTs = (k) => { lss(uk('ts'), k); chatStyleApply(); PRO_chatStyle(); csTicks(); };
  const _cs0 = window.PRO_chatStyle; window.PRO_chatStyle = function () { _cs0(); csTicks(); };

  /* ---------- Partilhar: QR em cartão, descarregar e redes ---------- */
  window.PRO_cp = function (t, m) { try { navigator.clipboard.writeText(t).then(() => toast(m || 'Link copiado'), () => toast(t)); } catch (e) { toast(t); } };
  window.PRO_qrDl = function () {
    const cv = document.querySelector('#shr-q canvas'); if (!cv) return toast('A preparar o QR…');
    cv.toBlob(async (blob) => {
      const f = new File([blob], 'imtelc-connect-qr.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: 'IMTELC Connect' }); return; } catch (e) { return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'imtelc-connect-qr.png'; document.body.appendChild(a); a.click(); a.remove();
    }, 'image/png');
  };
  try {
    const _sh2 = share;
    share = function (who) {
      _sh2.apply(this, arguments);
      const qr = document.getElementById('qr'); if (!qr) return;
      const url = location.origin + '/', tx = encodeURIComponent((who ? 'Vê o perfil de ' + who + ' no ' : 'Junta-te ao ') + 'IMTELC Connect: '), u = encodeURIComponent(url);
      const li = (c, ic, n, href, act) => `<${href ? 'a target="_blank" rel="noopener" href="' + href + '"' : 'button type="button" onclick="' + act + '"'} class="shr-i"><span style="background:${c}">${ic}</span><em>${n}</em></${href ? 'a' : 'button'}>`;
      const T = (t) => `<b class="shr-t">${t}</b>`;
      const items = [
        li('#22c55e', SV('<path d="M4 20l1.2-4A8 8 0 118 18.8z"/><path d="M9 9c0 3 3 6 6 6l1-1.6-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2z"/>', 24), 'WhatsApp', 'https://wa.me/?text=' + tx + u),
        li('#1877f2', T('f'), 'Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + u),
        li('linear-gradient(45deg,#f9a03f,#e1306c,#8a3ab9)', SV('<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><path d="M16.8 7.2h.01"/>', 24), 'Instagram', '', "PRO_cp('" + url + "','Link copiado. Cola-o no Instagram.')"),
        li('#111', T('X'), 'X', 'https://twitter.com/intent/tweet?text=' + tx + '&url=' + u),
        li('#2aabee', SV('<path d="M21 4L3 11l6 2 2 6 3-4 5 4z"/>', 24), 'Telegram', 'https://t.me/share/url?url=' + u + '&text=' + tx),
        li('#0a66c2', T('in'), 'LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + u),
        li('#0b0b0b', SV('<path d="M14 4v10.5a3.5 3.5 0 11-3.5-3.5M14 4c.3 2.2 1.8 3.6 4 3.8"/>', 24), 'TikTok', '', "PRO_cp('" + url + "','Link copiado. Cola-o no TikTok.')"),
        li('#64748b', SV('<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4 7.5l8 6 8-6"/>', 24), 'Email', 'mailto:?subject=IMTELC%20Connect&body=' + tx + u),
        li('#10b981', SV('<path d="M5 5h14v10H10l-5 4z"/>', 24), 'SMS', 'sms:?&body=' + tx + u),
      ].join('');
      mbox.innerHTML = `<div class="shx shr"><div class="grip"></div><h3>Partilhar o IMTELC Connect</h3><p class="shr-s">Digitaliza o QR Code ou partilha o link com os teus colegas.</p><div class="shr-q" id="shr-q"></div><small class="shr-h">Aponta a câmara para abrir o site</small><button type="button" class="shr-dl" onclick="PRO_qrDl()">${SV('<path d="M12 4v11M7.5 10.5L12 15l4.500-4.500M5 19.500h14"/>', 20)}Descarregar QR Code</button><div class="shr-g">${items}</div><div class="shr-l"><span>${E(url)}</span><button type="button" onclick="PRO_cp('${url}')" aria-label="Copiar link">${SV('<rect x="9" y="9" width="10.5" height="10.5" rx="2.5"/><path d="M15 9V6.500A2 2 0 0013 4.500H6.500A2 2 0 004.500 6.500V13A2 2 0 006.500 15H9"/>', 20)}</button></div></div>`;
      document.getElementById('shr-q').appendChild(qr);
      const sv = document.getElementById('qr-save'); if (sv) sv.remove();
      if (navigator.share) { const l = mbox.querySelector('.shr-l'); const b = document.createElement('button'); b.type = 'button'; b.className = 'shr-more'; b.textContent = 'Mais opções…'; b.onclick = () => navigator.share({ title: 'IMTELC Connect', url }).catch(() => {}); l.after(b); }
    };
  } catch (e) {}

  /* ======================================================================
     Saudação por hora + guia para contas novas
     ====================================================================== */
  var wbDone = false, tourOn = false;
  const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 19 ? 'Boa tarde' : 'Boa noite'; };
  const firstName = () => String((ME && (ME.name || ME.username)) || '').trim().split(/\s+/)[0] || '';
  function hiSync() {
    if (!ME) return;
    const n = firstName(); if (n && lsg('pro-lastname', '') !== n) lss('pro-lastname', n);
    if (wbDone || tourOn || document.getElementById('pro-welcome')) return;
    wbDone = true;
    const st = lsg('pro-tour:' + ME.id, '');
    if (st === '1') { welcome(); return; }
    if (st === '2') { startTour(0); return; }
    const h = new Date().getHours(), ic = h >= 6 && h < 18 ? '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>' : '<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>';
    const d = document.createElement('div'); d.id = 'pro-hi'; d.setAttribute('role', 'status');
    d.innerHTML = `<span class="hi-i">${SV(ic, 22)}</span><div><b>${greet()}${n ? ', ' + E(n) : ''}</b><small>Que bom ver-te de volta.</small></div>`;
    document.body.appendChild(d); setTimeout(() => d.classList.add('out'), 3400); setTimeout(() => d.remove(), 3900);
  }
  const TOUR = [
    { v: 'chat', n: 'chat', ic: '<path d="M5 5h14v10H10l-5 4z"/>', t: 'As tuas conversas', p: 'Aqui ficam o chat geral da escola, os grupos e as mensagens directas. Toca numa conversa para entrar e começa a falar.', tip: 'Mantém uma conversa premida para a fixar, arquivar ou silenciar.' },
    { v: 'chat', n: '', ic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v2.5"/>', t: 'Escrever, falar e reagir', p: 'Além de texto, podes gravar áudios, enviar fotos e stickers. Toca numa mensagem para responder, reagir ou reencaminhar.', tip: 'Na visualização única, a foto ou o áudio só se abre uma vez.' },
    { v: 'feed', n: 'feed', ic: '<path d="M5 6h14M5 11h14M5 16h9"/>', t: 'O Feed e os estados', p: 'No Feed qualquer colega publica texto, gosta e comenta. Os estados são fotos ou textos que desaparecem passadas 24 horas.', tip: 'Toca no teu círculo no topo para publicar um estado.' },
    { v: 'eventos', n: 'eventos', ic: '<rect x="4" y="5.5" width="16" height="14" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>', t: 'Eventos da escola', p: 'Comunicados, provas, passeios e festas ficam organizados por sectores. Desliza para os ver todos e marca os que te interessam.', tip: 'Os eventos novos aparecem com um aviso na barra.' },
    { v: 'pessoas', n: 'pessoas', ic: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0111 0M16 6a3 3 0 010 5.6M17.5 14a5 5 0 013 5"/>', t: 'Encontra os teus colegas', p: 'Em Pessoas podes procurar alunos por nome ou classe, ver os perfis e adicionar amigos para falarem em privado.', tip: 'Gosta de um perfil para mostrares que o apreciaste.' },
    { v: 'perfil', n: 'perfil', ic: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20a7.5 7.5 0 0115 0"/>', t: 'O teu perfil e as opções', p: 'Em Configurações escolhes a tua foto e capa, o tema, a fonte, o estilo das conversas e até a posição da barra de navegação.', tip: 'Usa "Ver o meu perfil" para veres como os outros te veem.' },
    { v: 'chat', n: '', ic: '<path d="M12 3.5l7 3v5.5c0 4.200-2.900 7.400-7 8.500-4.100-1.100-7-4.300-7-8.500V6.500z"/><path d="M9 12l2.200 2.200L15.500 10"/>', t: 'Respeito acima de tudo', p: 'O IMTELC Connect é a casa de todos. Trata os colegas com educação, não partilhes dados pessoais e denuncia o que te incomodar.', tip: 'Estás pronto! Bons estudos e boas conversas.' },
  ];
  function tourHl(n) {
    document.querySelectorAll('#nav .tour-hl').forEach((x) => x.classList.remove('tour-hl'));
    if (!n) return; const b = document.querySelector(`#nav > button[onclick*="'${n}'"]`); if (b) b.classList.add('tour-hl');
  }
  function tourEnd(done) {
    tourOn = false; tourHl(''); const t = document.getElementById('pro-tour'); if (t) t.remove();
    if (ME) lss('pro-tour:' + ME.id, 'done'); if (done) { safe(() => go('chat')); safe(() => toast('Tudo pronto! Bons estudos')); }
  }
  window.PRO_tourSkip = () => tourEnd(false);
  window.startTour = function (i) {
    if (!ME) return; tourOn = true; const st = TOUR[i]; if (!st) return tourEnd(true);
    if (typeof V !== 'undefined' && V !== st.v) safe(() => go(st.v));
    let t = document.getElementById('pro-tour'); if (!t) { t = document.createElement('div'); t.id = 'pro-tour'; t.setAttribute('role', 'dialog'); t.setAttribute('aria-label', 'Guia de boas-vindas'); document.body.appendChild(t); }
    const last = i === TOUR.length - 1;
    t.innerHTML = `<div class="tr-c" key="${i}">
 <div class="tr-h"><span class="tr-av">${SV('<path d="M12 3.5l1.9 5 5 1.9-5 1.9-1.9 5-1.9-5-5-1.9 5-1.9z"/>', 22)}</span><div><b>Guia IMTELC</b><small>Passo ${i + 1} de ${TOUR.length}</small></div><button type="button" class="tr-x" onclick="PRO_tourSkip()">Saltar</button></div>
 <div class="tr-b"><span class="tr-ic">${SV(st.ic, 34)}</span><div><h3>${st.t}</h3><p>${st.p}</p></div></div>
 <div class="tr-tip">${SV('<path d="M12 4a5.500 5.500 0 00-3 10.100V16h6v-1.900A5.500 5.500 0 0012 4zM9.500 19h5"/>', 18)}<span>${st.tip}</span></div>
 <div class="tr-f"><div class="tr-d">${TOUR.map((_, k) => `<i class="${k === i ? 'on' : k < i ? 'ok' : ''}"></i>`).join('')}</div>${i ? '<button type="button" class="tr-bk" onclick="startTour(' + (i - 1) + ')">Voltar</button>' : ''}<button type="button" class="tr-nx" onclick="startTour(${i + 1})">${last ? 'Concluir' : 'Seguinte'}${last ? '' : SV('<path d="M5 12h14M13 6l6 6-6 6"/>', 18)}</button></div></div>`;
    tourHl(navPos() === 'float' ? '' : st.n);
  };
  /* ---------- Observadores ---------- */
  let raf = 0;
  const app = document.getElementById('app');
  if (app) {
    new MutationObserver(() => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; scan(); astApply(); hiSync(); layoutApply(); chatStyleApply(); layRows(); selfRow(); drawTyp(); settingsExtra(); voButton(); voPaint(); links(); friendReq(); lookRows(); ntfRows(); syncTok(); clRows(); pinMarks(); paintList(); });
    }).observe(app, { childList: true, subtree: true });
  }
  document.addEventListener('scroll', (e) => { if (e.target && e.target.id === 'chatbox') paintDown(); }, true);
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#sendb') && navigator.vibrate) safe(() => navigator.vibrate(8)); }, true);
  let tk = 0;
  setInterval(() => { hook(); if (++tk % 4 === 0) drawTyp(); }, 250);
  hook();
  // o ecrã de entrada pode já ter sido desenhado com a versão antiga
  safe(() => { if (!ME && document.getElementById('us') && !document.querySelector('.au')) render(); });
})();
