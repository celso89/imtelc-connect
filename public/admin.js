// IMTELC Connect: painel de Administração (resumo, utilizadores, denúncias, registo de ações e ajustes)
(function () {
  const $$ = id => document.getElementById(id);
  let tab = 'resumo', P = null, U = [], R = [], LG = [], AS = null, F = { q: '', role: '', st: '' }, msg = '', showCode = false;
  const OPEN = new Set();
  const ROLE = { aluno: 'Aluno', mod: 'Moderador', direcao: 'Direção', admin: 'Administrador' };
  const STAT = { ativo: 'Ativo', castigado: 'Castigado', suspenso: 'Suspenso', banido: 'Banido' };
  const AC = { avisar: 'avisou', castigar: 'castigou', suspender: 'suspendeu', reativar: 'reativou', banir: 'baniu', promover: 'promoveu a moderador', rebaixar: 'rebaixou', tornaradmin: 'tornou administrador', tirar: 'tirou o admin de', remover: 'removeu' };
  const dt = t => t ? new Date(t).toLocaleString('pt-PT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  const OWNER_ONLY = ['promover', 'rebaixar', 'banir', 'remover', 'tornaradmin', 'tirar'];

  const css = document.createElement('style');
  css.textContent = `#adm{position:fixed;inset:0;z-index:15;background:var(--bg);overflow:auto;display:none;padding-top:env(safe-area-inset-top,0px)}#adm.on{display:block}
#adm .ah{position:sticky;top:0;z-index:2;background:var(--v);color:#fff;display:flex;align-items:center;gap:10px;padding:8px 12px}#adm .ah h2{font-size:18px;flex:1}
#adm .ai{max-width:680px;margin:0 auto;padding:14px 14px calc(40px + env(safe-area-inset-bottom,0px))}
.agr{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}.agr .card{margin:0;text-align:center;padding:12px 6px}.agr b{font:800 24px 'Bricolage Grotesque',sans-serif;color:var(--v2);display:block}.agr small{color:var(--m);font-size:12px}
.abar{height:8px;border-radius:99px;background:var(--l);overflow:hidden}.abar i{display:block;height:100%;background:var(--v2);border-radius:99px}
#adm details.card{padding:0}#adm details>summary{list-style:none;padding:12px 14px;cursor:pointer}#adm details>summary::-webkit-details-marker{display:none}#adm .dt{padding:0 14px 14px}
.pwbox{font:700 20px var(--mono);letter-spacing:.05em;background:var(--bg);border:1px dashed var(--v2);border-radius:12px;padding:12px;text-align:center;margin:10px 0;word-break:break-all}
.adlg{position:fixed;inset:0;z-index:30;background:#000a;display:grid;place-items:center;padding:16px}.adlg .card{max-width:360px;width:100%;margin:0}
.lgr{padding:9px 0;border-bottom:1px solid var(--l)}.lgr small{color:var(--m);font:12px var(--mono);display:block}
.qt2{border-left:3px solid var(--o);background:color-mix(in srgb,var(--v2) 9%,transparent);padding:6px 10px;border-radius:8px;margin:6px 0;font-size:14px}
.abd{background:var(--red,#d6264d);color:#fff;border-radius:99px;font-size:11px;padding:0 6px;margin-left:4px}`;
  document.head.appendChild(css);

  const bars = (arr, total, fmt) => arr.map(([k, n]) => { const p = total ? Math.round(n * 100 / total) : 0; return `<div style="margin:9px 0"><div class="row" style="justify-content:space-between"><span>${esc(fmt ? fmt(k) : k)}</span><b>${n} <small style="color:var(--m);font-weight:400">(${p}%)</small></b></div><div class="abar"><i style="width:${p}%"></i></div></div>`; }).join('') || '<p class="em">Sem dados.</p>';
  const stat = (n, l) => `<div class="card"><b>${n == null ? '–' : n}</b><small>${l}</small></div>`;

  // ---------- separadores ----------
  function resumo() {
    if (!P) return '<p class="em">A carregar…</p>';
    const t = P.today || {}, total = P.roles.reduce((s, r) => s + r.n, 0), msgs = (t.chat || 0) + (t.dms || 0) + (t.grp || 0);
    const roles = ['aluno', 'mod', 'direcao', 'admin'].map(k => [ROLE[k], (P.roles.find(r => r.role === k) || {}).n || 0]);
    const sts = ['ativo', 'castigado', 'suspenso', 'banido'].map(k => [STAT[k], (P.status.find(r => r.status === k) || {}).n || 0]);
    const cls = P.classes.map(c => [clab(c.classe), c.n]), alunos = P.classes.reduce((s, c) => s + c.n, 0);
    return `${t.reports ? `<button class="b" style="width:100%;margin-bottom:12px" onclick="IS_atab('reports')">🚩 ${t.reports} denúncia${t.reports > 1 ? 's' : ''} por analisar</button>` : ''}
<div class="agr">${stat(total, 'Utilizadores')}${stat(P.online, 'Online agora')}${stat(P.new7, 'Novos (7 dias)')}${stat(msgs, 'Mensagens hoje')}${stat(t.statuses, 'Estados ativos')}${stat(t.push, 'Dispositivos push')}</div>
<div class="card"><h3>Por função</h3>${bars(roles, total)}</div><div class="card"><h3>Estado das contas</h3>${bars(sts, total)}</div>
<div class="card"><h3>Alunos por classe</h3>${bars(cls, alunos)}</div>
<div class="card"><h3>Conteúdo</h3><div class="row"><span class="chip">${t.groups || 0} grupos</span><span class="chip">${t.events || 0} eventos e comunicados</span><span class="chip">${t.chat || 0} msgs no chat hoje</span><span class="chip">${t.dms || 0} privadas hoje</span></div></div>`;
  }
  const filt = () => { const q = F.q.toLowerCase(); return U.filter(u => (!F.role || u.role === F.role) && (!F.st || u.status === F.st) && (!q || u.name.toLowerCase().includes(q) || (u.username || '').toLowerCase().includes(q))); };
  function actions(u) {
    if (u.id === ME.id) return '<span class="chip">És tu</span>';
    if (u.role === 'admin') return ME.owner ? `<button class="b s sm" onclick="IS_aa(${u.id},'tirar')">Tirar admin</button><button class="b s sm" onclick="IS_aa(${u.id},'reset')">Repor palavra-passe</button>` : '<span class="chip">Administrador</span>';
    const l = [['avisar', 'Avisar'], ['castigar', 'Castigar'], ['suspender', 'Suspender'], ['reativar', 'Reativar'], ['tornaradmin', 'Tornar admin'], [u.role === 'mod' ? 'rebaixar' : 'promover', u.role === 'mod' ? 'Tirar moderador' : 'Promover a moderador'], ['banir', 'Banir']].filter(([a]) => ME.owner || !OWNER_ONLY.includes(a));
    return l.map(([a, t]) => `<button class="b s sm" onclick="IS_aa(${u.id},'${a}')">${t}</button>`).join('') + `<button class="b s sm" onclick="IS_aa(${u.id},'reset')">Repor palavra-passe</button>` + (ME.owner ? `<button class="b r sm" onclick="IS_aa(${u.id},'remover')">Remover</button>` : '');
  }
  function userList() {
    const l = filt(), show = l.slice(0, 150);
    return `<p class="em" style="text-align:left;margin:4px 0 8px">${l.length} utilizador${l.length === 1 ? '' : 'es'}${l.length > 150 ? ' (a mostrar 150)' : ''}</p>` + show.map(u => `<details class="card" ${OPEN.has(u.id) ? 'open' : ''} ontoggle="IS_tg(${u.id},this.open)"><summary><div class="row" style="flex-wrap:nowrap"><div class="av" style="width:42px;height:42px;font-size:17px">${esc((u.name || '?')[0])}</div><div style="min-width:0;flex:1"><b>${esc(u.name)}</b><br><small style="color:var(--m)">@${esc(u.username)} · ${esc(ROLE[u.role] || u.role)}${u.role === 'aluno' || u.role === 'mod' ? ' · ' + u.classe + 'ª' : ''}</small></div>${u.status !== 'ativo' ? `<span class="chip">${esc(STAT[u.status] || u.status)}</span>` : ''}${u.avisos ? `<span class="chip">⚠ ${u.avisos}</span>` : ''}</div></summary>
<div class="dt"><dl class="spec"><dt>id</dt><dd>${u.id}</dd><dt>função</dt><dd>${esc(ROLE[u.role] || u.role)}</dd><dt>estado</dt><dd>${esc(STAT[u.status] || u.status)}</dd><dt>avisos</dt><dd>${u.avisos || 0} (3 = castigo automático)</dd>${u.role === 'aluno' || u.role === 'mod' ? `<dt>classe</dt><dd>${u.classe}ª · sala ${esc(u.sala || '-')}</dd><dt>curso</dt><dd>${esc(u.curso)}</dd>` : ''}</dl><div class="row">${actions(u)}</div></div></details>`).join('');
  }
  function users() {
    return `<input placeholder="Procurar por nome ou utilizador" value="${esc(F.q)}" oninput="IS_af('q',this.value,1)"><div class="row"><select style="flex:1" onchange="IS_af('role',this.value)"><option value="">Todas as funções</option>${Object.entries(ROLE).map(([k, v]) => `<option value="${k}"${F.role === k ? ' selected' : ''}>${v}</option>`).join('')}</select><select style="flex:1" onchange="IS_af('st',this.value)"><option value="">Todos os estados</option>${Object.entries(STAT).map(([k, v]) => `<option value="${k}"${F.st === k ? ' selected' : ''}>${v}</option>`).join('')}</select></div><div id="alist">${userList()}</div>`;
  }
  function reports() {
    return R.map(r => `<div class="card"><div class="row"><span class="chip">${r.status === 'aberta' ? '🔴 Aberta' : '✅ Resolvida'}</span><small style="color:var(--m);flex:1;text-align:right">${dt(r.created_at)}</small></div><p style="margin:8px 0 2px"><b>${esc(r.target || '?')}</b> <small style="color:var(--m)">denunciado por ${esc(r.reporter || '?')}</small></p><p style="margin:2px 0">Motivo: ${esc(r.reason)}</p>${r.snippet ? `<div class="qt2">“${esc(r.snippet)}”</div>` : ''}<div class="row" style="margin-top:8px">${r.status === 'aberta' ? `<button class="b sm" onclick="IS_rclose(${r.id})">Marcar resolvida</button>` : ''}<button class="b s sm" onclick="IS_rgo(${r.target_id})">Ver utilizador</button></div></div>`).join('') || '<p class="em" style="margin-top:24px">Sem denúncias. 🎉</p>';
  }
  function log() {
    return LG.map(l => `<div class="lgr"><small>${dt(l.created_at)}</small><div><b>${esc(l.admin || '?')}</b> ${esc(AC[l.action] || l.action)} ${l.target ? `<b>${esc(l.target)}</b>` : esc(l.detail || '')}</div></div>`).join('') || '<p class="em" style="margin-top:24px">Ainda sem ações registadas.</p>';
  }
  function ajustes() {
    if (!AS) return '<p class="em">A carregar…</p>';
    return `<div class="card"><div class="row"><div style="flex:1"><b>Inscrições abertas</b><br><small style="color:var(--m)">Se fechares, ninguém consegue criar conta nova (alunos).</small></div><div class="sw${AS.reg_open ? ' on' : ''}" onclick="IS_regTog()" role="switch" aria-checked="${AS.reg_open}"></div></div></div>
<div class="card"><h3>Código da direção</h3><p style="color:var(--m);font-size:14px;margin:4px 0">Quem tiver este código pode criar uma conta da direção. Partilha só com pessoas autorizadas.</p><div class="pwbox">${showCode ? esc(AS.dir_code || '(não definido)') : '••••••••'}</div>
<div class="row"><button class="b s sm" onclick="IS_codeShow()">${showCode ? 'Ocultar' : 'Mostrar'}</button><button class="b s sm" onclick="IS_copy(AS_code())">Copiar</button><button class="b s sm" onclick="IS_codeEdit()">Alterar</button><button class="b s sm" onclick="IS_codeGen()">Gerar novo</button></div></div>
<div class="card"><h3>Atalhos</h3><div class="row"><button class="b s sm" onclick="IS_aclose();IS_open&&IS_open()">Painel da Direção</button><button class="b s sm" onclick="IS_aclose();IS_set&&IS_set('home')">Configurações</button></div></div>`;
  }
  const TABS = [['resumo', 'Resumo'], ['users', 'Utilizadores'], ['reports', 'Denúncias'], ['log', 'Registo'], ['aj', 'Ajustes']];
  function draw() {
    const p = $$('adm'); if (!p) return; const rc = P && P.today ? P.today.reports : 0;
    const body = msg ? `<p class="warn">${esc(msg)}</p>` : tab === 'resumo' ? resumo() : tab === 'users' ? users() : tab === 'reports' ? reports() : tab === 'log' ? log() : ajustes();
    const keep = p.scrollTop, dl = p.querySelector('.adlg');
    p.innerHTML = `<div class="ah"><button class="bk" onclick="IS_aclose()" aria-label="Voltar">‹</button><h2>Administração</h2></div><div class="ai"><div class="fl">${TABS.map(([k, t]) => `<button class="b sm ${tab === k ? '' : 's'}" onclick="IS_atab('${k}')">${t}${k === 'reports' && rc ? `<span class="abd">${rc}</span>` : ''}</button>`).join('')}</div>${body}</div>`;
    if (dl) p.appendChild(dl);
    p.scrollTop = keep;
  }
  async function loadTab() {
    msg = '';
    try {
      if (tab === 'resumo') P = await api('GET', '/admin/overview'); else if (tab === 'users') U = await api('GET', '/admin/users');
      else if (tab === 'reports') R = await api('GET', '/admin/reports'); else if (tab === 'log') LG = await api('GET', '/admin/log'); else AS = await api('GET', '/admin/appsettings');
    } catch (e) { msg = e.message; }
    draw();
  }
  window.AS_code = () => (AS && AS.dir_code) || '';

  // ---------- ações ----------
  window.IS_adminOpen = () => {
    if (typeof ME === 'undefined' || !ME || ME.role !== 'admin') return;
    if (!$$('adm')) { const d = document.createElement('div'); d.id = 'adm'; document.body.appendChild(d); }
    $$('adm').classList.add('on'); document.body.style.overflow = 'hidden'; tab = 'resumo'; draw(); loadTab();
    api('GET', '/admin/overview').then(o => { P = o; if (tab !== 'resumo') draw(); }).catch(() => {});
  };
  window.IS_aclose = () => { const p = $$('adm'); if (p) p.classList.remove('on'); document.body.style.overflow = ''; };
  window.IS_atab = t => { tab = t; draw(); loadTab(); };
  window.IS_af = (k, v, soft) => { F[k] = v; if (soft) { const l = $$('alist'); if (l) l.innerHTML = userList(); } else draw(); };
  window.IS_tg = (id, o) => { o ? OPEN.add(id) : OPEN.delete(id); };
  const dlg = h => { const p = $$('adm'); if (!p) return; const d = document.createElement('div'); d.className = 'adlg'; d.onclick = e => { if (e.target === d) d.remove(); }; d.innerHTML = `<div class="card">${h}</div>`; p.appendChild(d); };
  window.IS_dlgX = () => { const d = document.querySelector('#adm .adlg'); if (d) d.remove(); };
  window.IS_copy = t => { try { navigator.clipboard.writeText(t).then(() => toast('Copiado ✓')); } catch (e) { toast(t); } };
  window.IS_aa = async (id, a) => {
    const u = U.find(x => x.id === id); if (!u) return;
    const ask = { remover: 'Remover ' + u.name + ' definitivamente? Não dá para desfazer.', banir: 'Banir ' + u.name + '?', tornaradmin: 'Dar poderes de administrador a ' + u.name + '?', suspender: 'Suspender ' + u.name + '?', reset: 'Repor a palavra-passe de ' + u.name + '? Vai ser criada uma palavra-passe temporária.' }[a];
    if (ask && !confirm(ask)) return;
    try {
      if (a === 'reset') { const r = await api('POST', '/admin/' + id + '/reset-password'); dlg(`<h3>Palavra-passe temporária</h3><p>Para <b>${esc(u.name)}</b>. Entrega-lhe esta palavra-passe e pede para a mudar em Configurações › Conta.</p><div class="pwbox">${esc(r.password)}</div><div class="row"><button class="b" onclick="IS_copy('${esc(r.password)}')">Copiar</button><button class="b s" onclick="IS_dlgX()">Fechar</button></div>`); }
      else { await api('POST', '/admin/' + id + '/' + a); toast('Feito ✓'); }
      U = await api('GET', '/admin/users'); try { USERS = await api('GET', '/users'); } catch (e) {} draw();
    } catch (e) { toast(e.message); }
  };
  window.IS_rclose = async id => { try { await api('POST', '/admin/reports/' + id + '/close'); R = await api('GET', '/admin/reports'); try { P = await api('GET', '/admin/overview'); } catch (e) {} draw(); toast('Resolvida ✓'); } catch (e) { toast(e.message); } };
  window.IS_rgo = async uid => { try { if (!U.length) U = await api('GET', '/admin/users'); } catch (e) {} const u = U.find(x => x.id === uid); F = { q: u ? u.name : '', role: '', st: '' }; if (u) OPEN.add(uid); tab = 'users'; draw(); loadTab(); };
  window.IS_regTog = async () => { try { await api('PUT', '/admin/appsettings', { reg_open: !AS.reg_open }); AS.reg_open = !AS.reg_open; draw(); toast(AS.reg_open ? 'Inscrições abertas' : 'Inscrições fechadas'); } catch (e) { toast(e.message); } };
  window.IS_codeShow = () => { showCode = !showCode; draw(); };
  window.IS_codeSave = async c => { try { await api('PUT', '/admin/appsettings', { dir_code: c }); AS.dir_code = c; IS_dlgX(); draw(); toast('Código atualizado ✓'); } catch (e) { toast(e.message); } };
  window.IS_codeEdit = () => dlg(`<h3>Alterar código</h3><p style="color:var(--m);font-size:14px">O código antigo deixa de funcionar. Contas já criadas não são afetadas.</p><input id="nc0" maxlength="40" placeholder="Novo código (6+ caracteres)"><div class="row"><button class="b" onclick="IS_codeSave($$id('nc0').value.trim())">Guardar</button><button class="b s" onclick="IS_dlgX()">Cancelar</button></div>`);
  window.$$id = id => document.getElementById(id);
  window.IS_codeGen = () => { if (confirm('Gerar um novo código? O antigo deixa de funcionar.')) IS_codeSave('imtelc@' + Math.floor(1000 + Math.random() * 9000)); };
  addEventListener('keydown', e => { if (e.key === 'Escape') IS_aclose(); });
})();
