// IMTELC Connect: área da Direção (conta com código, painel de alunos, comunicados e atividades)
(function () {
  const $$ = id => document.getElementById(id);
  const isStaff = () => typeof ME !== 'undefined' && ME && ['direcao', 'admin'].includes(ME.role);
  const CARGOS = ['Diretor(a) Geral', 'Subdiretor(a) Pedagógico(a)', 'Subdiretor(a) Administrativo(a)', 'Coordenador(a) de Curso', 'Chefe da Secretaria', 'Secretário(a)'];

  // ---------- estilos ----------
  const st = document.createElement('style');
  st.textContent = `#staff{position:fixed;inset:0;z-index:15;background:var(--bg);overflow:auto;display:none;padding-top:env(safe-area-inset-top,0px)}#staff.on{display:block}
#staff .sh{position:sticky;top:0;z-index:2;background:var(--v);color:#fff;display:flex;align-items:center;gap:10px;padding:8px 12px}#staff .sh h2{font-size:18px;flex:1}
#staff .in{max-width:640px;margin:0 auto;padding:14px 14px calc(40px + env(safe-area-inset-bottom,0px))}
.sbar{height:8px;border-radius:99px;background:var(--l);overflow:hidden}.sbar i{display:block;height:100%;background:var(--v2);border-radius:99px}
.sgr{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}.sgr .card{margin:0;text-align:center;padding:12px 6px}.sgr b{font:800 26px 'Bricolage Grotesque',sans-serif;color:var(--v2);display:block}.sgr small{color:var(--m)}
#staff details.card{padding:0}#staff details>summary{list-style:none;padding:12px 14px;cursor:pointer}#staff details>summary::-webkit-details-marker{display:none}#staff details .dt{padding:0 14px 12px}
#dir-link-wrap{text-align:center;margin:6px 0 18px}`;
  document.head.appendChild(st);

  // ---------- registo da direção (no ecrã de entrada) ----------
  let DM = 'in';
  window.IS_dirForm = function (m) {
    DM = m || 'in'; const reg = DM === 'up', k = `onkeydown="if(event.key==='Enter')IS_dirSend()"`;
    mbox.innerHTML = `<h3>Direção IMTELC</h3>
<div class="row" style="justify-content:center;margin:8px 0 12px"><button class="b sm ${reg ? 's' : ''}" onclick="IS_dirForm('in')">Entrar</button><button class="b sm ${reg ? '' : 's'}" onclick="IS_dirForm('up')">Criar conta</button></div>
<div style="text-align:left">${reg ? `<label>Nome completo</label><input id="dn" maxlength="60" autocomplete="name"><label>Cargo</label><input id="dc" list="dcl" maxlength="40" placeholder="Ex.: Subdiretor Pedagógico"><datalist id="dcl">${CARGOS.map(c => `<option value="${esc(c)}">`).join('')}</datalist><label>Género</label><select id="dg"><option value="M">Masculino</option><option value="F">Feminino</option></select>` : ''}
<label>Utilizador</label><input id="du" autocapitalize="none" maxlength="20" autocomplete="username" ${k}><label>Palavra-passe</label><input id="dp" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" ${k}>
${reg ? `<label>Código da direção</label><input id="dk" type="password" autocomplete="off" ${k}>` : ''}</div>
<p id="de" class="warn"></p><button class="b" style="width:100%" onclick="IS_dirSend()">${reg ? 'Criar conta da direção' : 'Entrar'}</button>
<p class="em" style="margin:10px 0 0">${reg ? 'O código só é dado a membros da direção do IMTELC.' : 'Ainda não tens conta? Toca em Criar conta.'}</p>`;
    modal.classList.add('on');
  };
  window.IS_dirSend = async function () {
    const e = $$('de'); e.textContent = '';
    try {
      let r;
      if (DM === 'up') r = await api('POST', '/register-direcao', { name: $$('dn').value.trim(), cargo: $$('dc').value.trim(), genero: $$('dg').value, username: $$('du').value.trim(), password: $$('dp').value, code: $$('dk').value });
      else {
        r = await api('POST', '/login', { username: $$('du').value.trim(), password: $$('dp').value });
        if (!r.me || !['direcao', 'admin'].includes(r.me.role)) { e.textContent = 'Esta conta não é da direção. Usa o ecrã de entrada normal.'; return; }
      }
      T = r.token; try { localStorage.setItem('tk', T); } catch (x) {} ERR = ''; V = 'chat'; modal.classList.remove('on'); await start();
    } catch (x) { e.textContent = x.message; }
  };
  function authLink() {
    if (typeof ME !== 'undefined' && ME) return;
    if (!$$('us') || !$$('pw') || $$('dir-link')) return;
    const p = document.createElement('p'); p.id = 'dir-link-wrap';
    p.innerHTML = '<button id="dir-link" class="b s sm" onclick="IS_dirForm()">🏫 Sou membro da direção</button>';
    $$('app').appendChild(p);
  }

  // ---------- separador "Direção" na barra de baixo ----------
  function navTab() {
    return; // a Direção abre-se em Config → Gestão → Painel da Direção
    if (!isStaff() || $$('dir-tab')) return;
    const b = document.createElement('button'); b.id = 'dir-tab';
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6"/></svg>Direção';
    b.onclick = () => IS_open(); $$('nav').appendChild(b);
  }

  // ---------- perfil da direção: esconde campos de aluno ----------
  function profFix() {
    if (typeof ME === 'undefined' || !ME || ME.role !== 'direcao' || !$$('ec')) return;
    const r = $$('ec').closest('.row'); if (r) r.style.display = 'none';
    const cu = $$('ecu'); if (cu) { cu.style.display = 'none'; if (cu.previousElementSibling) cu.previousElementSibling.style.display = 'none'; }
    const ck = document.querySelector('[name=est]'); if (ck) { const d = ck.closest('div'); if (d) { d.style.display = 'none'; if (d.previousElementSibling) d.previousElementSibling.style.display = 'none'; } }
  }
  // lista de pessoas e perfil: mostra "Direção IMTELC" em vez de "0ª / sala -"
  try { const _pl = plist; plist = function () { return _pl().replace(/Direção IMTELC · 0ª · sala -/g, 'Direção IMTELC'); }; } catch (e) {}
  try { const _pv = profView; profView = function (id) { return _pv(id).replace('<dt>classe</dt><dd>0ª</dd><dt>sala</dt><dd>-</dd>', ''); }; } catch (e) {}

  function tick() { authLink(); navTab(); profFix(); }
  const ob = new MutationObserver(tick); ob.observe($$('app'), { childList: true }); ob.observe($$('nav'), { childList: true }); tick();

  // ---------- painel da direção ----------
  let S = null, tab = 'resumo', F = { q: '', c: 0, cu: '', s: '' }, PIMG = '', msg = '';
  const count = (a, f) => { const m = {}; a.forEach(x => { const k = f(x); m[k] = (m[k] || 0) + 1; }); return m; };
  const bars = (m, keys, total, fmt) => keys.map(k => { const n = m[k] || 0, p = total ? Math.round(n * 100 / total) : 0; return `<div style="margin:9px 0"><div class="row" style="justify-content:space-between"><span>${esc(fmt ? fmt(k) : k)}</span><b>${n} <small style="color:var(--m);font-weight:400">(${p}%)</small></b></div><div class="sbar"><i style="width:${p}%"></i></div></div>`; }).join('') || '<p class="em">Sem dados.</p>';
  const dt = t => t ? new Date(t).toLocaleString('pt-PT', { dateStyle: 'medium', timeStyle: 'short' }) : '';
  const cargoOf = m => (m.estados || [])[1] || 'Direção';

  function resumo() {
    const a = S.students, n = a.length, ativos = a.filter(s => s.status === 'ativo').length;
    const byC = count(a, s => s.classe), byCu = count(a, s => s.curso), byG = count(a, s => s.genero === 'F' ? 'F' : 'M');
    const sal = count(a, s => s.classe + 'ª · sala ' + (s.sala || 'sem sala')), sk = Object.keys(sal).sort((x, y) => parseInt(x) - parseInt(y) || x.localeCompare(y, 'pt'));
    return `<div class="sgr"><div class="card"><b>${n}</b><small>Alunos</small></div><div class="card"><b>${ativos}</b><small>Ativos</small></div><div class="card"><b>${S.direcao.length}</b><small>Direção</small></div></div>
<div class="card"><h3>Por classe</h3>${bars(byC, [10, 11, 12, 13].filter(c => byC[c] || true), n, c => clab(c))}</div>
<div class="card"><h3>Por curso</h3>${bars(byCu, Object.keys(byCu).sort(), n)}</div>
<div class="card"><h3>Por género</h3>${bars(byG, ['M', 'F'], n, g => g === 'F' ? 'Feminino' : 'Masculino')}</div>
<div class="card"><h3>Por sala / turma</h3>${bars(sal, sk, n)}</div>
<div class="card"><h3>Membros da direção</h3>${S.direcao.map(m => `<div class="row" style="padding:6px 0"><b style="flex:1">${esc(m.name)}</b><span class="chip">${esc(cargoOf(m))}</span></div>`).join('') || '<p class="em">Ainda não há contas da direção.</p>'}</div>`;
  }
  function filtered() {
    const q = F.q.toLowerCase();
    return S.students.filter(s => (!F.c || s.classe === F.c) && (!F.cu || s.curso === F.cu) && (!F.s || s.sala === F.s) && (!q || s.name.toLowerCase().includes(q) || (s.username || '').toLowerCase().includes(q)));
  }
  function alunoList() {
    const l = filtered(), shown = l.slice(0, 200);
    return `<p class="em" style="text-align:left;margin:4px 0 8px">${l.length} aluno${l.length === 1 ? '' : 's'}${l.length > 200 ? ' (a mostrar os primeiros 200)' : ''}</p>` + shown.map(s => `<details class="card"><summary><div class="row" style="flex-wrap:nowrap"><div class="av" style="width:42px;height:42px;font-size:17px">${esc((s.name || '?')[0])}</div><div style="min-width:0"><b>${esc(s.name)}</b><br><small style="color:var(--m)">${clab(s.classe)} · sala ${esc(s.sala || '-')} · ${esc(s.curso)}</small></div>${s.status !== 'ativo' ? `<span class="chip">${esc(s.status)}</span>` : ''}</div></summary>
<div class="dt"><dl class="spec"><dt>utilizador</dt><dd>@${esc(s.username)}</dd><dt>género</dt><dd>${s.genero === 'F' ? 'Feminino' : 'Masculino'}</dd><dt>classe</dt><dd>${clab(s.classe)}</dd><dt>sala</dt><dd>${esc(s.sala || '-')}</dd><dt>curso</dt><dd>${esc(s.curso)}</dd><dt>estado</dt><dd>${esc(s.status)}${s.avisos ? ' · ' + s.avisos + ' aviso(s)' : ''}</dd></dl>
<div class="row">${(s.estados || []).map(e => `<span class="chip">${esc(e)}</span>`).join('')}</div>${s.bio ? `<p>${esc(s.bio)}</p>` : ''}</div></details>`).join('');
  }
  function alunos() {
    const salas = [...new Set(S.students.filter(s => !F.c || s.classe === F.c).map(s => s.sala).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt', { numeric: true }));
    const cursos = [...new Set(S.students.map(s => s.curso))].sort();
    return `<input placeholder="Procurar por nome ou utilizador" value="${esc(F.q)}" oninput="IS_f('q',this.value,1)">
<div class="row"><select style="flex:1" onchange="IS_f('c',+this.value)"><option value="0">Todas as classes</option>${[10, 11, 12, 13].map(c => `<option value="${c}"${F.c === c ? ' selected' : ''}>${clab(c)}</option>`).join('')}</select>
<select style="flex:1" onchange="IS_f('s',this.value)"><option value="">Todas as salas</option>${salas.map(x => `<option${F.s === x ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
<select onchange="IS_f('cu',this.value)"><option value="">Todos os cursos</option>${cursos.map(x => `<option${F.cu === x ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select><div id="slist">${alunoList()}</div>`;
  }
  function publicar() {
    return `<div class="card"><h3>Nova publicação</h3><label>Tipo</label><select id="pk"><option value="comunicado">📢 Comunicado</option><option value="atividade">🎯 Atividade</option></select>
<label>Título</label><input id="pt" maxlength="80"><label>Descrição</label><textarea id="pb" rows="4" maxlength="1000"></textarea><label>Data e hora (opcional)</label><input id="pd" type="datetime-local">
<label class="fbtn"><span class="ic">${ico('camera', 22)}</span><span class="cx"><span class="tt" id="pit">Adicionar imagem</span><small>Opcional</small></span><input type="file" accept="image/*" hidden onchange="IS_img(this.files[0])"></label>
<button class="b" onclick="IS_pub()">Publicar</button> <small style="color:var(--m)">Todos os alunos recebem a notificação.</small></div>
<div class="sep"><b>${S.posts.length}</b> publicações da direção</div>${S.posts.map(p => `<div class="card"><div class="row"><span class="chip">${p.kind === 'atividade' ? '🎯 Atividade' : '📢 Comunicado'}</span><small style="color:var(--m);flex:1">${esc(p.author || '')} · ${dt(p.created_at)}</small>${(ME.role === 'admin' || p.user_id === ME.id) ? `<button class="b r sm" onclick="IS_del(${p.id})">Apagar</button>` : ''}</div>
${p.has_img ? `<img src="/api/events/${p.id}/img?t=${T}" alt="" style="width:100%;border-radius:8px;margin-top:8px">` : ''}<h3 style="margin-top:8px">${esc(p.title)}</h3>${p.starts_at ? `<small style="color:var(--m)">${dt(p.starts_at)}</small>` : ''}<p>${esc(p.body)}</p></div>`).join('') || '<p class="em">Ainda não publicou nada.</p>'}`;
  }
  function draw() {
    const p = $$('staff'); if (!p) return;
    const tabs = [['resumo', 'Resumo'], ['alunos', 'Alunos'], ['publicar', 'Publicar']];
    p.innerHTML = `<div class="sh"><button class="bk" onclick="IS_close()" aria-label="Voltar">‹</button><h2>Direção IMTELC</h2></div><div class="in">
<div class="fl">${tabs.map(([k, t]) => `<button class="b sm ${tab === k ? '' : 's'}" onclick="IS_tab('${k}')">${t}</button>`).join('')}</div>
${msg ? `<p class="warn">${esc(msg)}</p>` : !S ? '<p class="em">A carregar…</p>' : tab === 'resumo' ? resumo() : tab === 'alunos' ? alunos() : publicar()}</div>`;
  }
  async function load() {
    msg = ''; try { S = await api('GET', '/staff/overview'); } catch (e) { msg = e.message; } draw();
  }
  window.IS_open = function () {
    if (!$$('staff')) { const d = document.createElement('div'); d.id = 'staff'; document.body.appendChild(d); }
    $$('staff').classList.add('on'); document.body.style.overflow = 'hidden'; S = null; draw(); load();
  };
  window.IS_close = function () { const p = $$('staff'); if (p) p.classList.remove('on'); document.body.style.overflow = ''; };
  window.IS_tab = t => { tab = t; draw(); };
  window.IS_f = (k, v, soft) => { F[k] = v; if (k === 'c') F.s = ''; if (soft) { const l = $$('slist'); if (l) l.innerHTML = alunoList(); } else draw(); };
  window.IS_img = async f => { if (!f) return; try { PIMG = await shrink(f, 900); const t = $$('pit'); if (t) t.textContent = f.name.length > 26 ? f.name.slice(0, 23) + '…' : f.name; } catch (e) { toast('Não consegui abrir a imagem.'); } };
  window.IS_pub = async function () {
    const b = { kind: $$('pk').value, title: $$('pt').value.trim(), body: $$('pb').value.trim(), starts_at: $$('pd').value ? new Date($$('pd').value).toISOString() : null, image: PIMG };
    if (!b.title) return toast('Escreve o título.');
    try { await api('POST', '/staff/posts', b); PIMG = ''; toast('Publicado ✓'); await load(); } catch (e) { toast(e.message); }
  };
  window.IS_del = async function (id) { if (!confirm('Apagar esta publicação?')) return; try { await api('DELETE', '/staff/posts/' + id); toast('Apagada'); await load(); } catch (e) { toast(e.message); } };
  addEventListener('keydown', e => { if (e.key === 'Escape') IS_close(); });
})();
