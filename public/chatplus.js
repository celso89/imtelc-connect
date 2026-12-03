// IMTELC Connect: nova conversa simples, reações (mensagens e estados) e vistos ✓ ✓✓ (azuis quando lidas)
(function () {
  const $$ = id => document.getElementById(id);
  const EMO = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
  const RX = { msg: {}, dm: {}, grp: {}, status: {} };
  const kindNow = () => C === 'g' ? 'msg' : (typeof isGr === 'function' && isGr()) ? 'grp' : 'dm';
  const userOf = id => id === ME.id ? ME : (USERS.find(u => u.id === id) || { name: 'Utilizador' });
  const group = items => { const g = {}; items.forEach(i => g[i.emoji] = (g[i.emoji] || 0) + 1); return g; };

  const css = document.createElement('style');
  css.textContent = `
#nc-fab{position:fixed;right:18px;bottom:calc(88px + env(safe-area-inset-bottom,0px));width:58px;height:58px;border:0;border-radius:50%;background:var(--g1,var(--v2));color:#fff;display:none;place-items:center;z-index:4;box-shadow:0 10px 20px -6px rgba(123,18,48,.75);cursor:pointer}#nc-fab:active{transform:scale(.93)}
.tk{display:inline-block;vertical-align:-1px;margin-left:4px;line-height:0}.tk svg{width:17px;height:11px}.tk.r{color:#7fd4ff}
.me .bb small:has(.tk){opacity:1;color:#ffffffc0}
.rxs{display:flex;gap:4px;flex-wrap:wrap;margin:3px 0 1px}.rxc{background:color-mix(in srgb,var(--v2) 14%,transparent);border-radius:99px;padding:0 7px;font-size:13px;line-height:21px;cursor:pointer}.me .rxc{background:#ffffff2e}.rxc.mine{outline:1.5px solid var(--o)}
.bb:has(.stk) .rxc{background:var(--card);color:var(--t)}
.rxbar{display:flex;justify-content:space-around;padding:2px 0 10px}.rxbar button{font-size:28px;background:none;border:0;padding:6px 8px;border-radius:50%;cursor:pointer;line-height:1}.rxbar button.on{background:color-mix(in srgb,var(--v2) 20%,transparent)}
.svrb{display:flex;gap:4px;justify-content:center}.svrb button{font-size:30px;background:none;border:0;padding:4px 7px;border-radius:50%;cursor:pointer;line-height:1}.svrb button.on{background:#ffffff33}
.svrx{margin-left:12px;background:#ffffff26;border-radius:99px;padding:2px 10px;font-size:14px}`;
  document.head.appendChild(css);

  // ---------- Nova conversa (mais simples) ----------
  const ncList = q => {
    const f = q.toLowerCase();
    const us = USERS.filter(u => u.id !== ME.id && u.name.toLowerCase().includes(f)).sort((a, b) => ((b.rel === 'amigos') - (a.rel === 'amigos')) || a.name.localeCompare(b.name, 'pt'));
    return us.map(u => `<div class="fr" onclick="IS_ncGo(${u.id})">${avatar({ ...u, id: 0 })}<div class="cx"><b>${esc(u.name)}</b><div class="pv">${esc(u.estado || (u.role === 'direcao' ? 'Direção IMTELC' : (u.curso || '') + ' · ' + u.classe + 'ª'))}</div></div></div>`).join('') || '<p class="em">Ninguém encontrado.</p>';
  };
  window.IS_newChat = () => {
    mbox.innerHTML = `<div class="shx"><div class="grip"></div><h3 style="margin:2px 4px 8px">Nova conversa</h3><input placeholder="Procurar pessoa" oninput="IS_ncq(this.value)">
<div class="fr" onclick="modal.classList.remove('on');groupNew()"><div class="av" style="background:var(--v)">👥</div><div class="cx"><b>Novo grupo</b></div></div><div class="fl2" id="ncl">${ncList('')}</div></div>`;
    modal.classList.add('on');
  };
  window.IS_ncq = v => { const l = $$('ncl'); if (l) l.innerHTML = ncList(v); };
  window.IS_ncGo = id => { modal.classList.remove('on'); openChat(id); };
  function fab() {
    let b = $$('nc-fab');
    const show = typeof ME !== 'undefined' && ME && V === 'chat' && C === null && !(typeof SVW !== 'undefined' && SVW);
    if (!show) { if (b) b.style.display = 'none'; return; }
    if (!b) { b = document.createElement('button'); b.id = 'nc-fab'; b.setAttribute('aria-label', 'Nova conversa'); b.onclick = () => IS_newChat(); b.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/><path d="M12 8v5M9.5 10.5h5"/></svg>'; document.body.appendChild(b); }
    b.style.display = 'grid';
  }
  // botão "Mensagem" direto nos cartões de Pessoas
  try { const _p = plist; plist = function () { let h = _p.apply(this, arguments); if (can()) h = h.replace(/(onclick="go\('perfil',(\d+)\)">Ver perfil<\/button>)/g, '$1<button class="b sm" onclick="openChat($2)">💬 Mensagem</button>'); return h; }; } catch (e) {}

  // ---------- Vistos ✓ ✓✓ ----------
  const TK = ['<svg viewBox="0 0 18 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.8l3.2 3.2L11.5 1.8"/></svg>',
    '<svg viewBox="0 0 18 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 5.8l3.2 3.2L10 1.8M6.5 5.8l3.2 3.2L16 1.8"/></svg>'];
  function ticks() {
    if (V !== 'chat' || C === null) return;
    const dm = typeof C === 'number', m = dm ? new Map(DMS.map(d => [+d.id, d])) : null, off = typeof rrOff === 'function' && rrOff();
    document.querySelectorAll('#chatbox .bw.me').forEach(w => {
      const sm = w.querySelector('.bb small'); if (!sm) return;
      const d = dm ? m.get(+w.dataset.id) : null; if (dm && !d) return;
      const s = d ? (d.read_at && !off ? 2 : d.delivered_at ? 1 : 0) : 0; let t = sm.querySelector('.tk');
      if (t && +t.dataset.s === s) return;
      if (!t) { t = document.createElement('span'); t.className = 'tk'; sm.appendChild(t); }
      t.dataset.s = s; t.classList.toggle('r', s === 2); t.innerHTML = TK[s ? 1 : 0]; t.setAttribute('aria-label', ['Enviada', 'Entregue', 'Lida'][s]);
    });
  }
  try { const _mr = markRead; markRead = function () { _mr.apply(this, arguments); try { sendRead(); } catch (e) {} }; } catch (e) {}
  function sendRead() {
    if (V !== 'chat' || typeof C !== 'number' || document.visibilityState !== 'visible' || (typeof rrOff === 'function' && rrOff())) return; // recibos desligados: não avisa que leste
    const un = DMS.filter(d => d.from_id === C && d.to_id === ME.id && !d.read_at); if (!un.length) return;
    const now = new Date().toISOString(); un.forEach(d => { d.read_at = now; d.delivered_at = d.delivered_at || now; });
    api('POST', '/dm/read/' + C).catch(() => { un.forEach(d => { d.read_at = null; }); });
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { try { sendRead(); } catch (e) {} } });

  // ---------- Reações nas mensagens ----------
  let loadedKey = '';
  async function loadRx() {
    if (V !== 'chat' || C === null) return; const k = kindNow(), ids = itemsAll().map(m => +m.id).slice(-300); if (!ids.length) return;
    try { const rows = await api('GET', '/reactions?kind=' + k + '&ids=' + ids.join(',')), st = {}; rows.forEach(r => (st[r.id] = st[r.id] || []).push({ user_id: r.user_id, emoji: r.emoji })); ids.forEach(id => { RX[k][id] = st[id] || []; }); tick(); } catch (e) {}
  }
  function rxDraw() {
    if (V !== 'chat' || C === null) return; const k = kindNow();
    document.querySelectorAll('#chatbox .bw').forEach(w => {
      const id = +w.dataset.id, items = RX[k][id] || [], bb = w.querySelector('.bb'); if (!bb) return;
      let box = bb.querySelector('.rxs'); if (!items.length) { if (box) box.remove(); return; }
      const sig = items.map(i => i.user_id + i.emoji).join('|'); if (box && box.dataset.sig === sig) return;
      if (!box) { box = document.createElement('div'); box.className = 'rxs'; bb.insertBefore(box, bb.querySelector('small')); }
      box.dataset.sig = sig; const g = group(items);
      box.innerHTML = Object.entries(g).map(([e, n]) => `<span class="rxc${items.some(i => i.user_id === ME.id && i.emoji === e) ? ' mine' : ''}" onclick="event.stopPropagation();IS_rxWho('${k}',${id})">${e}${n > 1 ? ' ' + n : ''}</span>`).join('');
    });
  }
  window.IS_rxWho = (k, id) => {
    const items = RX[k][id] || [];
    mbox.innerHTML = `<div class="shx"><div class="grip"></div><h3 style="margin:2px 4px 8px">Reações</h3>${items.map(i => { const u = userOf(i.user_id); return `<div class="fr" style="cursor:default">${avatar({ ...u, id: 0 })}<div class="cx"><b>${esc(u.name)}${i.user_id === ME.id ? ' (tu)' : ''}</b></div><span style="font-size:24px">${i.emoji}</span></div>`; }).join('') || '<p class="em">Sem reações.</p>'}</div>`;
    modal.classList.add('on');
  };
  window.IS_react = async (k, id, emoji) => {
    modal.classList.remove('on');
    try { const r = await api('POST', '/react', { kind: k, id, emoji }); RX[k][id] = r.items; tick(); } catch (e) { toast(e.message); }
  };
  try {
    const _mm = msgMenu;
    msgMenu = function (id) {
      _mm.apply(this, arguments);
      try {
        if (!can() || !modal.classList.contains('on')) return; const sh = mbox.querySelector('.shx'); if (!sh || sh.querySelector('.rxbar')) return;
        const k = kindNow(), mine = (RX[k][id] || []).find(i => i.user_id === ME.id), bar = document.createElement('div'); bar.className = 'rxbar';
        bar.innerHTML = EMO.map(e => `<button class="${mine && mine.emoji === e ? 'on' : ''}" onclick="IS_react('${k}',${+id},'${e}')">${e}</button>`).join('');
        sh.insertBefore(bar, sh.querySelector('.mpv') || sh.children[1]);
      } catch (e) {}
    };
  } catch (e) {}

  // ---------- Reações nos estados ----------
  let lastSt = 0;
  async function ensureSt() {
    if (Date.now() - lastSt < 8000) return; lastSt = Date.now(); const ids = ST.map(s => s.id).slice(-300); if (!ids.length) return;
    try { const rows = await api('GET', '/reactions?kind=status&ids=' + ids.join(',')), st = {}; rows.forEach(r => (st[r.id] = st[r.id] || []).push({ user_id: r.user_id, emoji: r.emoji })); ids.forEach(id => { RX.status[id] = st[id] || []; }); } catch (e) {}
  }
  window.IS_sreact = async (id, emoji) => {
    try { const r = await api('POST', '/react', { kind: 'status', id, emoji }); RX.status[id] = r.items; const mine = r.items.find(i => i.user_id === ME.id); toast(mine ? 'Reagiste ' + mine.emoji : 'Reação removida'); statusDraw(); } catch (e) { toast(e.message); }
  };
  window.IS_sWho = id => {
    const sv = $$('sv'); if (!sv || !SVW) return; SVW.paused = true; const items = RX.status[id] || [], d = document.createElement('div'); d.className = 'svs';
    d.innerHTML = `<div class="grip"></div><b>Reações (${items.length})</b>${items.map(i => { const u = userOf(i.user_id); return `<div class="sth"><div class="rg" style="width:46px;height:46px">${avatar({ ...u, id: 0 }).replace('class="av"', 'class="av" style="width:42px;height:42px"')}</div><div class="cx"><b>${esc(u.name)}</b></div><span style="font-size:24px">${i.emoji}</span></div>`; }).join('') || '<p class="em">Ainda sem reações.</p>'}<button class="act" onclick="this.closest('.svs').remove();if(SVW)SVW.paused=false">Fechar</button>`;
    sv.append(d);
  };
  function statusDraw() {
    if (typeof SVW === 'undefined' || !SVW) return; const cur = svCur(), s = cur.s, f = document.querySelector('#sv .svf'); if (!s || !f) return;
    if (cur.uid === ME.id) {
      let sp = f.querySelector('.svrx'), items = RX.status[s.id] || []; if (sp) sp.remove(); if (!items.length) return;
      sp = document.createElement('span'); sp.className = 'svrx'; sp.textContent = Object.entries(group(items)).map(([e, n]) => e + (n > 1 ? ' ' + n : '')).join('  ');
      sp.onclick = ev => { ev.stopPropagation(); IS_sWho(s.id); }; f.appendChild(sp);
    } else {
      const mine = (RX.status[s.id] || []).find(i => i.user_id === ME.id);
      f.innerHTML = `<div class="svcol"><div class="svrp"><input id="svin" type="text" maxlength="160" placeholder="Responder ao estado…" autocomplete="off"><button id="svsend" type="button" aria-label="Enviar resposta"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M3.4 20.4 21 12 3.4 3.6 3.3 10l12.7 2-12.7 2z" fill="currentColor"/></svg></button></div><div class="svrb">${EMO.map(e => `<button class="${mine && mine.emoji === e ? 'on' : ''}" onclick="event.stopPropagation();IS_sreact(${s.id},'${e}')">${e}</button>`).join('')}</div></div>`;
      const inp = f.querySelector('#svin'), btn = f.querySelector('#svsend');
      if (inp && btn) {
        inp.onclick = btn.onclick0 = ev => ev.stopPropagation();
        inp.onfocus = () => { if (SVW) SVW.paused = true; };
        inp.onblur = () => { setTimeout(() => { if (SVW && !inp.value.trim() && document.activeElement !== inp) SVW.paused = false; }, 200); };
        const send = async ev => {
          if (ev) { ev.stopPropagation(); ev.preventDefault(); }
          const txt = inp.value.trim(); if (!txt || inp.dataset.busy) return; inp.dataset.busy = '1';
          const pv = (s.kind === 'foto' ? String(s.text || '') : String(s.text || '')).replace(/[”“\n]/g, ' ').trim().slice(0, 80);
          const body = ('↩️ Estado ' + s.id + ' ' + (s.kind === 'foto' ? 'foto' : 'txt') + ' “' + pv + '”: ' + txt).slice(0, 300);
          try { await api('POST', '/dm/' + cur.uid, { body }); inp.value = ''; btn.disabled = true; inp.blur(); toast('Resposta enviada'); if (SVW) SVW.paused = false; }
          catch (e) { toast(e.message || 'Não foi possível enviar.'); }
          delete inp.dataset.busy;
        };
        btn.disabled = true; inp.oninput = () => { btn.disabled = !inp.value.trim(); };
        btn.onclick = send; inp.onkeydown = ev => { ev.stopPropagation(); if (ev.key === 'Enter') send(ev); };
      }
    }
  }
  try {
    const _ss = svShow;
    svShow = function () { _ss.apply(this, arguments); try { const id = svCur().s && svCur().s.id; statusDraw(); ensureSt().then(() => { if (SVW && svCur().s && svCur().s.id === id) statusDraw(); }); } catch (e) {} };
  } catch (e) {}

  // ---------- tempo real ----------
  let hooked = null;
  setInterval(() => {
    if (typeof SOCK === 'undefined' || !SOCK || SOCK === hooked) return; hooked = SOCK;
    SOCK.on('react', p => { if (!RX[p.kind]) return; RX[p.kind][p.id] = p.items; tick(); if (p.kind === 'status') statusDraw(); });
    SOCK.on('dmdelivered', p => { const set = new Set(p.ids.map(Number)), n = new Date().toISOString(); DMS.forEach(d => { if (set.has(+d.id) && !d.delivered_at) d.delivered_at = n; }); tick(); });
    SOCK.on('dmread', p => { const set = new Set(p.ids.map(Number)), n = new Date().toISOString(); DMS.forEach(d => { if (set.has(+d.id)) { d.read_at = d.read_at || n; d.delivered_at = d.delivered_at || n; } }); tick(); });
    SOCK.on('connect', () => { loadedKey = ''; tick(); });
  }, 1000);

  // ---------- ciclo de atualização do ecrã ----------
  let raf = 0, ob;
  function run() {
    raf = 0;
    try {
      fab();
      if (V === 'chat' && C !== null) { const key = kindNow() + ':' + C; if (key !== loadedKey) { loadedKey = key; loadRx(); } rxDraw(); ticks(); } else loadedKey = '';
    } catch (e) {}
    ob.takeRecords();
  }
  function tick() { if (!raf) raf = requestAnimationFrame(run); }
  ob = new MutationObserver(tick); ob.observe($$('app'), { childList: true, subtree: true }); tick();
})();
