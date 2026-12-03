/* Conversation tools. Drafts, pins and favourite IDs live on this device, per account. */
(() => {
  'use strict';
  let account, data, filter = 'all', listQuery = '', version = 0, lastType = 0, typing = new Map();
  const histories = new Map();
  const validRoom = key => /^(g|G?[1-9]\d*)$/.test(key);
  const scope = () => String(C);
  const norm = text => String(text).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  function prefs() {
    if (account !== ME?.id || !data) {
      account = ME?.id;
      data = { pins: [], stars: {}, drafts: {} };
      if (account) try { Object.assign(data, JSON.parse(localStorage.getItem('connect-chat:' + account)) || {}); } catch {}
    }
    return data;
  }
  const save = () => { if (account) sv('connect-chat:' + account, data); };
  function state(key = scope()) {
    if (!histories.has(key)) histories.set(key, { older: new Map(), more: true, busy: false });
    return histories.get(key);
  }
  const map = (r, key) => mp(key === 'g' || key[0] === 'G' ? r : { ...r, user_id: r.from_id });
  const request = (key, params = {}) => api('GET', `/chat/${encodeURIComponent(key)}/history?${new URLSearchParams(params)}`);
  const isPinned = key => prefs().pins.includes(String(key));
  const isStar = id => (prefs().stars[scope()] || []).includes(+id);
  const toolbar = () => `<div class="cc-tools"><button type="button" onclick="ConnectChat.search()" title="Pesquisar no histórico"><span aria-hidden="true">⌕</span> Pesquisar</button><button type="button" onclick="ConnectChat.favourites()"><span aria-hidden="true">☆</span> Favoritas</button><span id="cc-typing" role="status"></span></div>`;
  const listFilters = () => `<section class="cc-list-tools" aria-label="Filtrar conversas"><input id="cc-list-query" type="search" placeholder="Procurar conversa" aria-label="Procurar conversa" value="${esc(listQuery)}" oninput="ConnectChat.filter(null,this.value)"><div class="cc-filters">${[['all','Todas'],['unread','Não lidas'],['group','Grupos'],['pin','Fixadas']].map(([k,l])=>`<button type="button" data-cc-filter="${k}" aria-pressed="${filter===k}" onclick="ConnectChat.filter('${k}')">${l}</button>`).join('')}</div></section>`;
  function applyFilter(next, query) {
    if (next) filter = next;
    if (typeof query === 'string') listQuery = query;
    const rows = [...document.querySelectorAll('.ci[data-cc-name]')];
    const needle = norm(listQuery.trim());
    rows.forEach(r => {
      const d = r.dataset;
      r.hidden = !norm(d.ccName).includes(needle) || !(filter === 'all' || filter === d.ccKind || filter === 'pin' && d.ccPinned === '1' || filter === 'unread' && +d.ccUnread > 0);
    });
    document.querySelectorAll('[data-cc-filter]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ccFilter === filter)));
    const empty = document.querySelector('#cc-no-chats'); if (empty) empty.hidden = rows.some(r => !r.hidden);
  }
  const merge = recent => {
    const older = histories.get(scope())?.older;
    if (!older?.size) return recent;
    const all = new Map(older); for (const r of recent) all.set(+r.id, r);
    return [...all.values()].sort((a,b) => a.id - b.id);
  };
  function olderButton() {
    const h = state();
    return h.more && itemsAll().length ? `<button type="button" class="cc-older" onclick="ConnectChat.older()" ${h.busy?'disabled':''}>${h.busy?'A carregar…':'Carregar mensagens anteriores'}</button>` : '';
  }
  async function older() {
    const key = scope(), epoch = version, h = state();
    const first = itemsAll()[0]?.id;
    if (!first || h.busy || !h.more) return;
    h.busy = true;
    const button = document.querySelector('.cc-older'); if (button) { button.disabled = true; button.textContent = 'A carregar…'; }
    try {
      const r = await request(key, { before: first });
      if (version !== epoch) return;
      h.more = r.more; r.rows.forEach(row => h.older.set(+row.id, map(row,key)));
      if (scope() !== key || V !== 'chat') return;
      const box = document.querySelector('#chatbox');
      const anchor = box?.querySelector('.bw')?.id;
      const offset = anchor ? document.getElementById(anchor).offsetTop - box.scrollTop : 0;
      h.busy = false; refreshChat();
      if (anchor && document.getElementById(anchor)) box.scrollTop = document.getElementById(anchor).offsetTop - offset;
    } catch (e) { if (scope() === key && version === epoch) toast(e.message); }
    finally { h.busy = false; if (button?.isConnected) { button.disabled = false; button.textContent = 'Carregar mensagens anteriores'; } }
  }
  async function opened(c) {
    const key = String(c), epoch = version;
    if (!validRoom(key) || !/^\d+$/.test(key)) return;
    try {
      const r = await request(key);
      if (version !== epoch) return;
      const h = state(key); r.rows.forEach(row => h.older.set(+row.id, map(row,key)));
      if (scope() === key && V === 'chat') refreshChat();
    } catch { /* already loaded recent messages are still available */ }
  }
  function draft(value) {
    if (!ME || !validRoom(scope()) || ED) return;
    const d = prefs().drafts;
    if (value) d[scope()] = String(value).slice(0,300); else delete d[scope()];
    save();
  }
  function input(value) {
    draft(value);
    if (!can() || !value.trim() || value.trim().startsWith('/') || !SOCK?.connected || Date.now() - lastType < 2100) return;
    lastType = Date.now(); SOCK.volatile.emit('typing', { room: scope() });
  }
  function drawTyping() {
    const el = document.querySelector('#cc-typing'); if (!el) return;
    for (const [k,t] of typing) if (t.until < Date.now()) typing.delete(k);
    const names = [...typing.values()].filter(t => t.room === scope()).map(t => USERS.find(u => u.id === t.uid)?.name).filter(Boolean);
    const text = names.length > 1 ? `${names.length} pessoas a escrever…` : names[0] ? `${names[0]} está a escrever…` : '';
    if (el.textContent !== text) el.textContent = text;
  }
  function attach(socket) {
    socket.on('typing', ({ room, uid }) => { if (uid !== ME?.id && room === scope()) { typing.set(room+':'+uid,{room,uid,until:Date.now()+3500}); drawTyping(); } });
    socket.on('connect', () => { if (socket !== SOCK) return; histories.clear(); if (C !== null) { if (typeof C === 'number') opened(C); else if (isGr()) { const room=C; api('GET','/groups/'+room.slice(1)+'/messages').then(rows=>{if(C===room){GM[room.slice(1)]=rows;refreshChat()}}).catch(()=>{}); } } });
  }
  setInterval(drawTyping, 1000);
  function restore() {
    const i = document.querySelector('#cm');
    if (i && !ED && !i.value) { i.value = prefs().drafts[scope()] || ''; i.closest('.cin').classList.toggle('tx',!!i.value.trim()); }
    drawTyping();
  }
  const dialog = (title, contents) => {
    mbox.innerHTML = `<div class="shx cc-dialog"><div class="grip"></div><div class="cc-dialog-head"><h3>${title}</h3><button type="button" class="b s sm" onclick="modal.classList.remove('on')">Fechar</button></div>${contents}</div>`;
    modal.classList.add('on');
    return mbox.querySelector('.cc-dialog');
  };
  function resultList(rows, key, target) {
    target.replaceChildren();
    if (!rows.length) { target.textContent = 'Nenhuma mensagem encontrada.'; return; }
    rows.forEach(m => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cc-result';
      const label = document.createElement('b'); label.textContent = `${who(m)} · ${dayLab(m.t)} · ${hm(m.t)}`;
      const text = document.createElement('span'); text.textContent = /^🎤audio:/.test(m.body) ? 'Mensagem de voz' : /^::stk:/.test(m.body) ? 'Sticker' : (/^↩️ Estado /.test(m.body) ? m.body.replace(/^↩️ Estado (?:\d+ (?:foto|txt) )?“([^”]*)”: /, '“$1” · ') : m.body);
      b.append(label, text); b.onclick = () => {
        if (scope() !== key) return;
        const visible = document.getElementById('m'+m.id);
        if (visible) { modal.classList.remove('on'); jumpTo(m.id); }
        else dialog('Mensagem no histórico', `<p class="cc-preview-meta">${esc(label.textContent)}</p><p class="cc-preview-text">${esc(text.textContent)}</p>`);
      };
      target.append(b);
    });
  }
  function search() {
    const key = scope();
    const root = dialog('Pesquisar nesta conversa','<form class="cc-query"><input type="search" maxlength="100" required aria-label="Texto da mensagem" placeholder="Texto da mensagem"><button class="b sm" type="submit">Pesquisar</button></form><div class="cc-results" role="status">Escreve uma palavra ou frase para pesquisar no histórico.</div>');
    const form = root.querySelector('form'), i = form.querySelector('input'), results = root.querySelector('.cc-results');
    let seq = 0;
    async function run(q, before, rows = []) {
      const check = ++seq;
      if (!before) results.textContent = 'A pesquisar…';
      try {
        const r = await request(key, { q, ...(before ? {before} : {}) });
        if (!root.isConnected || check !== seq || scope() !== key) return;
        const next = [...rows,...r.rows.map(x=>map(x,key)).filter(vis)];
        resultList(next, key, results);
        if (r.more && next.length < 300) {
          const more = document.createElement('button'); more.type = 'button'; more.className = 'b s sm'; more.textContent = 'Mais resultados';
          more.onclick = () => { more.disabled = true; run(q, r.rows.at(-1).id, next); }; results.append(more);
        }
      } catch (e) { if (check === seq) results.textContent = e.message; }
    }
    form.onsubmit = e => { e.preventDefault(); if (i.value.trim()) run(i.value.trim()); };
    i.focus();
  }
  async function favourites() {
    const key = scope(), ids = prefs().stars[key] || [];
    const root = dialog('Mensagens favoritas','<p class="cc-preview-meta">Só nesta conta e neste navegador.</p><div class="cc-results" role="status"></div>');
    const results = root.querySelector('.cc-results');
    if (!ids.length) { results.textContent = 'Abre o menu de uma mensagem para a marcar como favorita.'; return; }
    results.textContent = 'A carregar…';
    try {
      const r = await request(key, { ids: ids.join(',') });
      if (root.isConnected && key === scope()) resultList(r.rows.map(x=>map(x,key)).filter(vis), key, results);
    } catch (e) { results.textContent = e.message; }
  }
  window.ConnectChat = { toolbar, listFilters, filter: applyFilter, merge, olderButton, older, opened, attach, input, restore, draft, isPinned, isStar, search, favourites,
    pin(key) {
      const p = prefs(), k = String(key ?? scope()); if (!validRoom(k)) return;
      const had = isPinned(k); if (had) p.pins = p.pins.filter(x=>x!==k); else p.pins.push(k); save();
      modal.classList.remove('on'); toast(had?'Conversa desafixada.':'Conversa afixada.');
      if (V === 'chat' && C === null) render();
    },
    pinMenu(key, name) {
      if (!validRoom(String(key))) return;
      const had = isPinned(key);
      mbox.innerHTML = `<div class="shx"><div class="grip"></div><h3 style="margin:2px 4px 6px">${esc(name || 'Conversa')}</h3><button class="act" onclick="ConnectChat.pin('${esc(String(key))}')"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3zM12 14v7"/></svg><span>${had ? 'Desafixar conversa' : 'Afixar conversa'}</span></button></div>`;
      modal.classList.add('on');
    },
    star(id) {
      const p = prefs(), k = scope(), ids = p.stars[k] || [], had = isStar(id);
      p.stars[k] = had ? ids.filter(i=>i!==id) : [id,...ids].slice(0,100); save(); modal.classList.remove('on'); refreshChat();
      toast(had?'Retirada das favoritas.':'Guardada nas favoritas.');
    },
    deleted(kind,id) { for (const [k,h] of histories) if (kind === 'g' ? k === 'g' : kind === 'group' ? k[0] === 'G' : /^\d+$/.test(k)) h.older.delete(+id); },
    edited(kind,d) { for (const [k,h] of histories) if (kind === 'g' ? k === 'g' : kind === 'group' ? k === 'G'+d.group_id : /^\d+$/.test(k)) { const m=h.older.get(+d.id); if(m){ m.body=d.body; m.ed=true; } } },
    reset() { version++; histories.clear(); typing.clear(); listQuery = ''; filter = 'all'; account = null; data = null; }
  };
  const app = document.getElementById('app');
  new MutationObserver(() => { if (document.querySelector('#cc-list-query')) applyFilter(); }).observe(app,{ childList:true });
  // Afixar só aparece ao pressionar (sem largar) numa conversa da lista
  let lpTimer = 0, lpAt = 0, lpX = 0, lpY = 0;
  const lpStop = () => clearTimeout(lpTimer);
  app.addEventListener('pointerdown', e => {
    const row = e.target.closest?.('.ci[data-cc-key]'); if (!row || (e.pointerType === 'mouse' && e.button !== 0)) return;
    lpX = e.clientX; lpY = e.clientY; lpStop();
    lpTimer = setTimeout(() => { lpAt = Date.now(); if (navigator.vibrate) navigator.vibrate(12); window.ConnectChat.pinMenu(row.dataset.ccKey, row.dataset.ccName); }, 480);
  });
  app.addEventListener('pointermove', e => { if (lpTimer && Math.hypot(e.clientX - lpX, e.clientY - lpY) > 10) lpStop(); });
  ['pointerup', 'pointercancel', 'pointerleave', 'scroll'].forEach(t => app.addEventListener(t, lpStop, true));
  addEventListener('scroll', lpStop, { passive: true });
  app.addEventListener('click', e => { if (Date.now() - lpAt < 700) { e.stopPropagation(); e.preventDefault(); } }, true);
  app.addEventListener('contextmenu', e => { if (e.target.closest?.('.ci[data-cc-key]')) e.preventDefault(); });
})();
