// IMTELC Connect: menções (@nome, @todos só admin), info do chat colectivo, responder no privado e vistos na lista de conversas
(function () {
  const $$ = id => document.getElementById(id);
  const userOf = id => id === ME.id ? ME : (USERS.find(u => u.id === id) || { name: 'Utilizador' });
  const kindNow = () => C === 'g' ? 'msg' : (typeof isGr === 'function' && isGr()) ? 'grp' : 'dm';
  const esc2 = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const css = document.createElement('style');
  css.textContent = `.mn{font-weight:700;color:var(--v2)}.me .mn{color:#fff;text-decoration:underline}.mn.t{color:#d6264d}.me .mn.t{color:#ffd6de}
.bb.mentioned{box-shadow:0 0 0 2px color-mix(in srgb,var(--o) 75%,transparent)}
#mn-pop{position:absolute;left:8px;right:8px;bottom:100%;max-height:34vh;overflow:auto;background:var(--card);border:1px solid var(--l);border-radius:14px;box-shadow:var(--sh);z-index:6;padding:4px}
.ci .tk{color:var(--m);margin:0 4px 0 0;vertical-align:-1px}.ci .tk.r{color:#53bdeb}.ci .tk svg{width:17px;height:11px}
.od{width:11px;height:11px;border-radius:50%;background:#2fbf71;border:2px solid var(--card);flex:none}.ciw{position:relative}`;
  document.head.appendChild(css);

  // ---------- sugestões ao escrever @ ----------
  let MEM = {}, POP = null, skip = false;
  async function candidates() {
    if (C === 'g') return USERS.filter(u => u.id !== ME.id);
    if (typeof isGr === 'function' && isGr()) { const id = C.slice(1); if (!MEM[id]) { try { MEM[id] = (await api('GET', '/groups/' + id)).members; } catch (e) { MEM[id] = []; } } return MEM[id].filter(u => u.id !== ME.id); }
    return [];
  }
  const hidePop = () => { const p = $$('mn-pop'); if (p) p.remove(); POP = null; };
  document.addEventListener('input', async e => {
    const i = e.target; if (!i || i.id !== 'cm') return; if (skip) { skip = false; return; }
    const pos = i.selectionStart == null ? i.value.length : i.selectionStart, before = i.value.slice(0, pos);
    const m = /(^|\s)@([^\s@]{0,24}(?: [^\s@]{0,24})?)$/.exec(before); if (!m) return hidePop();
    const q = m[2].toLowerCase(), list = await candidates();
    const items = list.filter(u => u.name.toLowerCase().includes(q)).slice(0, 30).map(u => ({ name: u.name, u }));
    if (ME.role === 'admin' && 'todos'.startsWith(q)) items.unshift({ name: 'todos', all: true });
    if (!items.length) return hidePop();
    const wrap = document.querySelector('.cinw'); if (!wrap) return;
    let p = $$('mn-pop'); if (!p) { p = document.createElement('div'); p.id = 'mn-pop'; wrap.appendChild(p); }
    POP = { start: m.index + m[1].length, pos, items };
    p.innerHTML = items.map((x, k) => `<div class="fr" data-k="${k}">${x.all ? '<div class="av" style="background:var(--v)">📣</div>' : avatar({ ...x.u, id: 0 })}<div class="cx"><b>${x.all ? '@todos' : esc(x.name)}</b>${x.all ? '<div class="pv">Avisar todos (só administradores)</div>' : ''}</div></div>`).join('');
  });
  document.addEventListener('pointerdown', e => {
    const r = e.target.closest && e.target.closest('#mn-pop .fr'); if (!r || !POP) return;
    e.preventDefault(); const x = POP.items[+r.dataset.k], i = $$('cm'); if (!x || !i) return;
    const ins = '@' + x.name + ' ', v = i.value.slice(0, POP.start) + ins + i.value.slice(POP.pos);
    i.value = v; const c = POP.start + ins.length; try { i.setSelectionRange(c, c); } catch (z) {}
    hidePop(); skip = true; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus();
  }, true);
  document.addEventListener('focusout', e => { if (e.target && e.target.id === 'cm') setTimeout(hidePop, 200); });

  // ---------- destacar menções nas mensagens ----------
  let reKey = '', re = null;
  function nameRe() {
    const key = USERS.length + ':' + USERS.map(u => u.id).join(','); if (key === reKey) return re; reKey = key;
    const names = USERS.map(u => u.name).filter(Boolean).sort((a, b) => b.length - a.length).map(esc2);
    re = new RegExp('@(?:todos' + (names.length ? '|' + names.join('|') : '') + ')(?![\\p{L}\\d])', 'giu'); return re;
  }
  const roleOf = uid => uid === ME.id ? ME.role : (USERS.find(u => u.id === uid) || {}).role;
  const mentionsMe = (body, uid) => { const t = String(body || '').toLowerCase(); return t.includes('@' + ME.name.toLowerCase()) || (t.includes('@todos') && roleOf(uid) === 'admin' && uid !== ME.id); };
  function mnDraw() {
    if (V !== 'chat' || C === null) return; const r = nameRe(), all = itemsAll();
    document.querySelectorAll('#chatbox .bw').forEach(w => {
      const bb = w.querySelector('.bb'), sp = bb && bb.querySelector(':scope > span'); if (!sp || sp.dataset.mn || sp.children.length) return;
      sp.dataset.mn = '1'; const t = sp.textContent; if (!t.includes('@')) return;
      const m = all.find(x => +x.id === +w.dataset.id), admin = m && roleOf(m.uid) === 'admin', mine = m && m.uid === ME.id; let me = false;
      const html = esc(t).replace(r, mt => { const low = mt.toLowerCase(); if (low === '@todos') { if (!admin) return mt; me = !mine; return '<b class="mn t">' + mt + '</b>'; } if (low === '@' + ME.name.toLowerCase()) me = true; return '<b class="mn">' + mt + '</b>'; });
      if (html !== esc(t)) sp.innerHTML = html; if (me && !mine) bb.classList.add('mentioned');
    });
  }

  // ---------- pessoa: DM / perfil / mencionar ----------
  window.IS_person = id => {
    const u = userOf(id), me = id === ME.id, act = (on, ic, t) => `<button class="act" onclick="${on}">${ico(ic, 22)}<span>${t}</span></button>`;
    mbox.innerHTML = `<div class="shx"><div class="grip"></div><div style="text-align:center">${avatar({ ...u, id: 0 }).replace('class="av"', 'class="av" style="width:84px;height:84px;font-size:34px;margin:0 auto"')}<h3 style="margin-top:8px">${esc(u.name)}</h3><div class="row" style="justify-content:center;margin:6px 0">${chips(u)}</div></div>
${me ? '' : act(`modal.classList.remove('on');openChat(${id})`, 'reply', 'Enviar mensagem privada')}${act(`modal.classList.remove('on');go('perfil',${id})`, 'eye', 'Ver perfil')}${!me && $$('cm') ? act(`IS_mention('${esc(u.name).replace(/'/g, '')}')`, 'plus', 'Mencionar na conversa') : ''}</div>`;
    modal.classList.add('on');
  };
  window.IS_mention = name => { const i = $$('cm'); modal.classList.remove('on'); if (!i) return; i.value += (i.value && !/\s$/.test(i.value) ? ' ' : '') + '@' + name + ' '; skip = true; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); };
  document.addEventListener('click', e => {
    const n = e.target.closest && e.target.closest('#chatbox .bn');
    if (n && kindNow() !== 'dm') { e.stopPropagation(); e.preventDefault(); const w = n.closest('.bw'), m = itemsAll().find(x => +x.id === +(w && w.dataset.id)); if (m) IS_person(m.uid); return; }
    if (V === 'chat' && C === 'g') { const h = e.target.closest && e.target.closest('.cv .ch'); if (h && !e.target.closest('button')) IS_chatInfo(); }
  }, true);

  // ---------- responder no privado a partir de uma mensagem do grupo ----------
  window.IS_pm = (uid, mid) => {
    const m = itemsAll().find(x => +x.id === +mid); modal.classList.remove('on');
    const body = m ? String(m.body) : '', snip = /^🎤audio:/.test(body) ? '🎤 áudio' : /^::stk:/.test(body) ? 'sticker' : /^↩️ Estado /.test(body) ? body.replace(/^↩️ Estado (?:\d+ (?:foto|txt) )?“([^”]*)”: /, '“$1” · ').slice(0, 40) : body.slice(0, 40) + (body.length > 40 ? '…' : '');
    openChat(uid); setTimeout(() => { const i = $$('cm'); if (i) { i.value = 'Re: «' + snip + '» '; skip = true; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); } }, 60);
  };
  try {
    const _mm = msgMenu;
    msgMenu = function (id) {
      _mm.apply(this, arguments);
      try {
        if (kindNow() === 'dm' || !modal.classList.contains('on')) return; const m = itemsAll().find(x => +x.id === +id), sh = mbox.querySelector('.shx');
        if (!m || m.uid === ME.id || !sh || sh.querySelector('.pm-act')) return;
        const act = (on, ic, t) => `<button class="act pm-act" onclick="${on}">${ico(ic, 22)}<span>${t}</span></button>`;
        const h = document.createElement('div'); h.innerHTML = (can() ? act(`IS_pm(${m.uid},${m.id})`, 'reply', 'Responder no privado') : '') + act(`IS_person(${m.uid})`, 'eye', 'Ver pessoa / perfil');
        const first = sh.querySelector('.act'); [...h.children].forEach(c => sh.insertBefore(c, first));
      } catch (e) {}
    };
  } catch (e) {}

  // ---------- info do chat colectivo ----------
  window.IS_chatInfo = async () => {
    let on = []; try { on = await api('GET', '/online'); } catch (e) {} const set = new Set(on);
    const us = USERS.slice().sort((a, b) => (set.has(b.id) - set.has(a.id)) || a.name.localeCompare(b.name, 'pt'));
    const row = u => `<div class="fr" onclick="IS_person(${u.id})"><div class="ciw">${avatar({ ...u, id: 0 })}${set.has(u.id) ? '<span class="od" style="position:absolute;right:-2px;bottom:-2px"></span>' : ''}</div><div class="cx"><b>${esc(u.name)}${u.id === ME.id ? ' (tu)' : ''}</b><div class="pv">${set.has(u.id) ? 'online' : esc(u.role === 'direcao' ? 'Direção IMTELC' : (u.curso || '') + ' · ' + u.classe + 'ª')}</div></div>${u.role === 'admin' ? '<span class="chip">Admin</span>' : u.role === 'direcao' ? '<span class="chip">Direção</span>' : u.role === 'mod' ? '<span class="chip">Mod</span>' : ''}</div>`;
    window.__ciUs = us; window.__ciRow = row;
    mbox.innerHTML = `<div class="shx"><div class="grip"></div><div style="text-align:center"><div class="av" style="background:var(--v);width:84px;height:84px;margin:0 auto"><img class="lg" src="/img/logo.png" alt="" width="50" height="58"></div><h3 style="margin-top:8px">Chat colectivo</h3><small style="color:var(--m)">${USERS.length} membros · ${set.size} online</small></div>
<div class="row" style="justify-content:center;margin:10px 0"><button class="b s sm" onclick="IS_wpOpen&&IS_wpOpen('chat')">🖼️ Fundo</button><button class="b s sm" onclick="modal.classList.remove('on');chatMenu()">⚙️ Opções</button></div>
<p class="em" style="text-align:left;margin:2px 4px 6px">${ME.role === 'admin' ? 'Como administrador, podes avisar todos com @todos.' : 'Toca numa pessoa para lhe escrever no privado.'}</p>
<input placeholder="Procurar membro" oninput="IS_ciq(this.value)"><div class="fl2" id="cil">${us.map(row).join('')}</div></div>`;
    modal.classList.add('on');
  };
  window.IS_ciq = v => { const l = $$('cil'), f = v.toLowerCase(); if (l) l.innerHTML = window.__ciUs.filter(u => u.name.toLowerCase().includes(f)).map(window.__ciRow).join('') || '<p class="em">Ninguém encontrado.</p>'; };

  // ---------- vistos na lista de conversas (como no WhatsApp) ----------
  const TK = ['<svg viewBox="0 0 18 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.8l3.2 3.2L11.5 1.8"/></svg>',
    '<svg viewBox="0 0 18 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 5.8l3.2 3.2L10 1.8M6.5 5.8l3.2 3.2L16 1.8"/></svg>'];
  function listDraw() {
    if (V !== 'chat' || C !== null) return;
    document.querySelectorAll('#app .ci').forEach(row => {
      const oc = row.getAttribute('onclick') || '';
      if (oc.includes("openChat('g')")) { // @ quando há menção por ler no chat colectivo
        const un = MSGS.some(m => +m.id > (RD.g || 0) && m.user_id !== ME.id && mentionsMe(m.body, m.user_id)), r2 = row.querySelector('.r1:last-child');
        let b = row.querySelector('.mnb'); if (un && !b && r2) { b = document.createElement('span'); b.className = 'bd mnb'; b.textContent = '@'; r2.appendChild(b); } else if (!un && b) b.remove(); return;
      }
      const m = /openChat\((\d+)\)/.exec(oc); if (!m) return; const peer = +m[1]; let last = null;
      for (let i = DMS.length - 1; i >= 0; i--) { const d = DMS[i]; if ((d.from_id === peer && d.to_id === ME.id) || (d.from_id === ME.id && d.to_id === peer)) { last = d; break; } }
      const pv = row.querySelector('.pv'); if (!pv || !last || last.from_id !== ME.id) return;
      const s = last.read_at ? 2 : last.delivered_at ? 1 : 0; let t = pv.querySelector('.tk'); if (t && +t.dataset.s === s) return;
      if (!t) { pv.innerHTML = pv.innerHTML.replace(/^Tu: /, ''); t = document.createElement('span'); t.className = 'tk'; pv.prepend(t); }
      t.dataset.s = s; t.classList.toggle('r', s === 2); t.innerHTML = TK[s ? 1 : 0]; t.setAttribute('aria-label', ['Enviada', 'Entregue', 'Lida'][s]);
    });
  }

  let raf = 0, ob;
  function run() { raf = 0; try { if (typeof ME !== 'undefined' && ME) { mnDraw(); listDraw(); } } catch (e) {} ob.takeRecords(); }
  const tick = () => { if (!raf) raf = requestAnimationFrame(run); };
  ob = new MutationObserver(tick); ob.observe($$('app'), { childList: true, subtree: true }); tick();
  let hooked = null;
  setInterval(() => { if (typeof SOCK === 'undefined' || !SOCK || SOCK === hooked) return; hooked = SOCK; ['dmdelivered', 'dmread', 'dm'].forEach(ev => SOCK.on(ev, () => setTimeout(tick, 30))); }, 1000);
})();
