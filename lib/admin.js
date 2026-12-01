'use strict';

const { randomBytes } = require('node:crypto');
const numericId = value => /^[1-9]\d*$/.test(String(value)) && Number.isSafeInteger(Number(value)) ? Number(value) : 0;
const roles = ['aluno', 'mod', 'direcao', 'admin'];
const statuses = ['ativo', 'castigado', 'suspenso', 'banido'];
const causes = new Set(['Spam ou publicidade', 'Assédio ou bullying', 'Conteúdo impróprio', 'Fingir ser outra pessoa', 'Outro motivo']);
const schoolDay = "date_trunc('day', now(), 'Africa/Luanda')";
const hidden = ['suspenso', 'banido'];
const actions = new Map([
  ['avisar', { statuses: ['ativo', 'castigado'], set: "avisos=COALESCE(avisos,0)+1,status=CASE WHEN COALESCE(avisos,0)+1>=3 THEN 'castigado' ELSE status END" }],
  ['castigar', { statuses: ['ativo'], set: "status='castigado'" }],
  ['suspender', { statuses: ['ativo', 'castigado'], set: "status='suspenso',session_version=session_version+1" }],
  ['reativar', { statuses: ['castigado', 'suspenso', 'banido'], set: "status='ativo',avisos=0" }],
  ['banir', { statuses: ['ativo', 'castigado', 'suspenso'], founder: true, set: "status='banido',session_version=session_version+1" }],
  ['promover', { roles: ['aluno'], statuses: ['ativo'], founder: true, set: "role='mod'" }],
  ['rebaixar', { roles: ['mod'], founder: true, set: "role='aluno'" }],
  ['tornaradmin', { roles: ['aluno', 'mod', 'direcao'], statuses: ['ativo'], founder: true, set: "role='admin'" }],
  ['tirar', { roles: ['admin'], founder: true, set: "role='aluno'" }],
  ['remover', { founder: true }],
  ['reset-password', {}]
]);
const fail = (status, message) => { throw Object.assign(new Error(message), { adminStatus: status }); };
const text = (value, size) => typeof value === 'string' ? value.trim().slice(0, size) : '';
const pageArgs = query => [Math.max(1, Math.min(25000, numericId(query.page) || 1)), Math.max(1, Math.min(100, numericId(query.limit) || 25))];

module.exports = function mountAdmin({ app, pool, q, auth, adm, wrap, err, io, isOwner, bcrypt, ready }) {
  const schema = ready.then(async () => {
    await q(`CREATE TABLE IF NOT EXISTS administration_audit (
      id bigserial PRIMARY KEY, actor_id bigint NOT NULL, actor_name text NOT NULL,
      action text NOT NULL, target_id bigint, target_name text, detail text NOT NULL DEFAULT '',
      created_at timestamptz NOT NULL DEFAULT now())`);
    await q(`CREATE TABLE IF NOT EXISTS administration_reports (
      id bigserial PRIMARY KEY, reporter_id bigint NOT NULL, reporter_name text NOT NULL,
      target_id bigint NOT NULL, target_name text NOT NULL, kind text NOT NULL, msg_id bigint NOT NULL DEFAULT 0,
      reason text NOT NULL, snippet text NOT NULL DEFAULT '', status text NOT NULL DEFAULT 'aberta',
      created_at timestamptz NOT NULL DEFAULT now(), closed_at timestamptz, closed_by text, resolution text)`);
    await q(`CREATE INDEX IF NOT EXISTS administration_reports_reporter_idx ON administration_reports(reporter_id,created_at DESC)`);
    await q(`CREATE UNIQUE INDEX IF NOT EXISTS administration_reports_open_idx ON administration_reports(reporter_id,target_id,kind,msg_id) WHERE status='aberta'`);
    await q(`CREATE TABLE IF NOT EXISTS administration_settings (
      singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton), reg_open boolean NOT NULL DEFAULT true, dir_code text)`);
    // Existing deployments with no creation timestamp leave historical dates unknown instead of backdating them.
    await q(`ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at timestamptz`);
    await q(`ALTER TABLE users ALTER COLUMN created_at SET DEFAULT now()`);
    await q(`ALTER TABLE users ADD COLUMN IF NOT EXISTS session_version bigint NOT NULL DEFAULT 0`);
  });
  schema.catch(error => console.error('migração administrativa:', error.message));

  async function getSettings(query = q) {
    await schema;
    const [row] = await query('SELECT reg_open,dir_code FROM administration_settings WHERE singleton');
    return { reg_open: row?.reg_open ?? true, dir_code: row?.dir_code ?? process.env.DIRECAO_CODE ?? '' };
  }
  const run = fn => wrap(async (rq, rs) => {
    try { await schema; await fn(rq, rs); }
    catch (error) { if (error.adminStatus) return err(rs, error.adminStatus, error.message); throw error; }
  });
  app.use('/api/admin', (rq, rs, next) => { rs.set('Cache-Control', 'no-store'); next(); });
  const route = (method, path, fn) => app[method]('/api/admin' + path, auth, adm, run(fn));
  const transaction = async fn => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(async (sql, params) => (await client.query(sql, params)).rows);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally { client.release(); }
  };
  const validateActor = (actor, founder) => {
    if (!actor || actor.role !== 'admin' || actor.status !== 'ativo' || (founder && !isOwner(actor))) {
      fail(403, founder ? 'Só o fundador pode fazer isto.' : 'Só administradores ativos podem fazer isto.');
    }
    return actor;
  };
  const lockActor = async (query, id, founder = false) => validateActor((await query(`SELECT id,username,name,role,status FROM users WHERE id=$1 FOR UPDATE`, [id]))[0], founder);
  async function audit(query, actor, action, target, detail = '') {
    await query(`INSERT INTO administration_audit(actor_id,actor_name,action,target_id,target_name,detail) VALUES($1,$2,$3,$4,$5,$6)`,
      [actor.id, actor.name, action, target?.id ?? null, target?.name ?? null, detail]);
  }
  async function list(query, from, select, ordering, params, page, limit) {
    const [{ total }] = await query('SELECT count(*)::int AS total ' + from, params);
    const current = Math.min(page, Math.max(1, Math.ceil(total / limit)));
    const items = await query(`SELECT ${select} ${from} ORDER BY ${ordering} LIMIT $${params.length + 1} OFFSET $${params.length + 2}`, [...params, limit, (current - 1) * limit]);
    return { items, total, page: current, limit };
  }
  const disconnect = (id, event, payload) => {
    if (event) io.to('u' + id).emit(event, payload);
    io.in('u' + id).disconnectSockets(true);
  };

  route('get', '/overview', async (rq, rs) => {
    const [byRole, byStatus, classes, [counts]] = await Promise.all([
      q('SELECT role,count(*)::int n FROM users GROUP BY role'),
      q('SELECT status,count(*)::int n FROM users GROUP BY status'),
      q("SELECT classe,count(*)::int n FROM users WHERE role IN ('aluno','mod') AND classe IS NOT NULL GROUP BY classe ORDER BY classe"),
      q(`SELECT
        (SELECT count(*)::int FROM messages WHERE created_at>=${schoolDay}) chat,
        (SELECT count(*)::int FROM dms WHERE created_at>=${schoolDay}) dms,
        (SELECT count(*)::int FROM group_msgs WHERE created_at>=${schoolDay}) grp,
        (SELECT count(*)::int FROM users WHERE created_at>=now()-interval '7 days') new7,
        (SELECT count(*)::int FROM statuses WHERE expires_at>now()) statuses,
        (SELECT count(*)::int FROM groups) groups,
        (SELECT count(*)::int FROM events) events,
        (SELECT count(*)::int FROM administration_reports WHERE status='aberta') reports`)
    ]);
    const { new7, ...today } = counts;
    const online = new Set([...io.sockets.sockets.values()].map(s => s.u?.id).filter(Boolean)).size;
    rs.json({ roles: byRole, status: byStatus, classes, online, new7, today });
  });
  route('get', '/users', async (rq, rs) => {
    const f = [], params = [];
    function where(sql, val) { params.push(val); f.push(sql.replaceAll('?', '$' + params.length)); }
    const { role, status } = rq.query;
    const search = text(rq.query.q, 100).replace(/^@/, '');
    const id = numericId(rq.query.id);
    if (roles.includes(role)) where('role=?', role);
    if (statuses.includes(status)) where('status=?', status);
    if (id) where('id=?', id);
    if (search) where(`(strpos(translate(lower(name),'áàâãéêíóôõúüç','aaaaeeiooouuc'),translate(lower(?),'áàâãéêíóôõúüç','aaaaeeiooouuc'))>0 OR strpos(lower(username),lower(?))>0)`, search);
    const from = `FROM users${f.length ? ' WHERE ' + f.join(' AND ') : ''}`;
    const select = 'id,username,name,classe,sala,curso,role,status,avisos,created_at';
    // Retain the original array contract for callers without filters/pagination.
    if (!Object.keys(rq.query).some(k => k !== 't')) return rs.json(await q(`SELECT ${select} ${from} ORDER BY id`));
    const result = await list(q, from, select, 'lower(name),id', params, ...pageArgs(rq.query));
    result.items = result.items.map(user => ({ ...user, owner: isOwner(user) }));
    rs.json(result);
  });
  route('get', '/reports', async (rq, rs) => {
    const status = ['aberta', 'resolvida'].includes(rq.query.status) ? rq.query.status : '';
    rs.json(await list(q, `FROM administration_reports${status ? ' WHERE status=$1' : ''}`,
      `id,reporter_name reporter,target_id,target_name target,kind,reason,snippet,status,created_at,closed_at,closed_by,resolution`,
      "(status='aberta') DESC,id DESC", status ? [status] : [], ...pageArgs(rq.query)));
  });
  route('post', '/reports/:id/close', async (rq, rs) => {
    const id = numericId(rq.params.id);
    if (!id) fail(400, 'Denúncia inválida.');
    const resolution = text(rq.body?.reason, 250);
    await transaction(async query => {
      const actor = await lockActor(query, rq.u.id);
      const [report] = await query(`UPDATE administration_reports SET status='resolvida',closed_at=now(),closed_by=$2,resolution=$3 WHERE id=$1 AND status='aberta' RETURNING target_id,target_name`, [id, actor.name, resolution]);
      if (!report) fail(409, 'Esta denúncia já foi resolvida ou não existe.');
      await audit(query, actor, 'resolver-denuncia', { id: report.target_id, name: report.target_name }, `Denúncia #${id}${resolution ? ': ' + resolution : ''}`);
    });
    rs.json({ ok: 1 });
  });
  route('get', '/log', async (rq, rs) => {
    const action = text(rq.query.action, 40);
    rs.json(await list(q, `FROM administration_audit${action ? ' WHERE action=$1' : ''}`,
      'id,actor_name admin,action,target_id,target_name target,detail,created_at', 'id DESC', action ? [action] : [], ...pageArgs(rq.query)));
  });
  route('delete', '/message/:id', async (rq, rs) => {
    const id = numericId(rq.params.id);
    if (!id) fail(400, 'Mensagem inválida.');
    await transaction(async query => {
      const actor = await lockActor(query, rq.u.id);
      const [message] = await query('DELETE FROM messages WHERE id=$1 RETURNING user_id', [id]);
      if (!message) fail(404, 'Mensagem não encontrada.');
      const [author] = await query('SELECT id,name FROM users WHERE id=$1', [message.user_id]);
      await audit(query, actor, 'apagar-mensagem', author || { id: message.user_id }, `Mensagem #${id} · Chat geral`);
    });
    io.emit('del', id);
    rs.json({ ok: 1 });
  });
  route('get', '/appsettings', async (rq, rs) => {
    const settings = await getSettings();
    rs.json({ reg_open: settings.reg_open, dir_configured: !!settings.dir_code, can_edit: isOwner(rq.u) && rq.u.status === 'ativo' });
  });
  route('post', '/appsettings/reveal-code', async (rq, rs) => {
    const settings = await transaction(async query => {
      const actor = await lockActor(query, rq.u.id, true);
      const result = await getSettings(query);
      await audit(query, actor, 'consultar-codigo');
      return result;
    });
    rs.json({ dir_code: settings.dir_code });
  });
  route('put', '/appsettings', async (rq, rs) => {
    const body = rq.body || {};
    const registration = body.reg_open;
    const code = body.generate === true ? randomBytes(16).toString('hex') : body.dir_code;
    if ((registration === undefined && code === undefined) || (registration !== undefined && typeof registration !== 'boolean') ||
        (code !== undefined && (typeof code !== 'string' || code.length < 6 || code.length > 64 || /\s/.test(code)))) fail(400, 'Código inválido (6 a 64 caracteres sem espaços) ou ajuste inválido.');
    const settings = await transaction(async query => {
      const actor = await lockActor(query, rq.u.id, true);
      await query(`INSERT INTO administration_settings(singleton,reg_open,dir_code) VALUES(true,COALESCE($1,true),$2)
        ON CONFLICT(singleton) DO UPDATE SET reg_open=COALESCE($1,administration_settings.reg_open),dir_code=COALESCE($2,administration_settings.dir_code)`, [registration ?? null, code ?? null]);
      if (registration !== undefined) await audit(query, actor, registration ? 'abrir-inscricoes' : 'fechar-inscricoes');
      if (code !== undefined) await audit(query, actor, 'alterar-codigo');
      return getSettings(query);
    });
    rs.json({ reg_open: settings.reg_open, dir_configured: !!settings.dir_code, can_edit: true });
  });

  route('post', '/:id/:action', async (rq, rs) => {
    const id = numericId(rq.params.id), action = rq.params.action, spec = actions.get(action);
    if (!id || !spec) fail(400, 'Ação ou utilizador inválido.');
    if (id === rq.u.id) fail(403, 'Não podes moderar a tua própria conta.');
    const reason = text(rq.body?.reason, 250);
    if (reason.length < 3) fail(400, 'Indica um motivo (3 a 250 caracteres).');
    const password = action === 'reset-password' ? randomBytes(18).toString('base64url') : null;
    const hash = password ? await bcrypt.hash(password, 10) : null;
    let changed;
    try {
      changed = await transaction(async query => {
        const rows = await query('SELECT id,username,name,role,status,avisos FROM users WHERE id=ANY($1::bigint[]) ORDER BY id FOR UPDATE', [[rq.u.id, id]]);
        const actor = validateActor(rows.find(u => Number(u.id) === Number(rq.u.id)), spec.founder);
        const target = rows.find(u => Number(u.id) === id);
        if (!target) fail(404, 'Utilizador não encontrado.');
        if (isOwner(target) || (target.role === 'admin' && !(isOwner(actor) && ['tirar', 'reset-password'].includes(action)))) {
          fail(403, 'Esta conta está protegida.');
        }
        if ((spec.roles && !spec.roles.includes(target.role)) || (spec.statuses && !spec.statuses.includes(target.status))) {
          fail(409, 'A ação não se aplica ao estado atual desta conta.');
        }
        if (target.status === 'banido' && !isOwner(actor)) fail(403, 'Só o fundador pode alterar uma conta banida.');
        if (action === 'remover' && rq.body?.confirm_username !== target.username) fail(400, 'Confirma o nome de utilizador para remover a conta.');
        let updated;
        if (action === 'remover') await query('DELETE FROM users WHERE id=$1', [id]);
        else if (password) await query('UPDATE users SET pass_hash=$2 WHERE id=$1', [id, hash]);
        else [updated] = await query(`UPDATE users SET ${spec.set} WHERE id=$1 RETURNING status,role,avisos`, [id]);
        const changes = updated ? ['role', 'status', 'avisos'].filter(k => target[k] !== updated[k]).map(k => `${target[k] ?? '—'} → ${updated[k] ?? '—'}`).join(' · ') : '';
        await audit(query, actor, action, target, changes ? `${changes} — ${reason}` : reason);
        return { target, updated };
      });
    } catch (error) {
      if (error.code === '23503') fail(409, 'A conta tem conteúdo associado que impede a remoção. Suspende ou bane a conta em alternativa.');
      throw error;
    }
    if (['suspender', 'banir', 'remover'].includes(action)) disconnect(id, 'kick');
    else if (password) disconnect(id, 'kick', 'A tua palavra-passe foi reposta. Contacta a administração.');
    else if (changed.updated?.status === 'castigado' && changed.target.status !== 'castigado') io.to('u' + id).emit('blocked');
    io.emit('refresh');
    rs.json(password ? { ok: 1, password } : { ok: 1 });
  });

  app.post('/api/report', auth, run(async (rq, rs) => {
    const body = rq.body || {};
    const target = numericId(body.target_id), message = numericId(body.msg_id), kind = body.kind || 'profile', reason = text(body.reason, 70);
    if (!target || target === Number(rq.u.id) || !causes.has(reason) || !['profile','msg','dm','grp'].includes(kind) || (kind !== 'profile' && !message)) fail(400, 'Indica uma denúncia válida.');
    const result = await transaction(async query => {
      const [reporter] = await query(`SELECT id,name,status FROM users WHERE id=$1 FOR UPDATE`, [rq.u.id]);
      if (!reporter || hidden.includes(reporter.status)) fail(401, 'Sessão expirada.');
      const id = kind === 'profile' ? 0 : message;
      if ((await query(`SELECT 1 FROM administration_reports WHERE reporter_id=$1 AND target_id=$2 AND kind=$3 AND msg_id=$4 AND status='aberta'`, [reporter.id, target, kind, id])).length) return { ok: 1 };
      const [{ n }] = await query(`SELECT count(*)::int n FROM administration_reports WHERE reporter_id=$1 AND created_at>now()-interval '1 hour'`, [reporter.id]);
      if (n >= 10) fail(429, 'Demasiadas denúncias. Tenta novamente mais tarde.');
      const [user] = await query('SELECT id,name FROM users WHERE id=$1', [target]);
      if (!user) fail(404, 'O utilizador já não existe.');
      let snippet = '';
      if (kind !== 'profile') {
        const sql = { msg: 'SELECT body FROM messages WHERE id=$1 AND user_id=$2',
          dm: 'SELECT body FROM dms WHERE id=$1 AND from_id=$2 AND to_id=$3',
          grp: 'SELECT m.body FROM group_msgs m JOIN group_members x ON x.group_id=m.group_id WHERE m.id=$1 AND m.user_id=$2 AND x.user_id=$3' }[kind];
        const [row] = await query(sql, kind === 'msg' ? [message, target] : [message, target, reporter.id]);
        if (!row) fail(404, 'A mensagem já não está disponível para denúncia.');
        snippet = /^(🎤audio:|::stk:|data:)/.test(row.body) ? 'Anexo de mensagem' : text(row.body, 200);
      }
      await query(`INSERT INTO administration_reports(reporter_id,reporter_name,target_id,target_name,kind,msg_id,reason,snippet) VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,
        [reporter.id, reporter.name, user.id, user.name, kind, id, reason, snippet]);
      return { ok: 1 };
    });
    rs.json(result);
  }));
  app.put('/api/password', auth, run(async (rq, rs) => {
    rs.set('Cache-Control', 'no-store');
    const { old, new: next } = rq.body || {};
    if (typeof old !== 'string' || Buffer.byteLength(old) > 1024 || typeof next !== 'string' || next.length < 6 || Buffer.byteLength(next) > 72 || next === old) {
      fail(400, 'Usa uma palavra-passe diferente, com 6 ou mais caracteres e até 72 bytes.');
    }
    if (!(await bcrypt.compare(old, rq.u.pass_hash))) fail(403, 'A palavra-passe atual está incorreta.');
    const hash = await bcrypt.hash(next, 10);
    const [updated] = await q('UPDATE users SET pass_hash=$3 WHERE id=$1 AND pass_hash=$2 RETURNING id', [rq.u.id, rq.u.pass_hash, hash]);
    if (!updated) fail(409, 'A palavra-passe já foi alterada. Volta a entrar.');
    disconnect(rq.u.id);
    rs.json({ ok: 1 });
  }));
  return getSettings;
};
