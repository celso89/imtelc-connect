// IMTELC Connect: Configurações (no lugar do Perfil) — conta, privacidade, conversas, notificações, mensagens temporárias, dados e ajuda
(function () {
  const $$ = id => document.getElementById(id);
  const LS = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const LSset = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const LSdel = k => { try { localStorage.removeItem(k); } catch (e) {} };
  const D = { receipts: true, online: true, photo: 'todos', status: 'todos', dm_from: 'todos', n_dm: true, n_grp: true, n_chat: true, n_mn: true, n_rx: true, n_fr: true, n_staff: true, ttl: 0 };
  let SETS = { ...D }, loaded = false, loading = false, SS = 'home', BL = [], PUSHON = null;
  window.IS_RR = true;
  const ME_ = () => typeof ME !== 'undefined' && ME;

  // ---------- ícones ----------
  const ICN = {
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 20a2 2 0 004 0"/>',
    timer: '<circle cx="12" cy="13" r="7"/><path d="M12 9v4l3 2M9 3h6"/>',
    db: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1-1.5 2M12 17h.01"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    school: '<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6"/>',
    share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6"/>',
    out: '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>',
    text: '<path d="M4 7V5h16v2M9 19h6M12 5v14"/>',
    palette: '<path d="M12 3a9 9 0 100 18c1.5 0 2-1 1.5-2s0-2 1.5-2h2a3 3 0 003-3c0-5-4-11-8-11z"/><path d="M8 11h.01M12 8h.01M16 10h.01"/>',
    send: '<path d="M3 20l18-8L3 4v6l11 2-11 2z"/>',
    block: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 5a3 3 0 010 6M18 14c2 .6 3 2.5 3 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
    zap: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'
  };
  const I = n => SVG(ICN[n], 20);

  // ---------- estilos ----------
  const css = document.createElement('style');
  css.textContent = `#theme-card{display:none!important}
.shd{display:flex;align-items:center;gap:6px;margin:4px 0 14px}.shd h2{font-size:26px;flex:1}.sbk{background:none;border:0;color:var(--t);font-size:32px;line-height:1;padding:0 8px 0 0;cursor:pointer}
.stl{font:700 11.5px var(--mono);color:var(--m);text-transform:uppercase;letter-spacing:.07em;margin:20px 6px 8px}
.sg{background:var(--card);border:1px solid var(--l);border-radius:16px;overflow:hidden;margin:0 0 6px;box-shadow:var(--sh)}
.sr{display:flex;align-items:center;gap:14px;padding:13px 14px;border:0;border-bottom:1px solid var(--l);background:none;width:100%;text-align:left;color:var(--t);cursor:pointer;font:inherit}
.sr:last-child{border-bottom:0}.sr:active{background:color-mix(in srgb,var(--v2) 8%,transparent)}
.sr .ic{width:38px;height:38px;border-radius:11px;background:color-mix(in srgb,var(--v2) 12%,transparent);color:var(--v2);display:grid;place-items:center;flex:none}.sr .ic svg{display:block}
.sr .tx{flex:1;min-width:0}.sr .tx b{display:block;font-weight:600}.sr .tx small{display:block;color:var(--m);font-size:13px;line-height:1.35;margin-top:1px}
.sr .val{color:var(--m);font-size:14px;white-space:nowrap}
.sr.red,.sr.red .tx b{color:var(--red,#d6264d)}.sr.red .ic{background:color-mix(in srgb,var(--red,#d6264d) 13%,transparent);color:var(--red,#d6264d)}
.sr.info{cursor:default}.sr.info:active{background:none}
.sw{position:relative;width:46px;height:27px;border-radius:99px;background:var(--l);flex:none;transition:background .2s}.sw:after{content:"";position:absolute;top:3px;left:3px;width:21px;height:21px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0005;transition:left .2s}.sw.on{background:var(--v2)}.sw.on:after{left:22px}
.scard{padding:16px 14px}.scard .av{width:64px;height:64px;font-size:26px}
.snote{color:var(--m);font-size:13px;line-height:1.45;margin:6px 8px 0}
.sdlg input{margin:4px 0 10px}
.noanim *{animation:none!important;transition:none!important}.cb .bb{font-size:var(--bfs,15.5px)}`;
  document.head.appendChild(css);

  // ---------- preferências do dispositivo ----------
  const FS = { s: '14px', m: '15.5px', l: '18px' };
  function applyTheme(t) {
    const r = document.documentElement;
    if (t === 'light' || t === 'dark') { r.setAttribute('data-theme', t); r.style.colorScheme = t; } else { r.removeAttribute('data-theme'); r.style.colorScheme = ''; }
    const m = document.querySelector('meta[name="color-scheme"]'); if (m) m.content = t === 'auto' ? 'light dark' : t; LSset('theme', t);
  }
  function applyLocal() { document.documentElement.style.setProperty('--bfs', FS[LS('is_fs', 'm')] || FS.m); document.documentElement.classList.toggle('noanim', LS('is_anim', '0') === '1'); }
  applyLocal();
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'cm' && LS('is_enter', '1') === '0') { e.preventDefault(); e.stopPropagation(); } }, true);

  // ---------- definições no servidor ----------
  async function loadSettings() {
    if (loading) return; loading = true;
    try { SETS = { ...D, ...(await api('GET', '/settings')) }; window.IS_RR = SETS.receipts !== false; loaded = true; } catch (e) {}
    try { BL = await api('GET', '/blocks'); } catch (e) {}
    loading = false; if (V === 'perfil') render();
  }
  async function save(obj) {
    const old = { ...SETS }; Object.assign(SETS, obj); window.IS_RR = SETS.receipts !== false; render();
    try { SETS = { ...D, ...(await api('PUT', '/settings', obj)) }; window.IS_RR = SETS.receipts !== false; }
    catch (e) { SETS = old; window.IS_RR = SETS.receipts !== false; toast(e.message); }
    render();
  }
  async function refreshBlocks() { try { BL = await api('GET', '/blocks'); if (V === 'perfil' && (SS === 'bloq' || SS === 'priv')) render(); } catch (e) {} }

  // ---------- blocos de interface ----------
  const chev = '<span class="val">›</span>', sw = on => `<span class="sw${on ? ' on' : ''}"></span>`;
  const row = (ic, t, sub, right, on, cls = '') => `<button class="sr ${cls}" onclick="${on}"><span class="ic">${I(ic)}</span><span class="tx"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span>${right || ''}</button>`;
  const infoRow = (ic, t, v) => `<div class="sr info"><span class="ic">${I(ic)}</span><span class="tx"><b>${t}</b></span><span class="val">${v}</span></div>`;
  const grp = (...r) => `<div class="sg">${r.join('')}</div>`, stl = t => `<div class="stl">${t}</div>`;
  const head = (t, back) => `<div class="shd">${back ? `<button class="sbk" onclick="IS_set('${back}')" aria-label="Voltar">‹</button>` : ''}<h2>${t}</h2></div>`;
  const tog = (ic, t, sub, key) => row(ic, t, sub, sw(SETS[key]), `IS_tog('${key}')`);
  const ltog = (ic, t, sub, key, def) => row(ic, t, sub, sw(LS(key, def) === '1'), `IS_ltog('${key}','${def}')`);

  const PICK = {
    photo: ['Quem pode ver a minha foto', [['todos', 'Todos'], ['amigos', 'Os meus amigos'], ['ninguem', 'Ninguém']]],
    status: ['Quem pode ver os meus estados', [['todos', 'Todos'], ['amigos', 'Os meus amigos'], ['ninguem', 'Ninguém']]],
    dm_from: ['Quem me pode enviar mensagens', [['todos', 'Todos'], ['amigos', 'Só os meus amigos']]],
    ttl: ['Duração padrão', [[0, 'Desligado'], [300, '5 minutos'], [3600, '1 hora'], [86400, '24 horas'], [604800, '7 dias']]],
    theme: ['Tema', [['auto', 'Automático (como o telemóvel)'], ['light', 'Claro'], ['dark', 'Escuro']]],
    fs: ['Tamanho da letra', [['s', 'Pequena'], ['m', 'Média'], ['l', 'Grande']]]
  };
  const curOf = k => k === 'theme' ? LS('theme', 'auto') : k === 'fs' ? LS('is_fs', 'm') : SETS[k];
  const labelOf = k => { const c = curOf(k), o = PICK[k][1].find(x => String(x[0]) === String(c)); return o ? o[1].replace(' (como o telemóvel)', '') : ''; };
  window.IS_pick = k => {
    const [t, o] = PICK[k], c = String(curOf(k));
    mbox.innerHTML = `<div class="shx"><div class="grip"></div><h3 style="margin:2px 4px 6px">${t}</h3>${o.map(([v, l]) => `<button class="act" onclick="IS_pickSet('${k}','${v}')"><span style="flex:1">${l}</span>${String(v) === c ? ico('check', 20) : ''}</button>`).join('')}</div>`;
    modal.classList.add('on');
  };
  window.IS_pickSet = (k, v) => {
    modal.classList.remove('on');
    if (k === 'theme') { applyTheme(v); render(); } else if (k === 'fs') { LSset('is_fs', v); applyLocal(); render(); } else save({ [k]: k === 'ttl' ? +v : v });
  };
  window.IS_tog = k => save({ [k]: !SETS[k] });
  window.IS_ltog = (k, def) => { LSset(k, LS(k, def) === '1' ? '0' : '1'); applyLocal(); render(); };
  window.IS_set = s => { SS = s; if (s === 'notif') pushState(); if (s === 'priv' || s === 'bloq') refreshBlocks(); render(); window.scrollTo(0, 0); };

  // ---------- ecrãs ----------
  const roleLab = () => ME.owner ? 'Fundador' : ME.role === 'admin' ? 'Administrador' : ME.role === 'direcao' ? 'Direção IMTELC' : ME.role === 'mod' ? 'Moderador' : 'Aluno · ' + ME.classe + 'ª classe';
  const ttlLab = () => (TTLS.find(x => x[0] === SETS.ttl) || [0, 'Desligado'])[1];
  const S = {};
  S.home = () => {
    const u = { ...ME, ...(USERS.find(x => x.id === ME.id) || {}) }, staff = ['direcao', 'admin'].includes(ME.role);
    return `<div class="shd"><h2>Configurações</h2></div>
<div class="sg"><button class="sr scard" onclick="IS_set('perfil')">${avatar({ ...u, id: 0 })}<span class="tx"><b style="font-size:18px">${esc(u.name)}</b><small>${esc(u.bio || 'Toca para editar o perfil')}</small><small>@${esc(ME.username)} · ${esc(roleLab())}</small></span>${chev}</button></div>
${grp(row('user', 'Conta', 'Perfil, palavra-passe, apagar conta', chev, "IS_set('conta')"), row('lock', 'Privacidade', 'Recibos de leitura, foto, estados, bloqueados', chev, "IS_set('priv')"), row('chat', 'Conversas', 'Tema, fundo, tamanho da letra', chev, "IS_set('conv')"), row('bell', 'Notificações', 'Mensagens, grupos, menções', chev, "IS_set('notif')"), row('timer', 'Mensagens temporárias', 'Duração padrão: ' + ttlLab(), chev, "IS_set('temp')"), row('db', 'Armazenamento e dados', 'Cache e espaço usado', chev, "IS_set('dados')"))}
${staff ? stl('Gestão') + grp(row('school', 'Painel da Direção', 'Alunos, classes e comunicados', chev, 'IS_open&&IS_open()'), ME.role === 'admin' ? row('shield', 'Administração', 'Utilizadores, denúncias e ajustes', chev, 'IS_adminOpen&&IS_adminOpen()') : '') : ''}
${stl('Mais')}${grp(row('users', 'Convidar amigos', 'Partilha o IMTELC Connect', chev, 'share()'), row('help', 'Ajuda e informações', 'Regras, contactos e sobre a app', chev, "IS_set('ajuda')"))}
${grp(row('out', 'Terminar sessão', '', '', 'logout()', 'red'))}<p class="snote" style="text-align:center">IMTELC Connect · versão 2.0</p>`;
  };
  S.perfil = () => `<div class="row" style="margin-bottom:10px"><button class="b s sm" onclick="IS_set('home')">‹ Configurações</button></div>` + _pv(ME.id);
  S.conta = () => head('Conta', 'home') + grp(row('user', 'Editar perfil', 'Nome, descrição, foto, classe', chev, "IS_set('perfil')")) + stl('Dados') +
    grp(infoRow('info', 'Utilizador', '@' + esc(ME.username)), infoRow('shield', 'Função', esc(roleLab()))) + stl('Segurança') +
    grp(row('key', 'Alterar palavra-passe', 'Usa 6 ou mais caracteres', chev, 'IS_pwForm()')) + stl('Zona de perigo') +
    (ME.owner ? '<p class="snote">O fundador não pode apagar a conta por aqui.</p>' : grp(row('trash', 'Apagar a minha conta', 'Apaga o teu perfil e dados. Não dá para desfazer', '', 'IS_delForm()', 'red')));
  S.priv = () => head('Privacidade', 'home') + stl('Mensagens') +
    grp(tog('eye', 'Recibos de leitura', 'Se desligares, não envias nem vês os vistos azuis nas conversas privadas', 'receipts'),
      row('send', 'Quem me pode enviar mensagens', 'Direção e moderadores podem sempre escrever', `<span class="val">${labelOf('dm_from')} ›</span>`, "IS_pick('dm_from')")) +
    stl('Perfil') + grp(tog('zap', 'Mostrar quando estou online', 'Se desligares, não apareces como online na lista de membros', 'online'),
      row('img', 'Foto de perfil', 'Quem pode ver a tua foto', `<span class="val">${labelOf('photo')} ›</span>`, "IS_pick('photo')"),
      row('sun', 'Estados', 'Quem pode ver os teus estados', `<span class="val">${labelOf('status')} ›</span>`, "IS_pick('status')")) +
    stl('Bloqueios') + grp(row('block', 'Contactos bloqueados', BL.length ? BL.length + (BL.length === 1 ? ' contacto' : ' contactos') : 'Ninguém bloqueado', chev, "IS_set('bloq')"));
  S.bloq = () => head('Bloqueados', 'priv') + (BL.length ? grp(...BL.map(b => `<div class="sr info">${avatar({ ...b, id: 0 })}<span class="tx"><b>${esc(b.name)}</b></span><button class="b s sm" onclick="IS_unblock(${b.id})">Desbloquear</button></div>`)) :
    '<p class="em" style="margin-top:30px">Não bloqueaste ninguém.<br>Para bloquear, abre o perfil da pessoa.</p>') + '<p class="snote">Pessoas bloqueadas não te podem enviar mensagens nem ver os teus estados e a tua foto.</p>';
  S.conv = () => head('Conversas', 'home') + stl('Aspeto') +
    grp(row('palette', 'Tema', 'Claro, escuro ou automático', `<span class="val">${labelOf('theme')} ›</span>`, "IS_pick('theme')"),
      row('img', 'Fundo das conversas', 'Cores, degradês ou uma foto', chev, "window.IS_wpOpen?IS_wpOpen('all'):toast('Indisponível')"),
      row('text', 'Tamanho da letra', 'Nas mensagens', `<span class="val">${labelOf('fs')} ›</span>`, "IS_pick('fs')")) +
    stl('Teclado') + grp(ltog('send', 'Enter envia a mensagem', 'Se desligares, o Enter muda de linha e envias com o botão', 'is_enter', '1')) +
    stl('Acessibilidade') + grp(ltog('zap', 'Reduzir animações', 'Menos movimento no ecrã', 'is_anim', '0'));
  S.notif = () => head('Notificações', 'home') + stl('Neste dispositivo') +
    grp(PUSHON === 'x' ? infoRow('bell', 'Notificações push', 'Indisponível') : row('bell', 'Receber notificações', PUSHON === null ? 'A verificar…' : 'Aviso mesmo com a app fechada', sw(PUSHON === true), 'IS_pushTog()')) +
    stl('Avisar-me de') + grp(tog('chat', 'Mensagens privadas', '', 'n_dm'), tog('users', 'Grupos', '', 'n_grp'), tog('chat', 'Chat colectivo', '', 'n_chat'), tog('users', 'Menções (@)', 'Quando alguém te menciona ou usa @todos', 'n_mn'),
      tog('sun', 'Reações', 'Às tuas mensagens e estados', 'n_rx'), tog('user', 'Pedidos de amizade', '', 'n_fr'), tog('school', 'Comunicados e atividades', 'Da direção da escola', 'n_staff')) +
    '<p class="snote">As notificações precisam de permissão do telemóvel. Se as bloqueaste, ativa-as nas definições do navegador ou da app.</p>';
  S.temp = () => head('Mensagens temporárias', 'home') +
    `<div class="card" style="text-align:center"><div style="color:var(--v2);display:grid;place-items:center;margin-bottom:6px">${SVG(ICN.timer, 40)}</div><b>As mensagens apagam-se sozinhas</b><p class="snote" style="margin-top:6px">Define uma duração para as novas conversas privadas. As mensagens desaparecem para todos depois desse tempo.</p></div>` +
    stl('Duração padrão') + grp(...PICK.ttl[1].map(([v, l]) => `<button class="sr" onclick="IS_pickSet('ttl','${v}')"><span class="tx"><b>${l}</b></span>${SETS.ttl === v ? `<span style="color:var(--v2)">${ico('check', 22)}</span>` : ''}</button>`)) +
    '<p class="snote">Aplica-se só a conversas privadas novas, sem mensagens. Para uma conversa que já existe, abre-a e toca em ⋮. Não muda as mensagens já enviadas.</p>';
  const sizeOf = () => { let n = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += (k.length + (localStorage.getItem(k) || '').length) * 2; } } catch (e) {} return n; };
  const fmtB = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  S.dados = () => { const wp = (LS('wp', '') || '').length * 2, hid = (() => { try { return JSON.parse(LS('hid', '[]')).length; } catch (e) { return 0; } })(); return head('Armazenamento e dados', 'home') + stl('Neste dispositivo') +
    grp(infoRow('db', 'Espaço usado', fmtB(sizeOf())), infoRow('img', 'Fundos de conversa', fmtB(wp)), infoRow('eye', 'Mensagens ocultas ("apagar para mim")', String(hid))) + stl('Gerir') +
    grp(row('trash', 'Limpar a cache da app', 'Liberta espaço; a app volta a carregar tudo', chev, 'IS_clearCache()'), row('eye', 'Mostrar mensagens ocultas', 'Volta a mostrar o que apagaste só para ti', chev, 'IS_unhide()'), row('zap', 'Repor as definições deste dispositivo', 'Tema, fundo, letra e teclado', chev, 'IS_resetLocal()', 'red')) +
    '<p class="snote">As tuas mensagens ficam no servidor. Limpar a cache não apaga conversas.</p>'; };
  S.ajuda = () => head('Ajuda e informações', 'home') + grp(row('school', 'Falar com a direção', 'Contactos da escola', chev, 'IS_help()'), row('flag', 'Reportar um problema', 'Fala com o administrador', chev, 'IS_bug()'), row('shield', 'Regras da comunidade', 'Como usar o IMTELC Connect', chev, 'IS_rules()'), row('info', 'Sobre o IMTELC Connect', 'Versão 2.0', chev, 'IS_about()'));
  const screen = () => (S[SS] || S.home)();

  // ---------- janelas ----------
  const sheet = h => { mbox.innerHTML = `<div class="shx"><div class="grip"></div>${h}</div>`; modal.classList.add('on'); };
  window.IS_pwForm = () => sheet(`<h3 style="margin:2px 4px 8px">Alterar palavra-passe</h3><div class="sdlg"><label>Palavra-passe atual</label><input id="pw0" type="password" autocomplete="current-password"><label>Nova palavra-passe</label><input id="pw1" type="password" autocomplete="new-password"><label>Repetir a nova</label><input id="pw2" type="password" autocomplete="new-password"><p id="pwe" class="warn"></p><button class="b" style="width:100%" onclick="IS_pwSave()">Guardar</button></div>`);
  window.IS_pwSave = async () => {
    const e = $$('pwe'), a = $$('pw0').value, b = $$('pw1').value; if (b.length < 6) return e.textContent = 'A nova palavra-passe deve ter 6 ou mais caracteres.'; if (b !== $$('pw2').value) return e.textContent = 'As palavras-passe novas não são iguais.';
    try { await api('PUT', '/password', { old: a, new: b }); modal.classList.remove('on'); toast('Palavra-passe alterada ✓'); } catch (x) { e.textContent = x.message; }
  };
  window.IS_delForm = () => sheet(`<h3 style="margin:2px 4px 6px;color:var(--red,#d6264d)">Apagar a minha conta</h3><p class="snote" style="margin:0 4px 10px">Isto apaga o teu perfil e deixa de ser possível entrar. Não dá para desfazer. Escreve a tua palavra-passe para confirmar.</p><div class="sdlg"><input id="dp0" type="password" autocomplete="current-password" placeholder="Palavra-passe"><p id="dpe" class="warn"></p><button class="b r" style="width:100%" onclick="IS_delGo()">Apagar para sempre</button></div>`);
  window.IS_delGo = async () => { try { await api('DELETE', '/me', { password: $$('dp0').value }); modal.classList.remove('on'); logout('Conta apagada.'); } catch (x) { $$('dpe').textContent = x.message; } };
  window.IS_unblock = async id => { try { await api('DELETE', '/block/' + id); BL = BL.filter(b => b.id !== id); toast('Desbloqueado'); render(); } catch (e) { toast(e.message); } };
  window.IS_blockTog = async id => {
    const bl = BL.some(b => b.id === id);
    try { if (bl) { await api('DELETE', '/block/' + id); BL = BL.filter(b => b.id !== id); toast('Desbloqueado'); } else { if (!confirm('Bloquear esta pessoa? Ela deixa de te poder escrever e de ver os teus estados e foto.')) return; await api('POST', '/block/' + id); await refreshBlocks(); toast('Bloqueado'); } modal.classList.remove('on'); render(); } catch (e) { toast(e.message); }
  };
  const REASONS = ['Spam ou publicidade', 'Assédio ou bullying', 'Conteúdo impróprio', 'Fingir ser outra pessoa', 'Outro motivo'];
  window.IS_report = (uid, kind, mid) => {
    let sn = ''; if (mid) { const m = itemsAll().find(x => +x.id === +mid); sn = m ? String(m.body).slice(0, 200) : ''; }
    window.__rp = { uid, kind: kind || '', mid: mid || 0, sn };
    sheet(`<h3 style="margin:2px 4px 6px">Denunciar</h3><p class="snote" style="margin:0 4px 6px">Escolhe o motivo. A direção vai analisar.</p>${REASONS.map((r, i) => `<button class="act" onclick="IS_reportSend(${i})"><span>${r}</span></button>`).join('')}`);
  };
  window.IS_reportSend = async i => { const r = window.__rp; modal.classList.remove('on'); try { await api('POST', '/report', { target_id: r.uid, kind: r.kind, msg_id: r.mid, snippet: r.sn, reason: REASONS[i] }); toast('Denúncia enviada. Obrigado.'); } catch (e) { toast(e.message); } };
  window.IS_clearCache = async () => { try { if (window.caches) await Promise.all((await caches.keys()).map(k => caches.delete(k))); toast('Cache limpa ✓'); } catch (e) { toast('Não foi possível limpar.'); } };
  window.IS_unhide = () => { LSdel('hid'); try { HID = []; } catch (e) {} toast('Mensagens voltaram a aparecer'); render(); };
  window.IS_resetLocal = () => { if (!confirm('Repor tema, fundo, letra e teclado deste dispositivo?')) return; ['theme', 'wp', 'is_fs', 'is_enter', 'is_anim'].forEach(LSdel); applyTheme('auto'); applyLocal(); toast('Definições repostas'); render(); };
  window.IS_help = () => { const l = USERS.filter(u => ['direcao', 'admin'].includes(u.role) && u.id !== ME.id); sheet(`<h3 style="margin:2px 4px 8px">Falar com a direção</h3>${l.map(u => `<div class="fr" onclick="modal.classList.remove('on');openChat(${u.id})">${avatar({ ...u, id: 0 })}<div class="cx"><b>${esc(u.name)}</b><div class="pv">${esc(u.role === 'admin' ? 'Administrador' : ((u.estados || [])[1] || 'Direção IMTELC'))}</div></div></div>`).join('') || '<p class="em">Ainda não há contactos da direção.</p>'}`); };
  window.IS_bug = () => { const a = USERS.find(u => u.owner) || USERS.find(u => u.role === 'admin' && u.id !== ME.id); if (!a) return toast('Sem administrador disponível.'); openChat(a.id); setTimeout(() => { const i = $$('cm'); if (i) { i.value = 'Problema na app: '; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); } }, 80); };
  window.IS_rules = () => sheet(`<h3 style="margin:2px 4px 8px">Regras da comunidade</h3><div class="snote" style="font-size:14.5px;color:var(--t);margin:0 6px 8px"><p>• Respeita todos. Sem insultos, bullying ou assédio.</p><p>• Não faças spam nem publicidade.</p><p>• Não partilhes dados pessoais de outras pessoas.</p><p>• Conteúdo impróprio é proibido.</p><p>• A direção pode avisar, castigar, suspender ou banir contas que não cumpram estas regras.</p></div>`);
  window.IS_about = () => sheet(`<div style="text-align:center;padding:6px 0 10px"><img src="/img/logo-grande.png" alt="" style="width:84px;border-radius:14px"><h3 style="margin-top:8px">IMTELC Connect</h3><p class="snote">Versão 2.0<br>A rede dos alunos do IMTELC: conversas, grupos, estados e eventos.</p></div>`);

  // ---------- notificações push neste dispositivo ----------
  const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  async function pushSub() {
    const reg = await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready;
    const { key } = await (await fetch('/api/push/key')).json(); if (!key) throw new Error('As notificações não estão ativas no servidor.');
    const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
    await api('POST', '/push/subscribe', JSON.parse(JSON.stringify(sub)));
  }
  async function pushState() {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) PUSHON = 'x';
      else { const reg = await navigator.serviceWorker.getRegistration(), sub = reg && await reg.pushManager.getSubscription(); PUSHON = !!sub && Notification.permission === 'granted' && LS('pushoff', '0') !== '1'; }
    } catch (e) { PUSHON = false; }
    if (V === 'perfil' && SS === 'notif') render();
  }
  window.IS_pushTog = async () => {
    try {
      if (PUSHON) { LSset('pushoff', '1'); const reg = await navigator.serviceWorker.getRegistration(), sub = reg && await reg.pushManager.getSubscription(); if (sub) { await api('POST', '/push/unsubscribe', { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); } PUSHON = false; toast('Notificações desligadas neste dispositivo'); }
      else { if (await Notification.requestPermission() !== 'granted') return toast('Permissão negada. Ativa-a nas definições do telemóvel.'); LSdel('pushoff'); await pushSub(); PUSHON = true; toast('Notificações ativadas ✓'); }
    } catch (e) { toast(e.message || 'Erro'); }
    render();
  };

  // ---------- ligação ao resto da app ----------
  let _pv; try { _pv = profView; } catch (e) {}
  try {
    profView = function (id) {
      if (!id || id === ME.id) return screen();
      return _pv.apply(this, arguments) + `<div class="card"><h3>Segurança</h3><div class="row"><button class="b s sm" onclick="IS_blockTog(${id})">${BL.some(b => b.id === id) ? 'Desbloquear' : '🚫 Bloquear'}</button><button class="b s sm" onclick="IS_report(${id})">⚑ Denunciar</button></div></div>`;
    };
  } catch (e) {}
  try { const _go = go; go = function (k, id) { if (k === 'perfil' && (!id || id === ME.id)) SS = 'home'; if (k === 'admin' && window.IS_adminOpen) { IS_adminOpen(); return; } return _go.apply(this, arguments); }; } catch (e) {}
  try {
    const _ip = window.IS_person;
    if (_ip) window.IS_person = function (id) { _ip.apply(this, arguments); try { if (id === ME.id) return; const sh = mbox.querySelector('.shx'); if (!sh) return; const a = (on, ic, t, c = '') => `<button class="act ${c}" onclick="${on}">${I(ic)}<span>${t}</span></button>`; sh.insertAdjacentHTML('beforeend', a(`IS_blockTog(${id})`, 'block', BL.some(b => b.id === id) ? 'Desbloquear' : 'Bloquear') + a(`IS_report(${id})`, 'flag', 'Denunciar', 'red')); } catch (e) {} };
  } catch (e) {}
  try {
    const _mm = msgMenu;
    msgMenu = function (id) {
      _mm.apply(this, arguments);
      try {
        if (!modal.classList.contains('on')) return; const m = itemsAll().find(x => +x.id === +id), sh = mbox.querySelector('.shx'); if (!m || m.uid === ME.id || !sh || sh.querySelector('.rp-act')) return;
        const k = C === 'g' ? 'msg' : (typeof isGr === 'function' && isGr()) ? 'grp' : 'dm';
        sh.insertAdjacentHTML('beforeend', `<button class="act red rp-act" onclick="IS_report(${m.uid},'${k}',${m.id})">${I('flag')}<span>Denunciar mensagem</span></button>`);
      } catch (e) {}
    };
  } catch (e) {}
  // duração padrão das mensagens temporárias em conversas novas
  try {
    const _oc = openChat;
    openChat = function (c) { const r = _oc.apply(this, arguments); try { if (typeof c === 'number' && SETS.ttl > 0) ttlDefault(c); } catch (e) {} return r; };
  } catch (e) {}
  async function ttlDefault(c) {
    let done = []; try { done = JSON.parse(LS('ttl_done', '[]')); } catch (e) {} if (done.includes(c)) return;
    done.push(c); LSset('ttl_done', JSON.stringify(done)); if (DMS.some(d => d.from_id === c || d.to_id === c)) return; // só conversas novas
    try { const t = await api('GET', '/timer/' + c); if (!t.secs) { await api('PUT', '/timer/' + c, { secs: SETS.ttl }); TTL['d' + c] = SETS.ttl; sv('ttl', TTL); if (V === 'chat' && C === c) render(); } } catch (e) {}
  }

  // ---------- separador "Config." na barra de baixo ----------
  function navFix() {
    const b = document.querySelector('#nav button[onclick="go(\'perfil\')"]'); if (!b || b.dataset.cfg) return; b.dataset.cfg = '1';
    const s = b.querySelector('svg'); if (s) s.innerHTML = ICN.gear; [...b.childNodes].forEach(n => { if (n.nodeType === 3) n.textContent = 'Config.'; });
  }
  let raf = 0; const tick = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; try { navFix(); } catch (e) {} ob.takeRecords(); }); };
  const ob = new MutationObserver(tick); ob.observe($$('nav'), { childList: true }); tick();
  setInterval(() => { if (ME_() && T && !loaded && !loading) loadSettings(); if (!ME_()) { loaded = false; SS = 'home'; } }, 1500);
  // outros ecrãs podem atualizar as definições (ex.: outro dispositivo)
  let hooked = null; setInterval(() => { if (typeof SOCK === 'undefined' || !SOCK || SOCK === hooked) return; hooked = SOCK; SOCK.on('connect', () => { loaded = false; }); }, 1500);
})();
