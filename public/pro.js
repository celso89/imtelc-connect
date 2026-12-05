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
 <div class="au-top"><img class="au-logo" src="/img/logo-grande.png" alt="Logótipo IMTELC"><h1>IMTELC<span>Connect</span></h1><p>Ensino médio · 10ª a 13ª classe</p></div>
 <div class="au-card">
  <div class="au-tabs" role="tablist"><button type="button" role="tab" class="${reg ? '' : 'on'}" onclick="A='login';ERR='';render()">Entrar</button><button type="button" role="tab" class="${reg ? 'on' : ''}" onclick="A='reg';ERR='';render()">Criar conta</button></div>
  ${ERR ? `<p class="warn" role="alert">${E(ERR)}</p>` : ''}
  <form onsubmit="event.preventDefault();doAuth();return false" autocomplete="on">
  ${reg ? '<label for="n">Nome completo</label><input id="n" maxlength="60" autocomplete="name">' : ''}
  <label for="us">Utilizador</label><input id="us" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="20" autocomplete="username">
  <label for="pw">Palavra-passe</label><input id="pw" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}">
  ${reg ? `<div class="au-row"><div><label for="g">Género</label><select id="g"><option value="M">Masculino</option><option value="F">Feminino</option></select></div><div><label for="c">Classe</label><select id="c">${opts(CL, 10, clab)}</select></div><div><label for="s">Sala</label><input id="s" maxlength="10"></div></div>
  <label for="cu">Curso</label><select id="cu">${opts(CUR)}</select><label>Como te descreves?</label><div class="au-chk">${chk()}</div>` : ''}
  <button class="b au-go" type="submit">${reg ? 'Criar conta' : 'Entrar'}</button>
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
 <h1>Bem-vindo${nome ? ', ' + E(nome) : ''}</h1>
 <p class="wl-p">A tua conta no IMTELC Connect está pronta. Faltam só três passos para começares.</p>
 <div class="wl-steps">
  <div class="wl-step"><span class="wl-n">01</span><div><b>Completa o perfil</b><span>Foto, bio e fundo de conversa.</span></div></div>
  <div class="wl-step"><span class="wl-n">02</span><div><b>Entra na conversa</b><span>Chat geral, grupos e mensagens directas.</span></div></div>
  <div class="wl-step"><span class="wl-n">03</span><div><b>Partilha estados</b><span>Fotos e textos que desaparecem em 24 h.</span></div></div>
 </div>
 <button class="b wl-go" id="wl-perfil" type="button">Completar o meu perfil</button>
 <button class="wl-alt" id="wl-chat" type="button">Ir directo para as conversas</button>
 <div class="wl-meta">IMTELC CONNECT · ENSINO MÉDIO</div>
</div>`;
    document.body.appendChild(d);
    const close = (v) => { d.remove(); if (v) safe(() => go(v)); };
    $q('#wl-perfil', d).onclick = () => close('perfil');
    $q('#wl-chat', d).onclick = () => close('chat');
  }
  const od = window.doAuth;
  if (typeof od === 'function') {
    window.doAuth = async function () {
      const reg = A === 'reg';
      const r = await od.apply(this, arguments);
      if (reg && ME && !ERR) welcome();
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

  /* ---------- Observadores ---------- */
  let raf = 0;
  const app = document.getElementById('app');
  if (app) {
    new MutationObserver(() => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; scan(); drawTyp(); settingsExtra(); });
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
