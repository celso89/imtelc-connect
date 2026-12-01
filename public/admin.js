/* IMTELC Connect · painel de administração */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const H = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const dateFmt = new Intl.DateTimeFormat('pt-PT', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Luanda' });
  const date = value => value && Number.isFinite(Date.parse(value)) ? dateFmt.format(new Date(value)) : '—';
  const n = value => Number(value || 0).toLocaleString('pt-PT');
  const ROLE = { aluno: 'Aluno', mod: 'Moderador', direcao: 'Direção', admin: 'Administrador' };
  const STATUS = { ativo: 'Ativo', castigado: 'Castigado', suspenso: 'Suspenso', banido: 'Banido' };
  const ACTION = {
    avisar: ['Registar aviso', 'Ao terceiro aviso, a conta fica castigada.'],
    castigar: ['Castigar', 'A conta continua acessível, mas perde a capacidade de enviar mensagens.'],
    suspender: ['Suspender', 'A sessão será terminada e a conta não poderá entrar até ser reativada.'],
    reativar: ['Reativar', 'A conta poderá voltar a entrar e os avisos serão limpos.'],
    banir: ['Banir', 'A sessão será terminada. Só o fundador pode reativar uma conta banida.'],
    promover: ['Promover a moderador', 'A conta receberá permissões de moderação.'],
    rebaixar: ['Retirar moderação', 'A conta volta à função de aluno.'],
    tornaradmin: ['Conceder administração', 'A conta receberá acesso ao painel e às denúncias.'],
    tirar: ['Retirar administração', 'A conta volta à função de aluno.'],
    remover: ['Remover definitivamente', 'A conta será removida. O histórico de moderação é mantido. Esta ação não pode ser desfeita.'],
    'reset-password': ['Repor palavra-passe', 'A sessão atual termina. Será criada uma palavra-passe que deves entregar à pessoa por um canal seguro.'],
    'resolver-denuncia': ['Resolver denúncia'], 'abrir-inscricoes': ['Abrir inscrições'], 'fechar-inscricoes': ['Fechar inscrições'],
    'alterar-codigo': ['Alterar código da direção'], 'consultar-codigo': ['Consultar código da direção'],
    'apagar-mensagem': ['Apagar mensagem no chat geral']
  };
  const TAB = {
    resumo: ['Visão geral', 'Acompanha a comunidade escolar e as denúncias em aberto.'],
    users: ['Utilizadores', 'Encontra contas e gere o acesso, os avisos e as permissões.'],
    reports: ['Denúncias', 'Analisa os casos enviados pela comunidade escolar.'],
    log: ['Registo', 'Consulta o histórico de ações administrativas. Os horários são de Angola.'],
    aj: ['Ajustes', 'Gere o acesso de novos alunos e o registo da direção.']
  };
  const REPORT = { aberta: 'Em aberto', resolvida: 'Resolvida' };
  const KIND = { profile: 'Perfil', msg: 'Chat geral', dm: 'Mensagem privada', grp: 'Grupo' };
  const destructive = new Set(['castigar', 'suspender', 'banir', 'remover', 'tirar']);
  let root, tab, data, overview, filters, focusBefore, sequence = 0, opening = 0, timer;
  const active = () => !!root?.classList.contains('on');
  const elem = name => document.createElement(name);
  const button = (label, action, options = '') => `<button type="button" class="ad-button ${options}" data-do="${action}">${label}</button>`;
  const tag = (value, style = '') => `<span class="ad-tag ${style}">${H(value)}</span>`;
  const select = (label, key, values, current, first) => `<label>${label}<select data-filter="${key}"><option value="">${first}</option>${Object.entries(values).map(([k,v]) => `<option value="${H(k)}"${k === current ? ' selected' : ''}>${H(v)}</option>`).join('')}</select></label>`;
  const card = (title, body) => `<section class="ad-card"><h3>${title}</h3>${body}</section>`;
  const empty = (title, detail, action = '') => `<div class="ad-empty"><strong>${title}</strong><p>${detail}</p>${action}</div>`;
  const say = message => { const node = byId('ad-notice'); if (node) node.textContent = message; };

  function allowed(u) {
    if (Number(u.id) === Number(ME.id) || u.owner || ME.status !== 'ativo') return [];
    const founder = ME.owner;
    if (u.role === 'admin') return founder ? ['tirar', 'reset-password'] : [];
    if (u.status === 'banido' && !founder) return [];
    const result = [];
    if (['ativo', 'castigado'].includes(u.status)) result.push('avisar');
    if (u.status === 'ativo') result.push('castigar');
    if (['ativo', 'castigado'].includes(u.status)) result.push('suspender');
    if (u.status !== 'ativo') result.push('reativar');
    result.push('reset-password');
    if (founder) {
      if (u.role === 'aluno' && u.status === 'ativo') result.push('promover');
      if (u.role === 'mod') result.push('rebaixar');
      if (u.status === 'ativo') result.push('tornaradmin');
      if (u.status !== 'banido') result.push('banir');
      result.push('remover');
    }
    return result;
  }
  function summary() {
    const t = data.today, total = data.roles.reduce((sum, row) => sum + row.n, 0);
    const studentTotal = data.classes.reduce((sum, row) => sum + row.n, 0);
    const tile = (label, value, caption) => `<div class="ad-metric"><span>${label}</span><strong>${n(value)}</strong><small>${caption}</small></div>`;
    const bars = (rows, denom) => rows.length ? rows.map(([label, count]) => `<div class="ad-bar"><div><span>${H(label)}</span><b>${n(count)}</b></div><div class="ad-track" aria-hidden="true"><i style="width:${denom ? Math.round(count * 100 / denom) : 0}%"></i></div></div>`).join('') : '<p class="ad-muted">Sem dados para apresentar.</p>';
    return `<div class="ad-metrics">${tile('Utilizadores', total, `${n(data.new7)} novas contas nos últimos 7 dias`)}${tile('Online agora', data.online, 'Contas ligadas neste momento')}${tile('Mensagens hoje', t.chat + t.dms + t.grp, 'Chat geral, privadas e grupos')}${tile('Denúncias em aberto', t.reports, 'Por analisar')}</div>
      <div class="ad-report-strip"><div><strong>Fila de moderação</strong><p>${t.reports ? 'Há denúncias à espera de análise.' : 'Não há denúncias em aberto.'}</p></div>${button('Ver denúncias', 'queue', 'ad-primary')}</div>
      <div class="ad-columns">${card('Contas por função', bars(Object.entries(ROLE).map(([k,v]) => [v, data.roles.find(r => r.role === k)?.n || 0]), total))}
      ${card('Estado das contas', bars(Object.entries(STATUS).map(([k,v]) => [v, data.status.find(r => r.status === k)?.n || 0]), total))}
      ${card('Alunos por classe', bars(data.classes.map(c => [c.classe + 'ª classe', c.n]), studentTotal))}
      ${card('Atividade da comunidade', `<dl class="ad-dl"><dt>Mensagens no chat geral</dt><dd>${n(t.chat)}</dd><dt>Mensagens privadas</dt><dd>${n(t.dms)}</dd><dt>Mensagens de grupo</dt><dd>${n(t.grp)}</dd><dt>Estados ativos</dt><dd>${n(t.statuses)}</dd><dt>Grupos</dt><dd>${n(t.groups)}</dd><dt>Eventos e comunicados</dt><dd>${n(t.events)}</dd></dl>`)}</div>`;
  }
  function controls() {
    if (tab === 'users') return `<div class="ad-filters ad-users-filters"><label>Procurar<input type="search" data-filter="q" maxlength="100" placeholder="Nome ou @utilizador" value="${H(filters.q)}"></label>${select('Função', 'role', ROLE, filters.role, 'Todas as funções')}${select('Estado', 'status', STATUS, filters.status, 'Todos os estados')}${button('Limpar filtros', 'clear')}</div>${filters.id ? `<div class="ad-report-strip"><span>A ver o perfil indicado na denúncia.</span>${button('Ver todos', 'clear')}</div>` : ''}`;
    if (tab === 'reports') return `<div class="ad-filters">${select('Estado da denúncia', 'status', REPORT, filters.status, 'Todos os estados')}</div>`;
    if (tab === 'log') return `<div class="ad-filters">${select('Tipo de ação', 'action', Object.fromEntries(Object.entries(ACTION).map(([k,v]) => [k,v[0]])), filters.action, 'Todas as ações')}</div>`;
    return '';
  }
  function page(label) {
    const pages = Math.max(1, Math.ceil(data.total / data.limit));
    return `<div class="ad-page"><span>${n(data.total)} ${label}</span>${pages > 1 ? `<div><button type="button" class="ad-button" data-do="prev" ${data.page <= 1 ? 'disabled' : ''} aria-label="Página anterior">‹</button><span>${data.page} / ${pages}</span><button type="button" class="ad-button" data-do="next" ${data.page >= pages ? 'disabled' : ''} aria-label="Página seguinte">›</button></div>` : ''}</div>`;
  }
  function users() {
    return page(data.total === 1 ? 'conta' : 'contas') + (data.items.map(u => {
      const applicable = allowed(u), id = Number(u.id);
      return `<details class="ad-card ad-user" data-id="${id}" ${Number(filters.id) === id ? 'open' : ''}><summary><span class="ad-avatar">${H((u.name || '?').trim().slice(0, 2).toUpperCase())}</span><span class="ad-user-name"><strong>${H(u.name)}</strong><small>@${H(u.username)} · ${H(ROLE[u.role] || u.role)}</small></span>${tag(STATUS[u.status] || u.status, u.status === 'ativo' ? 'ad-good' : 'ad-alert')}${u.avisos ? tag(n(u.avisos) + (u.avisos === 1 ? ' aviso' : ' avisos')) : ''}<span class="ad-chevron" aria-hidden="true">⌄</span></summary>
      <div class="ad-user-body"><dl class="ad-dl"><dt>Identificador</dt><dd>#${id}${Number(ME.id) === id ? ' · A tua conta' : u.owner ? ' · Fundador' : ''}</dd>${['aluno','mod'].includes(u.role) ? `<dt>Turma</dt><dd>${H(u.classe ? u.classe + 'ª classe' : '—')}${u.sala ? ' · Sala ' + H(u.sala) : ''}</dd><dt>Curso</dt><dd>${H(u.curso || '—')}</dd>` : ''}<dt>Registo</dt><dd>${H(date(u.created_at))}</dd><dt>Avisos</dt><dd>${n(u.avisos)}</dd></dl>
      ${applicable.length ? `<div class="ad-actions">${applicable.map(a => `<button class="ad-button ${destructive.has(a) ? 'ad-danger' : ''}" type="button" data-do="moderate" data-action="${a}">${ACTION[a][0]}</button>`).join('')}</div>` : '<p class="ad-muted">Sem ações disponíveis para esta conta.</p>'}</div></details>`;
    }).join('') || empty('Nenhuma conta encontrada', 'Experimenta outros filtros ou pesquisa por nome de utilizador.', button('Limpar filtros', 'clear')));
  }
  function reports() {
    return page(data.total === 1 ? 'denúncia' : 'denúncias') + (data.items.map(r => `<article class="ad-card ad-report" data-id="${Number(r.id)}"><div class="ad-report-head">${tag(REPORT[r.status] || r.status, r.status === 'aberta' ? 'ad-alert' : 'ad-good')}${tag(KIND[r.kind] || r.kind)}<time datetime="${H(r.created_at)}">${H(date(r.created_at))}</time></div><h3>${H(r.target)}</h3><p class="ad-muted">Denúncia #${n(r.id)} · Enviada por ${H(r.reporter)}</p><p><strong>Motivo:</strong> ${H(r.reason)}</p>${r.snippet ? `<blockquote>${H(r.snippet)}</blockquote>` : ''}${r.closed_at ? `<p class="ad-muted">Resolvida por ${H(r.closed_by)} em ${H(date(r.closed_at))}${r.resolution ? ' · ' + H(r.resolution) : ''}</p>` : ''}<div class="ad-actions">${r.status === 'aberta' && ME.status === 'ativo' ? button('Marcar como resolvida', 'resolve', 'ad-primary') : ''}${button('Ver conta', 'view-account')}</div></article>`).join('') || empty('Nenhuma denúncia', 'Não há denúncias para este filtro.'));
  }
  function log() {
    return page(data.total === 1 ? 'ação' : 'ações') + (data.items.length ? `<ol class="ad-timeline">${data.items.map(row => `<li class="ad-card"><div><h3>${H(ACTION[row.action]?.[0] || row.action)}</h3><time datetime="${H(row.created_at)}">${H(date(row.created_at))}</time></div><p><strong>${H(row.admin)}</strong>${row.target ? ' · ' + H(row.target) : ''}</p>${row.detail ? `<p class="ad-muted">${H(row.detail)}</p>` : ''}</li>`).join('')}</ol>` : empty('Sem ações registadas', 'As ações administrativas aparecem aqui depois de efetuadas.'));
  }
  function settings() {
    return `<div class="ad-columns">${card('Inscrições de alunos', `${tag(data.reg_open ? 'Abertas' : 'Fechadas', data.reg_open ? 'ad-good' : 'ad-alert')}<p>Fechar as inscrições impede novos registos de alunos. As contas existentes não são afetadas.</p>${data.can_edit ? button(data.reg_open ? 'Fechar inscrições' : 'Abrir inscrições', 'registration') : ''}`)}${card('Código da direção', `${tag(data.dir_configured ? 'Configurado' : 'Não definido')}<p>Este código permite criar contas da direção. Partilha-o apenas com pessoas autorizadas.</p>${data.can_edit ? `<div class="ad-actions">${data.dir_configured ? button('Consultar código', 'reveal') : ''}${button('Definir código', 'edit-code')}${button('Gerar novo', 'generate-code')}</div>` : ''}`)}</div>${data.can_edit ? '' : '<p class="ad-muted">Só o fundador pode alterar estes ajustes.</p>'}`;
  }
  const views = { resumo: summary, users, reports, log, aj: settings };

  function navigation() {
    const count = overview?.today?.reports;
    byId('ad-nav').innerHTML = Object.entries(TAB).map(([key,[title]]) => `<button type="button" class="ad-tab" data-do="tab" data-tab="${key}" ${key === tab ? 'aria-current="page"' : ''}>${title}${key === 'reports' && count ? `<span class="ad-count">${n(count)}</span>` : ''}</button>`).join('');
  }
  function renderShell() {
    navigation();
    byId('ad-control').innerHTML = `<h1 tabindex="-1" id="ad-title">${TAB[tab][0]}</h1><p>${TAB[tab][1]}</p>${controls()}`;
  }
  const showBusy = () => { const node = byId('ad-results'); node.setAttribute('aria-busy', 'true'); node.innerHTML = '<div class="ad-empty">A carregar…</div>'; };
  async function load() {
    const ticket = ++sequence, current = tab, params = new URLSearchParams();
    if (['users', 'reports', 'log'].includes(tab)) Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, value); });
    showBusy();
    try {
      const endpoint = ({ resumo: 'overview', aj: 'appsettings' })[current] || current;
      const response = await api('GET', '/admin/' + endpoint + (params.size ? '?' + params : ''));
      if (!active() || ticket !== sequence || !ME) return;
      data = response;
      if (tab === 'resumo') { overview = data; navigation(); }
      if (data.page) filters.page = data.page;
      byId('ad-results').innerHTML = views[tab]();
    } catch (error) {
      if (!active() || ticket !== sequence) return;
      byId('ad-results').innerHTML = empty('Não foi possível carregar', H(error.message), button('Tentar novamente', 'reload', 'ad-primary'));
    } finally {
      if (active() && ticket === sequence) byId('ad-results').removeAttribute('aria-busy');
    }
  }
  async function refreshBadge() {
    const generation = opening;
    try {
      const value = await api('GET', '/admin/overview');
      if (active() && generation === opening && ME) { overview = value; navigation(); }
    } catch { /* the overview tab handles its own load errors */ }
  }
  function switchTab(next, preset = {}, focus = true) {
    clearTimeout(timer);
    tab = next;
    filters = { page: 1, ...(tab === 'reports' ? { status: 'aberta' } : {}), ...preset };
    data = null;
    say('');
    renderShell();
    if (focus) byId('ad-title').focus();
    byId('ad-main').scrollTop = 0;
    load();
  }
  function handleFilter(event) {
    const key = event.target.dataset.filter;
    if (!key || (event.type === 'input') !== (key === 'q')) return;
    filters[key] = event.target.value;
    filters.page = 1;
    clearTimeout(timer);
    ++sequence;
    showBusy();
    if (key === 'q') timer = setTimeout(load, 260); else load();
  }
  function dialog(title, description, inner, submitLabel, onSubmit, danger = false) {
    const node = byId('ad-dialog');
    if (node.open) node.close();
    node.innerHTML = `<form><h2 id="ad-dialog-title">${H(title)}</h2><p>${H(description)}</p>${inner}<p class="ad-dialog-error" role="alert"></p><div class="ad-actions">${button(onSubmit ? 'Cancelar' : 'Fechar', 'dialog-close')}${onSubmit ? `<button class="ad-button ${danger ? 'ad-danger ad-danger-solid' : 'ad-primary'}" type="submit">${H(submitLabel)}</button>` : ''}</div></form>`;
    const form = node.querySelector('form');
    form.onsubmit = async e => {
      e.preventDefault();
      if (!onSubmit || form.dataset.busy) return;
      form.dataset.busy = '1';
      form.querySelectorAll('button').forEach(b => b.disabled = true);
      form.querySelector('.ad-dialog-error').textContent = '';
      const generation = opening;
      try {
        const success = await onSubmit(Object.fromEntries(new FormData(form)));
        if (!active() || generation !== opening || !ME) return;
        node.close();
        if (success) success();
      } catch (err) {
        form.querySelector('.ad-dialog-error').textContent = err.message;
      } finally {
        delete form.dataset.busy;
        form.querySelectorAll('button').forEach(b => b.disabled = false);
      }
    };
    node.showModal();
  }
  const reasonField = required => `<label>${required ? 'Motivo (obrigatório)' : 'Nota de resolução (opcional)'}<textarea rows="3" name="reason" maxlength="250" ${required ? 'required minlength="3"' : ''}></textarea></label><small class="ad-muted">Esta nota fica no registo. Não incluas dados sensíveis.</small>`;
  function secret(title, description, value) {
    dialog(title, description, `<div class="ad-secret">${H(value)}</div>${button('Copiar', 'copy-secret')}`);
  }
  function moderation(id, action) {
    const user = data?.items.find(u => Number(u.id) === id);
    if (!user || !allowed(user).includes(action)) return;
    const [title, message] = ACTION[action];
    dialog(title, `${user.name} (@${user.username}) · ${message}`, reasonField(true) + (action === 'remover' ? `<label>Escreve ${H(user.username)} para confirmar<input name="confirm_username" autocomplete="off" required></label>` : ''), title, async fields => {
      if (fields.reason.trim().length < 3) throw new Error('Indica um motivo com pelo menos 3 caracteres.');
      if (action === 'remover' && fields.confirm_username !== user.username) throw new Error('O nome de utilizador escrito não corresponde.');
      const r = await api('POST', `/admin/${id}/${action}`, fields);
      return () => { load(); refreshBadge(); say('Ação registada.'); if (r.password) secret('Palavra-passe gerada', 'Entrega-a por um canal seguro e pede que seja alterada em Configurações › Conta. Não será mostrada de novo.', r.password); };
    }, destructive.has(action));
  }
  async function settingAction(action) {
    if (!data?.can_edit) return;
    if (action === 'reveal') {
      const generation = opening;
      try {
        const result = await api('POST', '/admin/appsettings/reveal-code');
        if (active() && generation === opening && tab === 'aj') secret('Código da direção', 'Partilha este código apenas com pessoas autorizadas.', result.dir_code);
      } catch (e) { if (generation === opening) say(e.message); }
      return;
    }
    const registration = action === 'registration' ? !data.reg_open : null;
    const edit = action === 'edit-code';
    const title = registration === null ? edit ? 'Definir código' : 'Gerar novo código' : registration ? 'Abrir inscrições' : 'Fechar inscrições';
    dialog(title, registration === null ? 'O código anterior deixa de funcionar. As contas existentes não são afetadas.' : 'Esta mudança só afeta novos registos de alunos.', edit ? '<label>Novo código<input type="text" name="code" required minlength="6" maxlength="64" autocomplete="off" spellcheck="false" aria-describedby="ad-code-tip"></label><small id="ad-code-tip" class="ad-muted">6 a 64 caracteres, sem espaços.</small>' : '', title, async fields => {
      await api('PUT', '/admin/appsettings', registration !== null ? { reg_open: registration } : edit ? { dir_code: fields.code?.trim() } : { generate: true });
      return () => { load(); say(registration === null ? 'Código atualizado. Usa «Consultar código» para o ver.' : 'Inscrições atualizadas.'); };
    });
  }
  function click(event) {
    const b = event.target.closest('[data-do]');
    if (!b || !root.contains(b)) return;
    const id = Number(b.closest('[data-id]')?.dataset.id);
    switch (b.dataset.do) {
      case 'exit': window.IS_aclose(); break;
      case 'tab': switchTab(b.dataset.tab); break;
      case 'queue': switchTab('reports'); break;
      case 'reload': load(); if (tab !== 'resumo') refreshBadge(); break;
      case 'clear': switchTab('users'); byId('ad-control').querySelector('input')?.focus(); break;
      case 'prev': case 'next': filters.page = data.page + (b.dataset.do === 'next' ? 1 : -1); byId('ad-title').focus(); load(); break;
      case 'moderate': moderation(id, b.dataset.action); break;
      case 'view-account': {
        const r = data.items.find(row => Number(row.id) === id);
        if (r) switchTab('users', { id: r.target_id });
        break;
      }
      case 'resolve': dialog('Resolver denúncia', 'O caso sai da fila em aberto. Esta ação não altera a conta denunciada.', reasonField(false), 'Marcar como resolvida', async fields => {
        await api('POST', `/admin/reports/${id}/close`, fields);
        return () => { load(); refreshBadge(); say('Denúncia resolvida.'); };
      }); break;
      case 'registration': case 'edit-code': case 'generate-code': case 'reveal': settingAction(b.dataset.do); break;
      case 'dialog-close': byId('ad-dialog').close(); break;
      case 'copy-secret': {
        const value = byId('ad-dialog').querySelector('.ad-secret').textContent;
        const live = byId('ad-dialog').querySelector('.ad-dialog-error');
        navigator.clipboard?.writeText ? navigator.clipboard.writeText(value).then(() => { live.textContent = 'Copiado.'; }).catch(() => { live.textContent = 'Não foi possível copiar. Seleciona o texto para copiar manualmente.'; }) : live.textContent = 'Seleciona o texto para copiar manualmente.';
        break;
      }
    }
  }
  function build() {
    root = elem('section');
    root.id = 'imtelc-admin';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Administração');
    root.innerHTML = `<div class="ad-header">${button('<span aria-hidden="true">‹</span> Voltar', 'exit')}<div><strong>Administração</strong><small>IMTELC CONNECT</small></div>${button('Atualizar', 'reload')}</div><div class="ad-layout"><div class="ad-nav" id="ad-nav" role="navigation" aria-label="Secções da administração"></div><div class="ad-main" id="ad-main"><div class="ad-inner"><div class="ad-control" id="ad-control"></div><p class="ad-notice" id="ad-notice" role="status"></p><div id="ad-results" aria-live="polite"></div></div></div></div><dialog id="ad-dialog" aria-labelledby="ad-dialog-title"></dialog>`;
    document.body.append(root);
    root.addEventListener('click', click);
    root.addEventListener('input', handleFilter);
    root.addEventListener('change', handleFilter);
    const dlg = byId('ad-dialog');
    dlg.addEventListener('close', () => { if (!dlg.open) dlg.replaceChildren(); });
    dlg.addEventListener('cancel', event => { if (dlg.querySelector('form')?.dataset.busy) event.preventDefault(); });
  }
  window.IS_adminOpen = () => {
    if (typeof ME === 'undefined' || ME?.role !== 'admin' || active()) return;
    if (!root) build();
    focusBefore = document.activeElement;
    opening++;
    overview = null;
    root.classList.add('on');
    document.body.classList.add('ad-open');
    switchTab('resumo');
  };
  window.IS_aclose = () => {
    if (!active()) return;
    clearTimeout(timer);
    opening++; sequence++;
    const dlg = byId('ad-dialog');
    if (dlg.open) dlg.close();
    dlg.replaceChildren();
    root.classList.remove('on');
    document.body.classList.remove('ad-open');
    data = overview = null;
    byId('ad-results').replaceChildren();
    say('');
    if (focusBefore?.isConnected) focusBefore.focus();
  };
  window.addEventListener('imtelc:logout', window.IS_aclose);
  window.addEventListener('keydown', event => {
    if (!active() || byId('ad-dialog').open) return;
    if (event.key === 'Escape') { event.preventDefault(); window.IS_aclose(); }
    if (event.key === 'Tab') {
      const nodes = [...root.querySelectorAll('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), summary')].filter(el => el.getClientRects().length);
      const first = nodes[0], last = nodes.at(-1);
      if (!root.contains(document.activeElement) || (event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) {
        event.preventDefault(); (event.shiftKey ? last : first)?.focus();
      }
    }
  });
})();
