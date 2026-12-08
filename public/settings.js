// IMTELC Connect: Configurações (no lugar do Perfil) — conta, conversas, notificações, dados e ajuda
(function () {
  const $$ = id => document.getElementById(id);
  const LS = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const LSset = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const LSdel = k => { try { localStorage.removeItem(k); } catch (e) {} };
  let SS = 'home', PUSHON = null, report = null;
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
    zap: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    tick: '<path d="M1.5 13l4 4L13 8M9 14l3 3L21 7"/>'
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
.ep-hero{position:relative;text-align:center;background:var(--card);border:1px solid var(--l);border-radius:20px;box-shadow:var(--sh);overflow:hidden;padding:0 16px 18px;margin:0 0 12px}
.ep-band{position:relative;overflow:hidden;height:120px;margin:0 -16px;background:linear-gradient(135deg,#4a0d1c,#7b1230 55%,#a3203f)}
.ep-ci{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.ep-cvb{position:absolute;right:28px;bottom:10px;z-index:2;height:34px;padding:0 13px;border-radius:17px;display:flex;align-items:center;gap:6px;color:#fff;font-size:13px;font-weight:600;cursor:pointer;background:rgba(0,0,0,.42)}.ep-cvb svg{width:17px;height:17px}.ep-cvx{display:none;position:absolute;right:28px;top:10px;z-index:2;width:32px;height:32px;border:0;border-radius:50%;color:#fff;background:rgba(0,0,0,.42);font-size:14px}.ep-band.has .ep-cvx{display:block}.ep-photo{position:relative;display:block;width:104px;height:104px;margin:-52px auto 0;cursor:pointer}
.ep-av{display:grid;place-items:center;width:104px;height:104px;border-radius:50%;overflow:hidden;background:var(--v2);color:#fff;font:800 40px var(--hd,inherit);border:4px solid var(--card);box-shadow:0 6px 16px -6px #0006}.ep-av img{width:100%;height:100%;object-fit:cover;display:block}
.ep-cam{position:absolute;right:0;bottom:2px;width:34px;height:34px;border-radius:50%;background:var(--v2);color:#fff;display:grid;place-items:center;border:3px solid var(--card)}
.ep-name{font-weight:800;font-size:20px;margin-top:10px;overflow-wrap:anywhere}.ep-sub{color:var(--m);font-size:13.5px;margin-top:2px}
.ep-card{background:var(--card);border:1px solid var(--l);border-radius:16px;box-shadow:var(--sh);padding:14px;margin:0 0 12px}
.ep-f{position:relative;margin:0 0 12px}.ep-f:last-child{margin-bottom:0}.ep-f label{display:block;font-size:12.5px;font-weight:600;color:var(--m);margin:0 0 5px 2px}
.ep-f input,.ep-f textarea,.ep-f select{width:100%;margin:0;border-radius:12px;padding:11px 12px;background:color-mix(in srgb,var(--v2) 5%,var(--card))}
.ep-f input:focus,.ep-f textarea:focus,.ep-f select:focus{outline:2px solid color-mix(in srgb,var(--v2) 55%,transparent);outline-offset:1px}
.ep-c{display:block;text-align:right;color:var(--m);font-size:12px;margin-top:3px}
.ep-g{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}.ep-g .ep-f{margin:0}
.ep-t{font-weight:700;margin:0 0 10px}.ep-chips{display:flex;flex-wrap:wrap;gap:8px}
.ep-chip input{position:absolute;opacity:0;width:0;height:0}.ep-chip span{display:inline-block;padding:7px 13px;border-radius:99px;border:1.5px solid var(--l);color:var(--t);font-size:14px;cursor:pointer;transition:background .15s,color .15s,border-color .15s}
.ep-chip input:checked+span{background:var(--v2);border-color:var(--v2);color:#fff}.ep-chip input:focus-visible+span{outline:2px solid var(--v2);outline-offset:2px}
.ep-bar{position:sticky;bottom:calc(86px + env(safe-area-inset-bottom,0px));padding:8px 0 4px;background:linear-gradient(transparent,var(--bg) 40%)}.ep-bar .b{width:100%;padding:13px;font-size:16px;border-radius:14px}
.noanim *{animation:none!important;transition:none!important}.cb .bb{font-size:var(--bfs,15.5px)}`;
  document.head.appendChild(css);

  // ---------- preferências do dispositivo ----------
  const FS = { s: '14px', m: '15.5px', l: '18px' };
  function applyTheme(t) {
    const r = document.documentElement;
    if (t === 'light' || t === 'dark') { r.setAttribute('data-theme', t); r.style.colorScheme = t; } else { r.removeAttribute('data-theme'); r.style.colorScheme = ''; }
    const m = document.querySelector('meta[name="color-scheme"]'); if (m) m.content = t === 'auto' ? 'light dark' : t; LSset('theme', t);
  }
  function applyLocal() { const R = document.documentElement; R.style.setProperty('--bfs', FS[LS('is_fs', 'm')] || FS.m); R.classList.toggle('noanim', LS('is_anim', '0') === '1'); R.classList.toggle('no-tk-in', LS('is_tk_in', '1') === '0'); R.classList.toggle('no-tk-out', LS('is_tk_out', '1') === '0'); }
  applyLocal();
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'cm' && LS('is_enter', '1') === '0') { e.preventDefault(); e.stopPropagation(); } }, true);

  // ---------- blocos de interface ----------
  const chev = '<span class="val">›</span>', sw = on => `<span class="sw${on ? ' on' : ''}"></span>`;
  const row = (ic, t, sub, right, on, cls = '') => `<button class="sr ${cls}" onclick="${on}"><span class="ic">${I(ic)}</span><span class="tx"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span>${right || ''}</button>`;
  const infoRow = (ic, t, v) => `<div class="sr info"><span class="ic">${I(ic)}</span><span class="tx"><b>${t}</b></span><span class="val">${v}</span></div>`;
  const grp = (...r) => `<div class="sg">${r.join('')}</div>`, stl = t => `<div class="stl">${t}</div>`;
  const head = (t, back) => `<div class="shd">${back ? `<button class="sbk" onclick="IS_set('${back}')" aria-label="Voltar">‹</button>` : ''}<h2>${t}</h2></div>`;
  const ltog = (ic, t, sub, key, def) => row(ic, t, sub, sw(LS(key, def) === '1'), `IS_ltog('${key}','${def}')`);

  const PICK = {
    theme: ['Tema', [['auto', 'Automático (como o telemóvel)'], ['light', 'Claro'], ['dark', 'Escuro']]],
    fs: ['Tamanho da letra', [['s', 'Pequena'], ['m', 'Média'], ['l', 'Grande']]],
    svis: ['Quem vê os meus estados', [['todos', 'Todos'], ['amigos', 'Só os meus amigos']]]
  };
  const prefs = () => ({ status_vis: 'todos', read_receipts: true, status_receipts: true, ...(ME.prefs || {}) });
  const curOf = k => k === 'theme' ? LS('theme', 'auto') : k === 'svis' ? prefs().status_vis : LS('is_fs', 'm');
  const labelOf = k => { const c = curOf(k), o = PICK[k][1].find(x => String(x[0]) === String(c)); return o ? o[1].replace(' (como o telemóvel)', '') : ''; };
  window.IS_pick = k => {
    const [t, o] = PICK[k], c = String(curOf(k));
    mbox.innerHTML = `<div class="shx"><div class="grip"></div><h3 style="margin:2px 4px 6px">${t}</h3>${o.map(([v, l]) => `<button class="act" onclick="IS_pickSet('${k}','${v}')"><span style="flex:1">${l}</span>${String(v) === c ? ico('check', 20) : ''}</button>`).join('')}</div>`;
    modal.classList.add('on');
  };
  window.IS_pickSet = (k, v) => {
    modal.classList.remove('on');
    if (k === 'theme') { applyTheme(v); render(); } else if (k === 'fs') { LSset('is_fs', v); applyLocal(); render(); } else if (k === 'svis') IS_privSet({ status_vis: v });
  };
  window.IS_ltog = (k, def) => { LSset(k, LS(k, def) === '1' ? '0' : '1'); applyLocal(); render(); };
  window.IS_set = s => { SS = s; if (s === 'perfil') EP.foto = null; if (s === 'notif') pushState(); render(); window.scrollTo(0, 0); };
  // definições guardadas no servidor (recibos de leitura, estados)
  window.IS_privSet = async patch => {
    const old = prefs(); ME.prefs = { ...old, ...patch }; render();
    try { ME.prefs = await api('PUT', '/settings', patch); } catch (e) { ME.prefs = old; toast(e.message || 'Não foi possível guardar.'); }
    render();
  };
  window.IS_privTog = k => IS_privSet({ [k]: !prefs()[k] });

  // ---------- ecrãs ----------
  const roleLab = () => ME.owner ? 'Fundador' : ME.role === 'admin' ? 'Administrador' : ME.role === 'direcao' ? 'Direção IMTELC' : ME.role === 'mod' ? 'Moderador' : 'Aluno · ' + ME.classe + 'ª classe';
  const S = {};
  S.home = () => {
    const u = { ...ME, ...(USERS.find(x => x.id === ME.id) || {}) }, staff = ['direcao', 'admin'].includes(ME.role);
    return `<div class="shd"><h2>Configurações</h2></div>
<div class="sg"><div class="sr scard info">${avatar({ ...u, id: 0 })}<span class="tx"><b style="font-size:18px">${esc(u.name)}</b>${u.bio ? `<small>${esc(u.bio)}</small>` : ''}<small>@${esc(ME.username)} · ${esc(roleLab())}</small></span></div></div>
${grp(row('user', 'Conta', 'Dados e palavra-passe', chev, "IS_set('conta')"), row('lock', 'Privacidade', 'Recibos de leitura e estados', chev, "IS_set('priv')"), row('chat', 'Conversas', 'Tema, fundo, tiques, tamanho da letra', chev, "IS_set('conv')"), row('bell', 'Notificações', 'Alertas neste dispositivo', chev, "IS_set('notif')"), row('db', 'Armazenamento e dados', 'Cache e espaço usado', chev, "IS_set('dados')"))}
${staff ? stl('Gestão') + grp(row('school', 'Painel da Direção', 'Alunos, classes e comunicados', chev, 'IS_open&&IS_open()'), ME.role === 'admin' ? row('shield', 'Administração', 'Utilizadores, denúncias e ajustes', chev, 'IS_adminOpen&&IS_adminOpen()') : '') : ''}
${stl('Mais')}${grp(row('users', 'Convidar amigos', 'Partilha o IMTELC Connect', chev, 'share()'), row('help', 'Ajuda e informações', 'Regras, contactos e sobre a app', chev, "IS_set('ajuda')"))}
${grp(row('out', 'Terminar sessão', '', '', 'logout()', 'red'))}<p class="snote" style="text-align:center">IMTELC Connect · versão 2.0</p>`;
  };
  const EP = { foto: null };
  S.perfil = () => {
    const u = { ...ME, ...(USERS.find(x => x.id === ME.id) || {}) }, dir = ME.role === 'direcao', pic = EP.foto || u.foto;
    return head('Editar perfil', 'conta') + `<div class="ep-hero"><div class="ep-band"><img class="ep-ci" alt="" src="/api/users/${ME.id}/cover?t=${encodeURIComponent(T)}&v=${(window.PRO_pfv || {})[ME.id] || 0}" onload="this.parentNode.classList.add('has')" onerror="this.remove()"><label class="ep-cvb" aria-label="Mudar foto de capa">${I('img')}<span>Capa</span><input type="file" accept="image/*" hidden onchange="PRO_cover(this)"></label><button type="button" class="ep-cvx" onclick="PRO_coverDel()" aria-label="Remover capa">✕</button></div><label class="ep-photo" aria-label="Mudar a foto de perfil"><span class="ep-av" id="ep-av">${pic ? `<img src="${esc(pic)}" alt="">` : esc((u.name || '?')[0])}</span><span class="ep-cam">${I('img')}</span><input type="file" id="ef" accept="image/*" hidden onchange="IS_epPhoto(this)"></label><div class="ep-name" id="ep-nm">${esc(u.name)}</div><div class="ep-sub">@${esc(ME.username)} · ${esc(roleLab())}</div></div>
<div class="ep-card"><div class="ep-f"><label for="en">Nome</label><input id="en" maxlength="60" value="${esc(u.name)}" oninput="IS_epLive(this)"></div><div class="ep-f"><label for="eb">Descrição</label><textarea id="eb" rows="3" maxlength="200" placeholder="Fala um pouco sobre ti" oninput="IS_epCount(this)">${esc(u.bio)}</textarea><small class="ep-c" id="ep-c">${(u.bio || '').length}/200</small></div></div>
${dir ? '' : `<div class="ep-card"><div class="ep-g"><div class="ep-f"><label for="ec">Classe</label><select id="ec">${opts(CL, u.classe, clab)}</select></div><div class="ep-f"><label for="es">Sala</label><input id="es" maxlength="10" value="${esc(u.sala)}"></div></div><div class="ep-f"><label for="ecu">Curso</label><select id="ecu">${opts(CUR, u.curso)}</select></div><div class="ep-f"><label for="eg">Género</label><select id="eg"><option value="M"${u.genero === 'M' ? ' selected' : ''}>Masculino</option><option value="F"${u.genero === 'F' ? ' selected' : ''}>Feminino</option></select></div></div>
<div class="ep-card"><div class="ep-t">Como te descreves?</div><div class="ep-chips">${EST.map(e => `<label class="ep-chip"><input type="checkbox" name="est" value="${esc(e)}"${(u.estados || []).includes(e) ? ' checked' : ''}><span>${esc(e)}</span></label>`).join('')}</div></div>`}
<div class="ep-bar"><button class="b" onclick="IS_epSave()">Guardar alterações</button></div>`;
  };
  window.IS_epLive = i => { const n = $$('ep-nm'); if (n) n.textContent = i.value.trim() || ME.name; const a = $$('ep-av'); if (a && !a.querySelector('img')) a.textContent = ((i.value.trim() || ME.name || '?')[0] || '?'); };
  window.IS_epCount = t => { const c = $$('ep-c'); if (c) c.textContent = t.value.length + '/200'; };
  window.IS_epPhoto = i => {
    const f = i.files && i.files[0]; if (!f) return; const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 240; const m = Math.min(im.width, im.height); c.getContext('2d').drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, 240, 240); EP.foto = c.toDataURL('image/jpeg', .82); const a = $$('ep-av'); if (a) a.innerHTML = `<img src="${EP.foto}" alt="">`; }; im.onerror = () => toast('Não consegui abrir a foto.'); im.src = r.result; };
    r.readAsDataURL(f);
  };
  window.IS_epSave = async () => {
    const name = ($$('en').value || '').trim(); if (!name) return toast('Escreve o teu nome.');
    const st = !!$$('ec'), b = { name, bio: ($$('eb').value || '').trim(), classe: st ? +$$('ec').value : ME.classe, sala: st ? $$('es').value.trim() : ME.sala, curso: st ? $$('ecu').value : ME.curso, genero: st ? $$('eg').value : ME.genero, estados: st ? checked() : ME.estados };
    if (EP.foto) b.foto = EP.foto;
    const btn = document.querySelector('.ep-bar .b'); if (btn) { btn.disabled = true; btn.textContent = 'A guardar…'; }
    try { ME = (await api('PUT', '/me', b)).me; EP.foto = null; try { USERS = await api('GET', '/users'); } catch (e) {} toast('Perfil guardado ✓'); IS_set('conta'); }
    catch (e) { toast(e.message || 'Não foi possível guardar.'); if (btn) { btn.disabled = false; btn.textContent = 'Guardar alterações'; } }
  };
  S.priv = () => { const p = prefs(); return head('Privacidade', 'home') + stl('Mensagens') +
    grp(row('tick', 'Recibos de leitura', 'Tiques azuis nas conversas privadas', sw(p.read_receipts), "IS_privTog('read_receipts')")) +
    '<p class="snote">Se desligares, os outros não sabem quando leste as mensagens e tu também não vês quando leram as tuas. Continuas a ver se foram entregues.</p>' + stl('Estados') +
    grp(row('eye', 'Quem vê os meus estados', 'Os teus estados de 24 horas', `<span class="val">${labelOf('svis')} ›</span>`, "IS_pick('svis')"), row('users', 'Confirmação de visualização', 'Mostrar quem viu os estados', sw(p.status_receipts), "IS_privTog('status_receipts')")) +
    '<p class="snote">Se desligares a confirmação, ninguém vê que viste os seus estados e tu também não vês quem viu os teus.</p>'; };
  S.conta = () => head('Conta', 'home') + stl('Dados') +
    grp(infoRow('info', 'Utilizador', '@' + esc(ME.username)), infoRow('shield', 'Função', esc(roleLab()))) + stl('Segurança') +
    grp(row('key', 'Alterar palavra-passe', 'Usa 6 ou mais caracteres', chev, 'IS_pwForm()'));
  S.conv = () => head('Conversas', 'home') + stl('Aspeto') +
    grp(row('palette', 'Tema', 'Claro, escuro ou automático', `<span class="val">${labelOf('theme')} ›</span>`, "IS_pick('theme')"),
      row('img', 'Fundo das conversas', 'Cores, degradês ou uma foto', chev, "window.IS_wpOpen?IS_wpOpen('all'):toast('Indisponível')"),
      row('text', 'Tamanho da letra', 'Nas mensagens', `<span class="val">${labelOf('fs')} ›</span>`, "IS_pick('fs')")) +
    stl('Tiques das mensagens') + grp(ltog('tick', 'Dentro das conversas', 'Mostra ✓ e ✓✓ nas mensagens que enviaste', 'is_tk_in', '1'), ltog('tick', 'Na lista de conversas', 'Mostra o estado da última mensagem enviada', 'is_tk_out', '1')) +
    stl('Teclado') + grp(ltog('send', 'Enter envia a mensagem', 'Se desligares, o Enter muda de linha e envias com o botão', 'is_enter', '1')) +
    stl('Acessibilidade') + grp(ltog('zap', 'Reduzir animações', 'Menos movimento no ecrã', 'is_anim', '0'));
  S.notif = () => head('Notificações', 'home') + stl('Neste dispositivo') +
    grp(PUSHON === 'x' ? infoRow('bell', 'Notificações push', 'Indisponível') : row('bell', 'Receber notificações', PUSHON === null ? 'A verificar…' : 'Aviso mesmo com a app fechada', sw(PUSHON === true), 'IS_pushTog()')) +
    '<p class="snote">As notificações precisam de permissão do telemóvel. Se as bloqueaste, ativa-as nas definições do navegador ou da app.</p>';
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
    try { await api('PUT', '/password', { old: a, new: b }); modal.classList.remove('on'); logout('Palavra-passe alterada. Entra novamente.'); } catch (x) { e.textContent = x.message; }
  };
  const REASONS = ['Spam ou publicidade', 'Assédio ou bullying', 'Conteúdo impróprio', 'Fingir ser outra pessoa', 'Outro motivo'];
  window.IS_report = (uid, kind, mid) => {
    report = { target_id: uid, kind: kind || 'profile', msg_id: mid || 0 };
    sheet(`<h3 style="margin:2px 4px 6px">Denunciar</h3><p class="snote" style="margin:0 4px 6px">Escolhe o motivo. A administração vai analisar.</p>${REASONS.map((r, i) => `<button class="act" onclick="IS_reportSend(${i})"><span>${r}</span></button>`).join('')}<p class="snote" id="is-report-error" role="status"></p>`);
  };
  window.IS_reportSend = async i => {
    if (!report || !REASONS[i]) return;
    const current = report, status = $$('is-report-error');
    const buttons = [...mbox.querySelectorAll('button.act')]; buttons.forEach(b => b.disabled = true);
    try { await api('POST', '/report', { ...current, reason: REASONS[i] }); if (report === current && status?.isConnected) { report = null; modal.classList.remove('on'); toast('Denúncia enviada. Obrigado.'); } }
    catch (e) { if (status?.isConnected) status.textContent = e.message; }
    finally { buttons.forEach(b => b.disabled = false); }
  };
  window.IS_clearCache = async () => { try { if (window.caches) await Promise.all((await caches.keys()).map(k => caches.delete(k))); toast('Cache limpa ✓'); } catch (e) { toast('Não foi possível limpar.'); } };
  window.IS_unhide = () => { LSdel('hid'); try { HID = []; } catch (e) {} toast('Mensagens voltaram a aparecer'); render(); };
  window.IS_resetLocal = () => { if (!confirm('Repor tema, fundo, letra e teclado deste dispositivo?')) return; ['theme', 'wp', 'is_fs', 'is_enter', 'is_anim', 'is_tk_in', 'is_tk_out'].forEach(LSdel); applyTheme('auto'); applyLocal(); toast('Definições repostas'); render(); };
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
      return _pv.apply(this, arguments) + `<div class="card"><h3>Segurança</h3><div class="row"><button class="b s sm" onclick="IS_report(${id})">⚑ Denunciar</button></div></div>`;
    };
  } catch (e) {}
  try { const _go = go; go = function (k, id) { if (k === 'perfil' && (!id || id === ME.id)) SS = 'home'; if (k === 'admin' && window.IS_adminOpen) { IS_adminOpen(); return; } return _go.apply(this, arguments); }; } catch (e) {}
  try {
    const _ip = window.IS_person;
    if (_ip) window.IS_person = function (id) { _ip.apply(this, arguments); try { if (id === ME.id) return; const sh = mbox.querySelector('.shx'); if (!sh) return; const a = (on, ic, t, c = '') => `<button class="act ${c}" onclick="${on}">${I(ic)}<span>${t}</span></button>`; sh.insertAdjacentHTML('beforeend', a(`IS_report(${id})`, 'flag', 'Denunciar', 'red')); } catch (e) {} };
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
  // ---------- separador "Config." na barra de baixo ----------
  function navFix() {
    return; // mantém o separador «Perfil» como antes
    const b = document.querySelector('#nav button[onclick="go(\'perfil\')"]'); if (!b || b.dataset.cfg) return; b.dataset.cfg = '1';
    const s = b.querySelector('svg'); if (s) s.innerHTML = ICN.gear; [...b.childNodes].forEach(n => { if (n.nodeType === 3) n.textContent = 'Config.'; });
  }
  let raf = 0; const tick = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; try { navFix(); } catch (e) {} ob.takeRecords(); }); };
  const ob = new MutationObserver(tick); ob.observe($$('nav'), { childList: true }); tick();
  window.addEventListener('imtelc:logout', () => { SS = 'home'; report = null; PUSHON = null; });
})();
