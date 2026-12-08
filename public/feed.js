/* IMTELC Connect · Feed (só texto) + faixa de estados estilo Messenger.
   Ficheiro novo e independente: usa as funções globais do app.js (api, esc, avatar, ST, USERS, ME…). */
(function () {
  'use strict';
  let FD = null, FL = false, OPEN = {}, CM = {}, EXP = {}, FT = 0, SIG = '', SEEN = new Set();
  const svg = (p, s = 20, w = 1.8) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const I = {
    like: '<path d="M7 11v9H4v-9zM7 11l4-7c1.7 0 2.7 1.2 2.4 2.8L13 9h5.2a2 2 0 011.97 2.35l-1.2 7A2 2 0 0117 20H7"/>',
    com: '<path d="M4 5h16v11H10l-4 4v-4H4z"/>',
    more: '<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    send: '<path d="M3 20l18-8L3 4v6l11 2-11 2z" fill="currentColor" stroke="none"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    feed: '<path d="M4 5h16v4H4zM4 12h16M4 16h10M4 20h7"/>'
  };
  const fago = t => {
    const m = Math.round((Date.now() - new Date(t)) / 6e4);
    if (m < 1) return 'agora'; if (m < 60) return 'há ' + m + ' min';
    const h = Math.round(m / 60); if (h < 24) return 'há ' + h + ' h';
    const d = Math.round(h / 24); if (d < 7) return 'há ' + d + (d === 1 ? ' dia' : ' dias');
    const x = new Date(t); return String(x.getDate()).padStart(2, '0') + '/' + String(x.getMonth() + 1).padStart(2, '0') + '/' + x.getFullYear();
  };
  const role = r => r === 'direcao' ? 'Direção' : r === 'admin' ? 'Admin' : r === 'mod' ? 'Moderador' : '';
  const uOf = (id, name) => USERS.find(u => u.id === id) || (ME && ME.id === id ? ME : { id, name: name || '?' });
  const av = (id, name) => avatar({ ...uOf(id, name), id: 0 });
  const body = t => esc(t).replace(/\n/g, '<br>');

  /* ---------- faixa de estados (estilo Messenger) ---------- */
  function ring(n, seenN, own) {
    const R = 29, g = n > 1 ? .2 : 0, sg = 2 * Math.PI / n, pt = a => [32 + R * Math.cos(a), 32 + R * Math.sin(a)];
    let h = '';
    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI / 2 + i * sg + g / 2, a1 = n === 1 ? a0 + 2 * Math.PI - .002 : -Math.PI / 2 + (i + 1) * sg - g / 2;
      const [x0, y0] = pt(a0), [x1, y1] = pt(a1), sn = i < seenN;
      h += `<path d="M${x0.toFixed(2)} ${y0.toFixed(2)}A${R} ${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}" fill="none" stroke="${sn ? 'var(--m)' : 'url(#fgr)'}" stroke-opacity="${sn ? .4 : 1}" stroke-width="3" stroke-linecap="round"/>`;
    }
    return `<svg viewBox="0 0 64 64" aria-hidden="true">${h}</svg>`;
  }
  function rail() {
    const mine = stGroups()[ME.id] || [], us = stUsers();
    const first = `<button type="button" class="sr-i me" onclick="${mine.length ? `viewStatus(${ME.id})` : 'statusNew()'}" aria-label="O teu estado"><span class="sr-r">${mine.length ? ring(mine.length, 0, 1) : '<i class="sr-d"></i>'}${avatar({ ...ME, id: 0 })}<span class="sr-p" onclick="event.stopPropagation();statusNew()" role="button" aria-label="Novo estado">${svg(I.plus, 13, 2.6)}</span></span><span class="sr-n">${mine.length ? 'Tu' : 'Adicionar'}</span></button>`;
    const rest = us.map(x => {
      const nw = x.seenN < x.l.length, nm = (x.u.name || '').split(' ')[0];
      return `<button type="button" class="sr-i${nw ? ' nw' : ''}" onclick="viewStatus(${x.u.id})" aria-label="Estado de ${esc(x.u.name)}"><span class="sr-r">${ring(x.l.length, x.seenN)}${avatar({ ...x.u, id: 0 })}</span><span class="sr-n">${esc(nm)}</span></button>`;
    }).join('');
    return `<div class="strail" role="list"><svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="fgr" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#e0a23a"/><stop offset=".5" stop-color="#d6336c"/><stop offset="1" stop-color="#7b1230"/></linearGradient></defs></svg>${first}${rest}</div>`;
  }
  window.PRO_rail = rail;

  /* ---------- publicações ---------- */
  function post(p) {
    const own = p.user_id === ME.id, can = own || ['admin', 'mod'].includes(ME.role), long = p.body.length > 320 && !EXP[p.id];
    const txt = long ? body(p.body.slice(0, 300).trimEnd()) + '… <button type="button" class="fd-mr" onclick="PRO_fdExp(' + p.id + ')">Ver mais</button>' : body(p.body);
    const old = SEEN.has(p.id); SEEN.add(p.id);
    return `<article class="fd-p${old ? ' old' : ''}" id="fp${p.id}" data-id="${p.id}">
 <div class="fd-h"><button type="button" class="fd-u" onclick="go('perfil',${p.user_id})">${av(p.user_id, p.name)}<span><b>${esc(p.name)}${role(p.role) ? `<em>${role(p.role)}</em>` : ''}</b><small>${fago(p.created_at)}</small></span></button>${can ? `<button type="button" class="fd-x" onclick="PRO_fdMenu(${p.id})" aria-label="Opções">${svg(I.more, 22)}</button>` : ''}</div>
 <div class="fd-b${p.body.length < 90 && !/\n/.test(p.body) ? ' big' : ''}">${txt}</div>
 <div class="fd-c"><span class="fd-lc">${p.likes ? svg(I.like, 13, 2) + ' ' + p.likes : ''}</span><button type="button" class="fd-cc" onclick="PRO_fdCom(${p.id})">${p.comments ? p.comments + (p.comments === 1 ? ' comentário' : ' comentários') : ''}</button></div>
 <div class="fd-a"><button type="button" class="${p.liked ? 'on' : ''}" onclick="PRO_fdLike(${p.id})">${svg(I.like, 20)}<span>Gosto</span></button><button type="button" onclick="PRO_fdCom(${p.id})">${svg(I.com, 20)}<span>Comentar</span></button></div>
 <div class="fd-cm" id="fc${p.id}"${OPEN[p.id] ? '' : ' hidden'}></div></article>`;
  }
  function list() {
    if (FD === null) return '<div class="fd-sk"><i></i><i></i></div>';
    if (!FD.length) return `<div class="fd-em">${svg(I.feed, 34, 1.5)}<b>Ainda não há publicações</b><span>Sê o primeiro a partilhar algo com a escola.</span></div>`;
    return FD.map(post).join('');
  }
  const sig = () => FD === null ? 'null' : FD.map(p => p.id + ':' + p.likes + ':' + p.comments + ':' + (p.liked ? 1 : 0) + ':' + (EXP[p.id] ? 1 : 0)).join('|') + '#' + Object.keys(OPEN).filter(k => OPEN[k]).join(',');
  const paint = (force) => {
    const l = document.getElementById('fdl'); if (!l) return;
    const s = sig(); if (!force && l.dataset.sig === s && l.children.length) return;
    const st = l.closest('#app') ? l.closest('#app').scrollTop : 0, sy = window.scrollY;
    l.innerHTML = list(); l.dataset.sig = s;
    Object.keys(OPEN).forEach(id => OPEN[id] && cPaint(+id));
    const a = l.closest('#app'); if (a) a.scrollTop = st; if (window.scrollY !== sy) window.scrollTo(0, sy);
  };

  window.feedView = function () {
    if (!FL && (FD === null || Date.now() - FT > 30000)) load();
    const n = (ME.name || '').split(' ')[0];
    return `<div class="fd"><h2 class="fd-t">Feed</h2>${rail()}
 ${can() ? `<section class="fd-n"><div class="fd-nr">${av(ME.id, ME.name)}<textarea id="fdt" rows="1" maxlength="1000" placeholder="Em que estás a pensar, ${esc(n)}?" oninput="PRO_fdIn(this)"></textarea></div><div class="fd-nb" id="fdnb" hidden><small id="fdct">0/1000</small><button type="button" class="fd-pb" id="fdpb" onclick="PRO_fdPost()" disabled>${svg(I.send, 16)}Publicar</button></div></section>` : '<p class="warn">Estás castigado: não podes publicar.</p>'}
 <div id="fdl" data-sig="${sig()}">${list()}</div></div>`;
  };

  async function load() {
    FL = true;
    try { FD = await api('GET', '/feed'); } catch (e) { FD = FD || []; }
    FL = false; FT = Date.now(); paint();
  }

  window.PRO_fdIn = t => {
    t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 220) + 'px';
    const v = t.value.trim(), nb = document.getElementById('fdnb'); if (nb) nb.hidden = !t.value.length;
    const c = document.getElementById('fdct'); if (c) c.textContent = t.value.length + '/1000';
    const b = document.getElementById('fdpb'); if (b) b.disabled = !v;
  };
  window.PRO_fdPost = async () => {
    const t = document.getElementById('fdt'), b = document.getElementById('fdpb'); if (!t || !t.value.trim()) return;
    b.disabled = true;
    try { await api('POST', '/feed', { body: t.value }); t.value = ''; PRO_fdIn(t); t.blur(); FD = await api('GET', '/feed'); paint(); toast('Publicado'); }
    catch (e) { toast(e.message); b.disabled = false; }
  };
  window.PRO_fdExp = id => { EXP[id] = 1; const p = FD && FD.find(x => x.id === id), el = document.getElementById('fp' + id); if (p && el) { el.querySelector('.fd-b').innerHTML = body(p.body); } };
  window.PRO_fdLike = async id => {
    const p = FD && FD.find(x => x.id === id); if (!p) return;
    p.liked = !p.liked; p.likes += p.liked ? 1 : -1; patch(p);
    try { const r = await api('POST', '/feed/' + id + '/like'); p.liked = r.liked; p.likes = r.likes; patch(p); }
    catch (e) { p.liked = !p.liked; p.likes += p.liked ? 1 : -1; patch(p); toast(e.message); }
  };
  function patch(p) {
    const el = document.getElementById('fp' + p.id); if (!el) return;
    el.querySelector('.fd-lc').innerHTML = p.likes ? svg(I.like, 13, 2) + ' ' + p.likes : '';
    el.querySelector('.fd-cc').textContent = p.comments ? p.comments + (p.comments === 1 ? ' comentário' : ' comentários') : '';
    el.querySelector('.fd-a button').classList.toggle('on', !!p.liked);
  }
  window.PRO_fdMenu = id => {
    mbox.innerHTML = `<div class="shx"><div class="grip"></div><h3 class="om-t">Publicação</h3><button type="button" class="act" onclick="PRO_fdDel(${id})">${svg(I.trash, 22)}<span>Apagar publicação</span></button></div>`;
    modal.classList.add('on');
  };
  window.PRO_fdDel = async id => {
    modal.classList.remove('on'); if (!confirm('Apagar esta publicação?')) return;
    try { await api('DELETE', '/feed/' + id); FD = (FD || []).filter(x => x.id !== id); paint(); } catch (e) { toast(e.message); }
  };

  /* ---------- comentários ---------- */
  async function cPaint(id) {
    const box = document.getElementById('fc' + id); if (!box) return;
    const l = CM[id];
    box.innerHTML = (l === undefined ? '<p class="fd-ld">A carregar…</p>' : l.map(c => `<div class="fd-ci">${av(c.user_id, c.name)}<div><div class="fd-bb"><b>${esc(c.name)}</b><span>${body(c.body)}</span></div><small>${fago(c.created_at)}${c.user_id === ME.id || ['admin', 'mod'].includes(ME.role) ? ` · <button type="button" onclick="PRO_fdCDel(${c.id},${id})">Apagar</button>` : ''}</small></div></div>`).join('')) +
      (can() ? `<div class="fd-ni">${av(ME.id, ME.name)}<input id="fci${id}" maxlength="400" placeholder="Escreve um comentário…" autocomplete="off" onkeydown="if(event.key==='Enter')PRO_fdCSend(${id})"><button type="button" onclick="PRO_fdCSend(${id})" aria-label="Enviar comentário">${svg(I.send, 18)}</button></div>` : '');
  }
  window.PRO_fdCom = async id => {
    OPEN[id] = !OPEN[id]; const box = document.getElementById('fc' + id); if (!box) return;
    box.hidden = !OPEN[id]; if (!OPEN[id]) return;
    cPaint(id); try { CM[id] = await api('GET', '/feed/' + id + '/comments'); } catch (e) { CM[id] = []; }
    cPaint(id); const i = document.getElementById('fci' + id); if (i) i.focus();
  };
  window.PRO_fdCSend = async id => {
    const i = document.getElementById('fci' + id); if (!i || !i.value.trim()) return;
    const v = i.value; i.disabled = true;
    try { const r = await api('POST', '/feed/' + id + '/comments', { body: v }); CM[id] = await api('GET', '/feed/' + id + '/comments'); const p = FD.find(x => x.id === id); if (p) { p.comments = r.comments; patch(p); } cPaint(id); const n = document.getElementById('fci' + id); if (n) n.focus(); }
    catch (e) { toast(e.message); i.disabled = false; }
  };
  window.PRO_fdCDel = async (cid, id) => {
    try { const r = await api('DELETE', '/feed/comments/' + cid); CM[id] = (CM[id] || []).filter(c => c.id !== cid); const p = FD.find(x => x.id === id); if (p) { p.comments = r.comments; patch(p); } cPaint(id); } catch (e) { toast(e.message); }
  };

  /* ---------- tempo real + faixa na lista de conversas ---------- */
  let hooked = null;
  function hook() {
    if (typeof SOCK === 'undefined' || !SOCK || hooked === SOCK) return; hooked = SOCK;
    SOCK.on('feedup', async () => { if (FD === null) return; try { FD = await api('GET', '/feed'); } catch (e) { return; } if (V === 'feed') { const t = document.getElementById('fdt'); if (!t || document.activeElement !== t || !t.value) paint(); } });
    SOCK.on('feedlike', p => { const x = FD && FD.find(y => y.id === p.id); if (x) { x.likes = p.likes; patch(x); } });
    SOCK.on('feedcom', async p => { const x = FD && FD.find(y => y.id === p.id); if (!x) return; x.comments = p.comments; patch(x); if (OPEN[p.id]) { try { CM[p.id] = await api('GET', '/feed/' + p.id + '/comments'); cPaint(p.id); } catch (e) { } } });
  }
  function chatRail() {
    if (typeof ME === 'undefined' || !ME || V !== 'chat' || C !== null) return;
    const a = document.getElementById('app'); if (!a || a.querySelector('.strail')) return;
    const h = a.querySelector('h2'); if (!h) return;
    (h.parentElement && h.parentElement !== a ? h.parentElement : h).insertAdjacentHTML('afterend', rail());
  }
  let q = 0;
  new MutationObserver(() => { if (q) return; q = requestAnimationFrame(() => { q = 0; hook(); chatRail(); }); }).observe(document.getElementById('app'), { childList: true });
  hook(); chatRail();
})();
