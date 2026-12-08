const express = require('express'), http = require('http'), { Server } = require('socket.io'), pg = require('pg'), bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken'), path = require('path');
pg.types.setTypeParser(20, v => +v);
const dir = __dirname, SECRET = process.env.JWT_SECRET || 'muda-este-segredo', OWNER = (process.env.OWNER_NAME || 'Celso Martinho').toLowerCase();
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 10 }); pool.on('error', e => console.error(e.message));
const q = async (s, a = []) => (await pool.query(s, a)).rows;
// ---- Notificações push (chegam mesmo com o site fechado) ----
let wp = null; try { wp = require('web-push'); wp.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:celsomartinho.008@gmail.com', process.env.VAPID_PUBLIC, process.env.VAPID_PRIVATE); } catch (e) { console.error('push desligado:', e.message); wp = null; }
const preview = b => { const r = /^↩️ Estado (?:\d+ (?:foto|txt) )?“[^”]*”: ([\s\S]*)$/.exec(String(b)); return r ? 'Respondeu ao teu estado: ' + r[1].slice(0, 80) : pv0(b); }, pv0 = b => /^🔒1x:/.test(b) ? '🔒 Mensagem de visualização única' : /^🎤audio:/.test(b) ? '🎤 Mensagem de voz' : /^::stk:/.test(b) ? '🖼️ Sticker' : String(b).slice(0, 100);
// ---- Notificações nativas do APK: caixa de entrada em memória + long-polling (não toca na base de dados) ----
const inbox = new Map(), waiters = new Map(); let nseq = Date.now() * 1000;
const enq = (ids, p) => { try { for (const id of ids) { const l = inbox.get(id) || []; l.push({ n: ++nseq, title: p.title, body: p.body, tag: p.tag || '', at: Date.now() }); while (l.length > 60) l.shift(); inbox.set(id, l); const w = waiters.get(id); if (w) { waiters.delete(id); w.forEach(f => f()); } } } catch (e) { console.error('enq:', e.message); } };
setInterval(() => { const lim = Date.now() - 600000; for (const [id, l] of inbox) { const k = l.filter(x => x.at > lim); k.length ? inbox.set(id, k) : inbox.delete(id); } }, 60000);
const push = async (ids, p) => { enq(ids, p); return wpOnly(ids, p); }, wpOnly = async (ids, p) => { if (!wp || !ids.length) return; try { const subs = await q('SELECT id,endpoint,p256dh,auth FROM push_subs WHERE user_id=ANY($1::int[])', [ids]), data = JSON.stringify(p);
  await Promise.all(subs.map(x => wp.sendNotification({ endpoint: x.endpoint, keys: { p256dh: x.p256dh, auth: x.auth } }, data, { TTL: 86400 }).catch(e => { if ([404, 410].includes(e.statusCode)) return q('DELETE FROM push_subs WHERE id=$1', [x.id]); console.error('push:', e.statusCode || e.message); }))); } catch (e) { console.error('push:', e.message); } };
// ---- Base de dados: só ADICIONA (não mexe em users, messages, dms, friendships, likes) ----
const ready = (async () => {
for (const s of [
 `CREATE TABLE IF NOT EXISTS statuses(id bigserial PRIMARY KEY,user_id int,kind text,text text,image text,created_at timestamptz DEFAULT now(),expires_at timestamptz DEFAULT now()+interval '24 hours')`,
 `ALTER TABLE statuses ADD COLUMN IF NOT EXISTS bg text`,
 `CREATE TABLE IF NOT EXISTS status_views(status_id bigint,user_id int,PRIMARY KEY(status_id,user_id))`,
 // CORREÇÃO: se status_views já existia com outra estrutura (sem user_id), recria-a. Só perde o registo de "quem viu".
 `DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='status_views' AND column_name='user_id') THEN DROP TABLE status_views; CREATE TABLE status_views(status_id bigint,user_id int,PRIMARY KEY(status_id,user_id)); END IF; END $$`,
 `CREATE TABLE IF NOT EXISTS media(id bigserial PRIMARY KEY,user_id int,mime text,data bytea,created_at timestamptz DEFAULT now(),expires_at timestamptz DEFAULT now()+interval '24 hours')`,
 `CREATE TABLE IF NOT EXISTS groups(id serial PRIMARY KEY,name text,description text DEFAULT '',photo text,kind text DEFAULT 'grupo',owner_id int,created_at timestamptz DEFAULT now())`,
 `ALTER TABLE groups ADD COLUMN IF NOT EXISTS description text DEFAULT ''`, `ALTER TABLE groups ADD COLUMN IF NOT EXISTS photo text`,
 `CREATE TABLE IF NOT EXISTS stickers(id bigserial PRIMARY KEY,user_id int,image text,created_at timestamptz DEFAULT now())`,
 `CREATE TABLE IF NOT EXISTS chat_timers(user_a int,user_b int,secs int,since timestamptz DEFAULT now(),PRIMARY KEY(user_a,user_b))`,
 `CREATE TABLE IF NOT EXISTS group_members(group_id int,user_id int,role text DEFAULT 'member',joined_at timestamptz DEFAULT now(),PRIMARY KEY(group_id,user_id))`,
 `ALTER TABLE group_members ADD COLUMN IF NOT EXISTS role text DEFAULT 'member'`, `ALTER TABLE group_members ADD COLUMN IF NOT EXISTS joined_at timestamptz DEFAULT now()`,
 `CREATE TABLE IF NOT EXISTS group_msgs(id bigserial PRIMARY KEY,group_id int,user_id int,body text,created_at timestamptz DEFAULT now())`,
 `CREATE TABLE IF NOT EXISTS push_subs(id serial PRIMARY KEY,user_id int,endpoint text UNIQUE,p256dh text,auth text,created_at timestamptz DEFAULT now())`,
 `CREATE INDEX IF NOT EXISTS i_push ON push_subs(user_id)`,
 `CREATE TABLE IF NOT EXISTS events(id serial PRIMARY KEY,user_id int,title text,body text,image text,starts_at timestamptz,created_at timestamptz DEFAULT now())`,
 `ALTER TABLE events ADD COLUMN IF NOT EXISTS kind text`,
 `CREATE TABLE IF NOT EXISTS reactions(id bigserial PRIMARY KEY,kind text,target_id bigint,user_id int,emoji text,created_at timestamptz DEFAULT now(),UNIQUE(kind,target_id,user_id))`,
 `CREATE INDEX IF NOT EXISTS i_react ON reactions(kind,target_id)`,
 `DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='dms' AND column_name='delivered_at') THEN ALTER TABLE dms ADD COLUMN delivered_at timestamptz; ALTER TABLE dms ADD COLUMN IF NOT EXISTS read_at timestamptz; UPDATE dms SET delivered_at=created_at, read_at=created_at; END IF; END $$`,
 `ALTER TABLE dms ADD COLUMN IF NOT EXISTS read_at timestamptz`, `ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to bigint`, `ALTER TABLE messages ADD COLUMN IF NOT EXISTS edited boolean DEFAULT false`, `ALTER TABLE messages ADD COLUMN IF NOT EXISTS fwd boolean DEFAULT false`,
 `ALTER TABLE dms ADD COLUMN IF NOT EXISTS reply_to bigint`, `ALTER TABLE dms ADD COLUMN IF NOT EXISTS edited boolean DEFAULT false`, `ALTER TABLE dms ADD COLUMN IF NOT EXISTS fwd boolean DEFAULT false`,
 `ALTER TABLE group_msgs ADD COLUMN IF NOT EXISTS reply_to bigint`, `ALTER TABLE group_msgs ADD COLUMN IF NOT EXISTS edited boolean DEFAULT false`, `ALTER TABLE group_msgs ADD COLUMN IF NOT EXISTS fwd boolean DEFAULT false`,
 `DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='users_role_ok2') THEN ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_ok; ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check; ALTER TABLE users ADD CONSTRAINT users_role_ok2 CHECK (role = ANY (ARRAY['aluno','mod','admin','direcao'])); END IF; END $$`,
 `DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='users_status_ok') THEN ALTER TABLE users DROP CONSTRAINT IF EXISTS users_status_check; ALTER TABLE users ADD CONSTRAINT users_status_ok CHECK (status = ANY (ARRAY['ativo','castigado','suspenso','banido'])); END IF; END $$`,
 `ALTER TABLE users ADD COLUMN IF NOT EXISTS session_version bigint NOT NULL DEFAULT 0`,
 `CREATE INDEX IF NOT EXISTS i_dms ON dms(from_id,to_id,id)`, `CREATE INDEX IF NOT EXISTS i_gm ON group_msgs(group_id,id)`,
 `CREATE INDEX IF NOT EXISTS i_st ON statuses(expires_at)`, `CREATE INDEX IF NOT EXISTS i_media ON media(expires_at)`,
 `CREATE UNIQUE INDEX IF NOT EXISTS u_like ON likes(from_id,to_id)`, `CREATE INDEX IF NOT EXISTS i_fr ON friendships(a,b)`,
 // Definições por utilizador (privacidade dos estados, recibos de leitura) e likes nos eventos
 `CREATE TABLE IF NOT EXISTS user_settings(user_id int PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,aura int NOT NULL DEFAULT 0 CHECK (aura>=0 AND aura<=5),status_vis text NOT NULL DEFAULT 'todos' CHECK (status_vis IN ('todos','amigos')))`,
 `ALTER TABLE user_settings ADD COLUMN IF NOT EXISTS read_receipts boolean NOT NULL DEFAULT true`, `ALTER TABLE user_settings ADD COLUMN IF NOT EXISTS status_receipts boolean NOT NULL DEFAULT true`,
 `CREATE TABLE IF NOT EXISTS event_likes(event_id int NOT NULL,user_id int NOT NULL,PRIMARY KEY(event_id,user_id))`, `CREATE INDEX IF NOT EXISTS i_evlikes ON event_likes(event_id)`,
 // feed (só texto): tabelas novas, nada existente é alterado
 `CREATE TABLE IF NOT EXISTS feed_posts(id bigserial PRIMARY KEY,user_id int NOT NULL,body text NOT NULL,created_at timestamptz DEFAULT now())`, `CREATE INDEX IF NOT EXISTS i_feedposts ON feed_posts(id DESC)`,
 `CREATE TABLE IF NOT EXISTS feed_likes(post_id bigint NOT NULL,user_id int NOT NULL,PRIMARY KEY(post_id,user_id))`,
 `CREATE TABLE IF NOT EXISTS feed_comments(id bigserial PRIMARY KEY,post_id bigint NOT NULL,user_id int NOT NULL,body text NOT NULL,created_at timestamptz DEFAULT now())`, `CREATE INDEX IF NOT EXISTS i_feedcom ON feed_comments(post_id)`
]) { try { await q(s); } catch (e) { console.error('migração:', e.message); } }
await q(`UPDATE users SET role='admin' WHERE lower(name)=$1 AND role<>'admin'`, [OWNER]); // Celso Martinho = fundador + admin
})();
const purge = () => Promise.all([q('DELETE FROM media WHERE expires_at<now()'), q('DELETE FROM statuses WHERE expires_at<now()'), q(`DELETE FROM reactions WHERE (kind='status' AND target_id NOT IN (SELECT id FROM statuses)) OR (kind='dm' AND target_id NOT IN (SELECT id FROM dms)) OR (kind='msg' AND target_id NOT IN (SELECT id FROM messages)) OR (kind='grp' AND target_id NOT IN (SELECT id FROM group_msgs))`)]).catch(console.error); purge(); setInterval(purge, 36e5); // áudios apagados após 24 h

const app = express(), srv = http.createServer(app), io = new Server(srv, { maxHttpBufferSize: 1e5, pingInterval: 10000, pingTimeout: 8000 });
app.set('trust proxy', 1); try { app.use(require('compression')()); } catch (e) { /* opcional: npm i compression */ } app.use(express.json({ limit: '3mb' })); app.get('/health', (rq, rs) => rs.send('ok'));
const err = (r, c, e) => r.status(c).json({ e }), tok = u => jwt.sign({ id: u.id, sv: +u.session_version || 0 }, SECRET, { expiresIn: '60d' });
const svOk = (t, u) => (+t.sv || 0) === (+u.session_version || 0);
const isOwner = u => u.name.toLowerCase() === OWNER && u.role === 'admin';
const me = u => ({ id: u.id, username: u.username, name: u.name, genero: u.genero, classe: u.classe, sala: u.sala, curso: u.curso, estados: u.estados, bio: u.bio, foto: u.foto, role: u.role, status: u.status, avisos: u.avisos, owner: isOwner(u) });
// ---- Definições do utilizador: quem vê os meus estados, recibos de leitura, confirmação de visto nos estados ----
const PREF_DEF = { status_vis: 'todos', read_receipts: true, status_receipts: true };
const getPrefs = async id => { const [r] = await q('SELECT status_vis,read_receipts,status_receipts FROM user_settings WHERE user_id=$1', [id]); return { ...PREF_DEF, ...(r || {}) }; };
const meP = async u => ({ ...me(u), prefs: await getPrefs(u.id) });
// Condição SQL: o utilizador `v` (ex.: '$1') pode ver o estado `s`? (dono, estados abertos a todos, ou amigos)
const stVisible = v => `(s.user_id=${v} OR COALESCE((SELECT status_vis FROM user_settings WHERE user_id=s.user_id),'todos')='todos' OR EXISTS(SELECT 1 FROM friendships f WHERE f.accepted AND ((f.a=${v} AND f.b=s.user_id) OR (f.b=${v} AND f.a=s.user_id))))`;
const recOn = v => `COALESCE((SELECT status_receipts FROM user_settings WHERE user_id=${v}),true)`;
const wrap = f => (a, b, c) => f(a, b, c).catch(e => { console.error(e); err(b, 500, 'Erro no servidor.'); });
async function auth(rq, rs, n) { try { const t = jwt.verify((rq.headers.authorization || '').slice(7) || rq.query.t || '', SECRET); const [u] = await q('SELECT * FROM users WHERE id=$1', [t.id]); if (!u || ['suspenso', 'banido'].includes(u.status) || !svOk(t, u)) throw 0; rq.u = u; n(); } catch { err(rs, 401, 'Sessão expirada.'); } }
const mod = (rq, rs, n) => ['admin', 'mod'].includes(rq.u.role) ? n() : err(rs, 403, 'Sem permissão.');
const adm = (rq, rs, n) => rq.u.role === 'admin' ? n() : err(rs, 403, 'Só administradores.');
const active = (rq, rs) => rq.u.status === 'ativo' || (err(rs, 403, 'Estás castigado: não podes enviar.'), false);

let getSettings = async () => ({ reg_open: true, dir_code: process.env.DIRECAO_CODE || '' });
app.post('/api/register', wrap(async (rq, rs) => {
  if (!(await getSettings()).reg_open) return err(rs, 403, 'As inscrições estão fechadas de momento.');
  const b = rq.body, un = String(b.username || '').trim().toLowerCase();
  if (!/^[a-z0-9_.]{3,20}$/.test(un) || String(b.password || '').length < 6 || !String(b.name || '').trim()) return err(rs, 400, 'Preenche o nome, o utilizador (3 a 20 letras/números) e a palavra-passe (6+).');
  if ((await q('SELECT 1 FROM users WHERE lower(username)=$1', [un])).length) return err(rs, 409, 'Esse utilizador já existe.');
  const [u] = await q(`INSERT INTO users(username,pass_hash,name,genero,classe,sala,curso,estados,bio,role,status,avisos) VALUES($1,$2,$3,$4,$5,$6,$7,$8,'','aluno','ativo',0) RETURNING *`,
    [un, await bcrypt.hash(String(b.password), 10), String(b.name).trim().slice(0, 60), b.genero === 'F' ? 'F' : 'M', +b.classe || 10, String(b.sala || '').slice(0, 10), b.curso, Array.isArray(b.estados) ? b.estados.slice(0, 8) : []]);
  await q(`INSERT INTO group_members SELECT id,$1 FROM groups WHERE kind='setor'`, [u.id]); io.emit('refresh'); rs.json({ token: tok(u), me: me(u) });
}));
// ---- Direção da escola: registo com código secreto (DIRECAO_CODE no Render) ----
const crypto = require('crypto'), tries = new Map();
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const tooMany = ip => { const t = tries.get(ip); return !!t && t.n >= 5 && Date.now() - t.t < 9e5; };
const failed = ip => { const t = tries.get(ip); if (!t || Date.now() - t.t > 9e5) tries.set(ip, { n: 1, t: Date.now() }); else t.n++; };
app.post('/api/register-direcao', wrap(async (rq, rs) => {
  const code = (await getSettings()).dir_code; if (!code) return err(rs, 503, 'O registo da direção ainda não está ativo.');
  if (tooMany(rq.ip)) return err(rs, 429, 'Demasiadas tentativas. Tenta daqui a 15 minutos.');
  const b = rq.body || {}; if (!same(b.code || '', code)) { failed(rq.ip); return err(rs, 403, 'Código da direção inválido.'); }
  const un = String(b.username || '').trim().toLowerCase(), cargo = String(b.cargo || '').trim().slice(0, 40);
  if (!/^[a-z0-9_.]{3,20}$/.test(un) || String(b.password || '').length < 6 || !String(b.name || '').trim() || !cargo) return err(rs, 400, 'Preenche o nome, o cargo, o utilizador (3 a 20 letras/números) e a palavra-passe (6+).');
  if ((await q('SELECT 1 FROM users WHERE lower(username)=$1', [un])).length) return err(rs, 409, 'Esse utilizador já existe.');
  const [u] = await q(`INSERT INTO users(username,pass_hash,name,genero,classe,sala,curso,estados,bio,role,status,avisos) VALUES($1,$2,$3,$4,10,'','Informática',$5,'','direcao','ativo',0) RETURNING *`,
    [un, await bcrypt.hash(String(b.password), 10), String(b.name).trim().slice(0, 60), b.genero === 'F' ? 'F' : 'M', ['Direção IMTELC', cargo]]);
  await q(`INSERT INTO group_members SELECT id,$1 FROM groups WHERE kind='setor'`, [u.id]); io.emit('refresh'); rs.json({ token: tok(u), me: me(u) });
}));
app.post('/api/login', wrap(async (rq, rs) => {
  const [u] = await q('SELECT * FROM users WHERE lower(username)=$1', [String(rq.body.username || '').trim().toLowerCase()]);
  if (!u || !(await bcrypt.compare(String(rq.body.password || ''), u.pass_hash))) return err(rs, 401, 'Utilizador ou palavra-passe errados.');
  if (['suspenso', 'banido'].includes(u.status)) return err(rs, 403, 'Conta suspensa ou banida.'); rs.json({ token: tok(u), me: await meP(u) });
}));
app.get('/api/me', auth, wrap(async (rq, rs) => rs.json({ me: await meP(rq.u) })));
app.get('/api/settings', auth, wrap(async (rq, rs) => rs.json(await getPrefs(rq.u.id))));
app.put('/api/settings', auth, wrap(async (rq, rs) => {
  const b = rq.body || {}, c = await getPrefs(rq.u.id), bo = (k) => typeof b[k] === 'boolean' ? b[k] : c[k];
  const n = { status_vis: ['todos', 'amigos'].includes(b.status_vis) ? b.status_vis : c.status_vis, read_receipts: bo('read_receipts'), status_receipts: bo('status_receipts') };
  await q('INSERT INTO user_settings(user_id,status_vis,read_receipts,status_receipts) VALUES($1,$2,$3,$4) ON CONFLICT(user_id) DO UPDATE SET status_vis=excluded.status_vis,read_receipts=excluded.read_receipts,status_receipts=excluded.status_receipts', [rq.u.id, n.status_vis, n.read_receipts, n.status_receipts]);
  if (n.status_vis !== c.status_vis || n.status_receipts !== c.status_receipts) io.emit('refresh'); rs.json(n);
}));
app.put('/api/me', auth, wrap(async (rq, rs) => {
  const b = rq.body, u = rq.u; if (u.role === 'direcao') { b.classe = u.classe; b.curso = u.curso; b.sala = ''; b.estados = u.estados; }
  const [n] = await q('UPDATE users SET name=$2,bio=$3,classe=$4,sala=$5,curso=$6,genero=$7,estados=$8,foto=COALESCE($9,foto) WHERE id=$1 RETURNING *',
    [u.id, String(b.name || u.name).trim().slice(0, 60) || u.name, String(b.bio || '').slice(0, 200), +b.classe || u.classe, String(b.sala || '').slice(0, 10), b.curso || u.curso, b.genero === 'F' ? 'F' : 'M', Array.isArray(b.estados) ? b.estados.slice(0, 8) : u.estados, /^data:image\//.test(b.foto || '') ? b.foto : null]);
  io.emit('refresh'); rs.json({ me: await meP(n) });
}));
app.get('/api/users', auth, wrap(async (rq, rs) => rs.json(await q(`SELECT u.id,u.name,u.genero,(CASE WHEN u.role='direcao' THEN 0 ELSE u.classe END) classe,u.sala,(CASE WHEN u.role='direcao' THEN 'Direção IMTELC' ELSE u.curso END) curso,u.estados,u.bio,u.foto,u.role,u.status,(lower(u.name)=$2 AND u.role='admin') owner,
 (SELECT count(*)::int FROM likes l WHERE l.to_id=u.id) likes,EXISTS(SELECT 1 FROM likes l WHERE l.to_id=u.id AND l.from_id=$1) liked,
 (SELECT text FROM statuses s WHERE s.user_id=u.id AND s.kind='txt' AND s.expires_at>now() ORDER BY id DESC LIMIT 1) estado,
 CASE WHEN EXISTS(SELECT 1 FROM friendships f WHERE f.accepted AND ((f.a=$1 AND f.b=u.id) OR (f.b=$1 AND f.a=u.id))) THEN 'amigos'
 WHEN EXISTS(SELECT 1 FROM friendships f WHERE NOT f.accepted AND f.a=$1 AND f.b=u.id) THEN 'enviado'
 WHEN EXISTS(SELECT 1 FROM friendships f WHERE NOT f.accepted AND f.b=$1 AND f.a=u.id) THEN 'recebido' END rel
 FROM users u WHERE u.status NOT IN ('suspenso','banido') ORDER BY u.name`, [rq.u.id, OWNER]))));
app.post('/api/friend/:id', auth, wrap(async (rq, rs) => {
  const a = rq.u.id, b = +rq.params.id; if (a === b) return err(rs, 400, 'Inválido.');
  const r = await q('UPDATE friendships SET accepted=true WHERE a=$2 AND b=$1 AND NOT accepted RETURNING 1', [a, b]);
  if (!r.length && !(await q('SELECT 1 FROM friendships WHERE (a=$1 AND b=$2) OR (a=$2 AND b=$1)', [a, b])).length) await q('INSERT INTO friendships(a,b,accepted) VALUES($1,$2,false)', [a, b]), push([b], { title: 'Novo pedido de amizade', body: rq.u.name + ' quer ser teu amigo', tag: 'fr' + a });
  if (r.length) push([b], { title: 'Amizade aceite', body: rq.u.name + ' aceitou o teu pedido', tag: 'fr' + a });
  io.emit('refresh'); rs.json({ ok: 1 });
}));
app.post('/api/friend/:id/reject', auth, wrap(async (rq, rs) => { await q('DELETE FROM friendships WHERE a=$2 AND b=$1 AND NOT accepted', [rq.u.id, +rq.params.id]); io.emit('refresh'); rs.json({ ok: 1 }); }));
app.post('/api/like/:id', auth, wrap(async (rq, rs) => {
  const a = rq.u.id, b = +rq.params.id; if (a !== b && !(await q('DELETE FROM likes WHERE from_id=$1 AND to_id=$2 RETURNING 1', [a, b])).length) await q('INSERT INTO likes(from_id,to_id) VALUES($1,$2)', [a, b]);
  io.emit('refresh'); rs.json({ ok: 1 });
}));
// ---- Push: chave pública, subscrever e cancelar ----
app.get('/api/notif/poll', auth, wrap(async (rq, rs) => {
  const id = rq.u.id, after = +rq.query.after;
  if (!(after >= 0)) return rs.json({ items: [], last: nseq });
  const get = () => (inbox.get(id) || []).filter(x => x.n > after);
  let items = get(); if (!items.length) {
    await new Promise(res => { let done = false; const f = () => { if (!done) { done = true; clearTimeout(t); const w = waiters.get(id); if (w) { w.delete(f); if (!w.size) waiters.delete(id); } res(); } }, t = setTimeout(f, 25000);
      const w = waiters.get(id) || new Set(); w.add(f); waiters.set(id, w); rq.on('close', f); });
    items = get();
  }
  rs.json({ items: items.slice(-30).map(x => ({ n: x.n, title: x.title, body: x.body, tag: x.tag })), last: items.length ? items[items.length - 1].n : after });
}));
app.get('/api/push/key', (rq, rs) => rs.json({ key: wp ? process.env.VAPID_PUBLIC : null }));
app.post('/api/push/subscribe', auth, wrap(async (rq, rs) => {
  const x = rq.body || {}, k = x.keys || {}; if (!/^https:\/\//.test(x.endpoint || '') || !k.p256dh || !k.auth) return err(rs, 400, 'Subscrição inválida.');
  await q('INSERT INTO push_subs(user_id,endpoint,p256dh,auth) VALUES($1,$2,$3,$4) ON CONFLICT(endpoint) DO UPDATE SET user_id=excluded.user_id,p256dh=excluded.p256dh,auth=excluded.auth', [rq.u.id, x.endpoint, k.p256dh, k.auth]); rs.json({ ok: 1 });
}));
app.post('/api/push/unsubscribe', auth, wrap(async (rq, rs) => { await q('DELETE FROM push_subs WHERE endpoint=$1 AND user_id=$2', [String((rq.body || {}).endpoint || ''), rq.u.id]); rs.json({ ok: 1 }); }));
// ---- Vistos (✓ enviada, ✓✓ entregue, ✓✓ azul lida) e reações ----
app.post('/api/dm/read/:peer', auth, wrap(async (rq, rs) => {
  const p = +rq.params.peer; if (!(p > 0)) return err(rs, 400, 'Inválido.');
  if (!(await getPrefs(rq.u.id)).read_receipts) { await q('UPDATE dms SET delivered_at=COALESCE(delivered_at,now()) WHERE to_id=$1 AND from_id=$2 AND delivered_at IS NULL', [rq.u.id, p]); return rs.json({ ok: 1, n: 0 }); } // recibos desligados: não marca como lida
  const r = await q('UPDATE dms SET read_at=now(),delivered_at=COALESCE(delivered_at,now()) WHERE to_id=$1 AND from_id=$2 AND read_at IS NULL RETURNING id', [rq.u.id, p]);
  if (r.length) io.to('u' + p).emit('dmread', { by: rq.u.id, ids: r.map(x => x.id) }); rs.json({ ok: 1, n: r.length });
}));
const RX_OK = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
async function rxTarget(u, kind, id) {
  if (kind === 'msg') return (await q('SELECT 1 FROM messages WHERE id=$1', [id])).length ? {} : null;
  if (kind === 'dm') { const [d] = await q('SELECT from_id,to_id FROM dms WHERE id=$1 AND (from_id=$2 OR to_id=$2)', [id, u.id]); return d ? { ids: [d.from_id, d.to_id] } : null; }
  if (kind === 'grp') { const [m] = await q('SELECT m.group_id FROM group_msgs m JOIN group_members x ON x.group_id=m.group_id AND x.user_id=$2 WHERE m.id=$1', [id, u.id]); return m ? { grp: m.group_id } : null; }
  if (kind === 'status') { const [t] = await q('SELECT user_id FROM statuses WHERE id=$1 AND expires_at>now()', [id]); return t ? { owner: t.user_id } : null; }
  return null;
}
app.post('/api/react', auth, wrap(async (rq, rs) => {
  if (!active(rq, rs)) return; const { kind, id, emoji } = rq.body || {}, t = +id;
  if (!['msg', 'dm', 'grp', 'status'].includes(kind) || !(t > 0) || !RX_OK.includes(emoji)) return err(rs, 400, 'Reação inválida.');
  const a = await rxTarget(rq.u, kind, t); if (!a) return err(rs, 404, 'Não encontrado.');
  const ex = await q('SELECT emoji FROM reactions WHERE kind=$1 AND target_id=$2 AND user_id=$3', [kind, t, rq.u.id]); let added = false;
  if (ex.length && ex[0].emoji === emoji) await q('DELETE FROM reactions WHERE kind=$1 AND target_id=$2 AND user_id=$3', [kind, t, rq.u.id]);
  else { await q('INSERT INTO reactions(kind,target_id,user_id,emoji) VALUES($1,$2,$3,$4) ON CONFLICT(kind,target_id,user_id) DO UPDATE SET emoji=excluded.emoji,created_at=now()', [kind, t, rq.u.id, emoji]); added = true; }
  const items = await q('SELECT user_id,emoji FROM reactions WHERE kind=$1 AND target_id=$2 ORDER BY id', [kind, t]), p = { kind, id: t, items };
  if (kind === 'msg') io.emit('react', p); else if (kind === 'grp') io.to('grp' + a.grp).emit('react', p); else if (kind === 'dm') io.to('u' + a.ids[0]).to('u' + a.ids[1]).emit('react', p);
  else { io.to('u' + a.owner).emit('react', p); if (a.owner !== rq.u.id) io.to('u' + rq.u.id).emit('react', { kind, id: t, items: items.filter(x => x.user_id === rq.u.id) }); }
  if (added && kind === 'dm') push([a.ids.find(x => x !== rq.u.id)].filter(Boolean), { title: rq.u.name, body: 'reagiu ' + emoji + ' à tua mensagem', tag: 'rx' + t });
  if (added && kind === 'status' && a.owner !== rq.u.id) push([a.owner], { title: rq.u.name, body: 'reagiu ' + emoji + ' ao teu estado', tag: 'rxs' + t });
  rs.json({ ok: 1, items: kind === 'status' && a.owner !== rq.u.id ? items.filter(x => x.user_id === rq.u.id) : items });
}));
app.get('/api/reactions', auth, wrap(async (rq, rs) => {
  const kind = String(rq.query.kind || ''), ids = String(rq.query.ids || '').split(',').map(Number).filter(n => n > 0).slice(0, 600); if (!ids.length) return rs.json([]);
  const sel = 'SELECT r.target_id AS id,r.user_id,r.emoji FROM reactions r', ord = ' ORDER BY r.id'; let rows;
  if (kind === 'msg') rows = await q(sel + " WHERE r.kind='msg' AND r.target_id=ANY($1::bigint[])" + ord, [ids]);
  else if (kind === 'dm') rows = await q(sel + " JOIN dms d ON d.id=r.target_id WHERE r.kind='dm' AND r.target_id=ANY($1::bigint[]) AND (d.from_id=$2 OR d.to_id=$2)" + ord, [ids, rq.u.id]);
  else if (kind === 'grp') rows = await q(sel + " JOIN group_msgs m ON m.id=r.target_id JOIN group_members x ON x.group_id=m.group_id AND x.user_id=$2 WHERE r.kind='grp' AND r.target_id=ANY($1::bigint[])" + ord, [ids, rq.u.id]);
  else if (kind === 'status') rows = await q(sel + " JOIN statuses s ON s.id=r.target_id WHERE r.kind='status' AND r.target_id=ANY($1::bigint[]) AND (s.user_id=$2 OR r.user_id=$2)" + ord, [ids, rq.u.id]);
  else return err(rs, 400, 'Tipo inválido.');
  rs.json(rows);
}));
// ---- Mensagens ----
const rid = v => Number.isInteger(+v) && +v > 0 ? +v : null, special = b => /^(🎤audio:|::stk:)/.test(b), canEdit = (rq, rs) => { if (!active(rq, rs)) return null; const b = String(rq.body.body || '').trim().slice(0, 300); if (!b || special(b)) { err(rs, 400, 'Texto inválido.'); return null; } return b; };
app.get('/api/messages', auth, wrap(async (rq, rs) => rs.json((await q('SELECT m.id,m.user_id,u.name,m.body,m.created_at,m.reply_to,m.edited,m.fwd FROM messages m JOIN users u ON u.id=m.user_id ORDER BY m.id DESC LIMIT 150')).reverse())));
app.get('/api/dms', auth, wrap(async (rq, rs) => rs.json((await q('SELECT id,from_id,to_id,body,created_at,reply_to,edited,fwd,delivered_at,CASE WHEN from_id=$1 AND COALESCE((SELECT read_receipts FROM user_settings WHERE user_id=$1),true) IS FALSE THEN NULL ELSE read_at END read_at FROM dms WHERE from_id=$1 OR to_id=$1 ORDER BY id DESC LIMIT 500', [rq.u.id])).reverse())));
app.post('/api/dm/:id', auth, wrap(async (rq, rs) => {
  if (!active(rq, rs)) return; const b = String(rq.body.body || '').trim().slice(0, 300), to = +rq.params.id; if (!b) return err(rs, 400, 'Mensagem vazia.'); if (!(await media.canSend(b, rq.u.id))) return err(rs, 403, 'Áudio indisponível.');
  const on = (await io.in('u' + to).fetchSockets()).length > 0;
  const [d] = await q('INSERT INTO dms(from_id,to_id,body,reply_to,fwd,delivered_at) VALUES($1,$2,$3,$4,$5,CASE WHEN $6::boolean THEN now() END) RETURNING *', [rq.u.id, to, b, rid(rq.body.reply_to), !!rq.body.fwd, on]); io.to('u' + to).to('u' + rq.u.id).emit('dm', d); push([to], { title: rq.u.name, body: preview(b), tag: 'dm' + rq.u.id }); rs.json(d);
}));
app.delete('/api/dm/:id', auth, wrap(async (rq, rs) => {
  const r = await q('DELETE FROM dms WHERE id=$1 AND from_id=$2 RETURNING *', [rq.params.id, rq.u.id]); if (!r.length) return err(rs, 404, 'Não encontrada.');
  io.to('u' + r[0].from_id).to('u' + r[0].to_id).emit('deldm', r[0].id); rs.json({ ok: 1 });
}));
app.put('/api/dm/:id', auth, wrap(async (rq, rs) => {
  const b = canEdit(rq, rs); if (b === null) return; const r = await q(`UPDATE dms SET body=$3,edited=true WHERE id=$1 AND from_id=$2 AND body !~ '^(🎤audio:|::stk:)' RETURNING *`, [rq.params.id, rq.u.id, b]);
  if (!r.length) return err(rs, 404, 'Não podes editar esta mensagem.'); io.to('u' + r[0].from_id).to('u' + r[0].to_id).emit('editdm', r[0]); rs.json({ ok: 1 });
}));
app.put('/api/message/:id', auth, wrap(async (rq, rs) => {
  const b = canEdit(rq, rs); if (b === null) return; const r = await q(`UPDATE messages SET body=$3,edited=true WHERE id=$1 AND user_id=$2 AND body !~ '^(🎤audio:|::stk:)' RETURNING id,body,edited`, [rq.params.id, rq.u.id, b]);
  if (!r.length) return err(rs, 404, 'Não podes editar esta mensagem.'); io.emit('editmsg', r[0]); rs.json({ ok: 1 });
}));
const delMsg = admin => wrap(async (rq, rs) => {
  const r = await q(`DELETE FROM messages WHERE id=$1 AND ($2 OR user_id=$3) RETURNING id`, [rq.params.id, rq.u.role === 'admin' && admin, rq.u.id]);
  if (!r.length) return err(rs, 404, 'Não encontrada.'); io.emit('del', r[0].id); rs.json({ ok: 1 });
});
app.delete('/api/message/:id', auth, delMsg(false));
const media = require('./lib/media')(q);
// ---- Áudio (máx. 1 min no cliente, ~900 KB no servidor, apagado após 24 h) ----
app.post('/api/audio', auth, express.raw({ type: 'audio/*', limit: '900kb' }), wrap(async (rq, rs) => {
  if (!active(rq, rs)) return; if (!Buffer.isBuffer(rq.body) || !rq.body.length) return err(rs, 400, 'Áudio vazio.');
  const [m] = await q('INSERT INTO media(user_id,mime,data,expires_at) VALUES($1,$2,$3,now()+interval \'24 hours\') RETURNING id', [rq.u.id, rq.headers['content-type'].split(';')[0], rq.body]); rs.json({ id: m.id });
}));
// ---- Pré-visualização de links (Open Graph) ----
const lkCache = new Map();
const lkPriv = ip => /^(0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|22[4-9]\.|2[3-5]\d\.)/.test(ip) || /^(::1?|fc|fd|fe[89ab]|::ffff:(0|10|127|169\.254|192\.168|172\.(1[6-9]|2\d|3[01]))[.:])/i.test(ip);
const lkSafe = async h => { try { const r = await require('dns').promises.lookup(h, { all: true }); return r.length > 0 && !r.some(x => lkPriv(x.address)); } catch (e) { return false; } };
const lkDec = t => String(t || '').replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (m, c) => { c = c.toLowerCase(); if (c === 'amp') return '&'; if (c === 'lt') return '<'; if (c === 'gt') return '>'; if (c === 'quot') return '"'; if (c === 'apos') return "'"; if (c === 'nbsp') return ' '; const n = c[1] === 'x' ? parseInt(c.slice(2), 16) : parseInt(c.slice(1), 10); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''; }).replace(/\s+/g, ' ').trim();
const lkMeta = (html, keys) => { for (const k of keys) { const re = new RegExp('<meta[^>]+(?:property|name)=["\']' + k + '["\'][^>]*>', 'i'), m = re.exec(html); if (m) { const c = /content=("([^"]*)"|'([^']*)')/i.exec(m[0]); if (c && (c[2] || c[3])) return lkDec(c[2] || c[3]); } const re2 = new RegExp('<meta[^>]+content=("([^"]*)"|\'([^\']*)\')[^>]+(?:property|name)=["\']' + k + '["\']', 'i'), m2 = re2.exec(html); if (m2 && (m2[2] || m2[3])) return lkDec(m2[2] || m2[3]); } return ''; };
app.get('/api/linkpreview', auth, wrap(async (rq, rs) => {
  let u; try { u = new URL(String(rq.query.url || '').slice(0, 500)); } catch (e) { return rs.json({}); }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) return rs.json({});
  const key = u.href, hit = lkCache.get(key); rs.set('Cache-Control', 'private, max-age=3600');
  if (hit && Date.now() - hit.at < 3600e3) return rs.json(hit.d);
  let d = {};
  try {
    let cur = u, res;
    for (let i = 0; i < 4; i++) {
      if (!(await lkSafe(cur.hostname))) throw new Error('blocked');
      res = await fetch(cur.href, { redirect: 'manual', signal: AbortSignal.timeout(5000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; IMTELCLinkBot/1.0)', Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'pt,en;q=0.7' } });
      if (res.status >= 300 && res.status < 400 && res.headers.get('location')) { cur = new URL(res.headers.get('location'), cur); if (!/^https?:$/.test(cur.protocol)) throw new Error('proto'); continue; }
      break;
    }
    if (res && res.ok && /html/i.test(res.headers.get('content-type') || '')) {
      const rd = res.body.getReader(), dec = new TextDecoder('utf-8'); let html = '', n = 0;
      while (n < 400000) { const { done, value } = await rd.read(); if (done) break; n += value.length; html += dec.decode(value, { stream: true }); if (/<\/head>/i.test(html)) break; }
      try { rd.cancel(); } catch (e) { }
      const tt = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
      let img = lkMeta(html, ['og:image', 'og:image:url', 'twitter:image', 'twitter:image:src']);
      if (img) { try { const iu = new URL(img, cur); img = /^https?:$/.test(iu.protocol) ? iu.href : ''; } catch (e) { img = ''; } }
      d = { url: key, host: cur.hostname.replace(/^www\./, ''), site: lkMeta(html, ['og:site_name']).slice(0, 60), title: (lkMeta(html, ['og:title', 'twitter:title']) || lkDec(tt && tt[1])).slice(0, 140), desc: (lkMeta(html, ['og:description', 'twitter:description', 'description'])).slice(0, 220), img };
    }
  } catch (e) { d = {}; }
  if (lkCache.size > 300) lkCache.delete(lkCache.keys().next().value);
  lkCache.set(key, { at: Date.now(), d }); rs.json(d);
}));
// ---- Visualização única (texto guardado na tabela media, 24 h, apagado ao abrir) ----
app.post('/api/vo', auth, wrap(async (rq, rs) => {
  if (!active(rq, rs)) return; const t = String(rq.body.text || '').trim().slice(0, 300); if (!t) return err(rs, 400, 'Mensagem vazia.');
  const [m] = await q('INSERT INTO media(user_id,mime,data,expires_at) VALUES($1,$2,$3,now()+interval \'24 hours\') RETURNING id', [rq.u.id, 'text/vo', Buffer.from(t, 'utf8')]); rs.json({ id: m.id });
}));
app.post('/api/vo/audio', auth, express.raw({ type: 'audio/*', limit: '900kb' }), wrap(async (rq, rs) => {
  if (!active(rq, rs)) return; if (!Buffer.isBuffer(rq.body) || !rq.body.length) return err(rs, 400, 'Áudio vazio.');
  const sub = (/^audio\/([a-z0-9.+-]{1,20})/i.exec(rq.headers['content-type'] || '') || [])[1] || 'webm';
  const [m] = await q('INSERT INTO media(user_id,mime,data,expires_at) VALUES($1,$2,$3,now()+interval \'24 hours\') RETURNING id', [rq.u.id, 'voa/' + sub, rq.body]); rs.json({ id: m.id });
}));
app.get('/api/vo/status', auth, wrap(async (rq, rs) => {
  const ids = String(rq.query.ids || '').split(',').map(Number).filter(Number.isSafeInteger).slice(0, 40); if (!ids.length) return rs.json({ alive: [] });
  const r = await q(`SELECT a.id,(a.mime LIKE 'voa/%') aud FROM media a WHERE (a.mime='text/vo' OR a.mime LIKE 'voa/%') AND a.expires_at>now() AND a.id=ANY($1::bigint[]) AND (a.user_id=$2 OR EXISTS (SELECT 1 FROM dms d WHERE d.to_id=$2 AND d.from_id=a.user_id AND d.body='🔒1x:'||a.id))`, [ids, rq.u.id]); rs.json({ alive: r.map(x => +x.id), aud: r.filter(x => x.aud).map(x => +x.id) });
}));
app.post('/api/vo/:id/open', auth, wrap(async (rq, rs) => {
  if (!active(rq, rs)) return; const id = +rq.params.id; if (!Number.isSafeInteger(id)) return err(rs, 400, 'Mensagem inválida.');
  const [m] = await q("SELECT user_id FROM media WHERE id=$1 AND (mime='text/vo' OR mime LIKE 'voa/%') AND expires_at>now()", [id]); if (!m) return err(rs, 410, 'Esta mensagem já foi aberta.');
  if (m.user_id === rq.u.id) return err(rs, 400, 'Só o destinatário pode abrir.');
  const [ok] = await q('SELECT 1 AS x FROM dms WHERE to_id=$1 AND from_id=$2 AND body=$3 LIMIT 1', [rq.u.id, m.user_id, '🔒1x:' + id]); if (!ok) return err(rs, 403, 'Sem acesso.');
  const [d] = await q("DELETE FROM media WHERE id=$1 AND (mime='text/vo' OR mime LIKE 'voa/%') RETURNING data,mime", [id]); if (!d) return err(rs, 410, 'Esta mensagem já foi aberta.');
  io.to('u' + m.user_id).emit('vo', { id }); if (/^voa\//.test(d.mime)) return rs.json({ audio: 'data:audio/' + d.mime.slice(4) + ';base64,' + Buffer.from(d.data).toString('base64') }); rs.json({ text: Buffer.from(d.data).toString('utf8') });
}));
app.get('/api/audio/:id', auth, wrap(async (rq, rs) => {
  const [m] = /^\d+$/.test(rq.params.id) ? [await media.get(+rq.params.id, rq.u.id, true)] : []; if (!m) return rs.status(404).end();
  const b = m.data, r = /bytes=(\d*)-(\d*)/.exec(rq.headers.range || ''); rs.type(m.mime).set({ 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600' });
  if (r) { const s = +r[1] || 0, e = r[2] ? +r[2] : b.length - 1; return rs.status(206).set('Content-Range', `bytes ${s}-${e}/${b.length}`).send(b.subarray(s, e + 1)); } rs.send(b);
}));
// ---- Foto de capa (tabela media, mime capa/jpeg, sem expirar) ----
app.post('/api/me/cover', auth, express.raw({ type: 'image/jpeg', limit: '500kb' }), wrap(async (rq, rs) => {
  if (!Buffer.isBuffer(rq.body) || rq.body.length < 200) return err(rs, 400, 'Imagem vazia.');
  await q("DELETE FROM media WHERE user_id=$1 AND mime='capa/jpeg'", [rq.u.id]);
  await q("INSERT INTO media(user_id,mime,data,expires_at) VALUES($1,'capa/jpeg',$2,now()+interval '20 years')", [rq.u.id, rq.body]); rs.json({ ok: 1 });
}));
app.delete('/api/me/cover', auth, wrap(async (rq, rs) => { await q("DELETE FROM media WHERE user_id=$1 AND mime='capa/jpeg'", [rq.u.id]); rs.json({ ok: 1 }); }));
app.get('/api/users/:id/cover', auth, wrap(async (rq, rs) => {
  const [m] = /^\d+$/.test(rq.params.id) ? await q("SELECT data FROM media WHERE user_id=$1 AND mime='capa/jpeg' ORDER BY id DESC LIMIT 1", [+rq.params.id]) : []; if (!m) return rs.status(404).end();
  rs.type('image/jpeg').set('Cache-Control', 'private, max-age=300').send(m.data);
}));
// ---- Estados (foto ou texto, 24 h) ----
const img = (tb, c = 'image') => wrap(async (rq, rs) => { const [r] = await q(`SELECT ${c} AS image FROM ${tb} WHERE id=$1`, [rq.params.id]), m = r && /^data:(image\/\w+);base64,(.+)$/.exec(r.image || ''); if (!m) return rs.status(404).end(); rs.type(m[1]).set('Cache-Control', 'private, max-age=86400').send(Buffer.from(m[2], 'base64')); });
const stImg = img('statuses');
app.get('/api/statuses/:id/img', auth, wrap(async (rq, rs, n) => { const id = +rq.params.id; if (!(id > 0) || !(await q(`SELECT 1 FROM statuses s WHERE s.id=$2 AND ${stVisible('$1')}`, [rq.u.id, id])).length) return rs.status(404).end(); return stImg(rq, rs, n); })); app.get('/api/events/:id/img', auth, img('events'));
app.get('/api/statuses', auth, wrap(async (rq, rs) => rs.json(await q(`SELECT s.id,s.user_id,s.kind,s.text,s.bg,s.created_at,(CASE WHEN s.user_id=$1 AND ${recOn('$1')} THEN (SELECT count(*)::int FROM status_views v WHERE v.status_id=s.id AND ${recOn('v.user_id')}) ELSE 0 END) views,EXISTS(SELECT 1 FROM status_views v WHERE v.status_id=s.id AND v.user_id=$1) seen FROM statuses s WHERE s.expires_at>now() AND ${stVisible('$1')} ORDER BY s.id`, [rq.u.id]))));
app.get('/api/statuses/:id/views', auth, wrap(async (rq, rs) => rs.json(await q(`SELECT u.id,u.name,u.foto FROM status_views v JOIN users u ON u.id=v.user_id JOIN statuses s ON s.id=v.status_id WHERE v.status_id=$1 AND s.user_id=$2 AND ${recOn('$2')} AND ${recOn('v.user_id')} ORDER BY u.name`, [rq.params.id, rq.u.id]))));
app.post('/api/statuses', auth, wrap(async (rq, rs) => {
  const b = rq.body, k = b.kind === 'foto' ? 'foto' : 'txt', t = String(b.text || '').trim().slice(0, 120);
  if (k === 'foto' && !/^data:image\/(jpeg|png|webp);base64,/.test(b.image || '')) return err(rs, 400, 'Foto inválida.'); if (k === 'txt' && !t) return err(rs, 400, 'Escreve o estado.');
  await q('INSERT INTO statuses(user_id,kind,text,image,bg) VALUES($1,$2,$3,$4,$5)', [rq.u.id, k, t, k === 'foto' ? b.image : null, /^#[0-9a-f]{6}$/i.test(b.bg || '') ? b.bg : null]); io.emit('refresh'); rs.json({ ok: 1 });
}));
app.delete('/api/statuses/:id', auth, wrap(async (rq, rs) => { await q('DELETE FROM statuses WHERE id=$1 AND (user_id=$2 OR $3)', [rq.params.id, rq.u.id, rq.u.role === 'admin']); io.emit('refresh'); rs.json({ ok: 1 }); }));
app.post('/api/statuses/:id/view', auth, wrap(async (rq, rs) => {
  const r = await q(`INSERT INTO status_views SELECT s.id,$2 FROM statuses s WHERE s.id=$1 AND s.user_id<>$2 AND ${stVisible('$2')} ON CONFLICT DO NOTHING RETURNING status_id`, [rq.params.id, rq.u.id]);
  if (r.length) { const [s] = await q('SELECT user_id FROM statuses WHERE id=$1', [rq.params.id]); io.to('u' + s.user_id).emit('refresh'); } rs.json({ ok: 1 });
}));
// ---- Grupos e setores (estilo WhatsApp: descrição, membros, admins) ----
const gm = async (gid, uid) => (await q('SELECT role FROM group_members WHERE group_id=$1 AND user_id=$2', [gid, uid]))[0];
const myGm = async (rq, rs) => { const m = await gm(+(rq.params.id || rq.params.gid), rq.u.id); if (!m) err(rs, 403, 'Não és membro deste grupo.'); return m; };
const onlyAdm = (m, rs) => m.role === 'admin' || (err(rs, 403, 'Só os admins do grupo podem fazer isto.'), false);
const okPhoto = p => /^data:image\/(jpeg|png|webp);base64,/.test(p || '') && p.length < 90000;
const join = (uid, gid) => io.in('u' + uid).socketsJoin('grp' + gid);
app.get('/api/groups', auth, wrap(async (rq, rs) => rs.json(await q(`SELECT g.id,g.name,g.kind,g.description,(g.photo IS NOT NULL AND g.photo<>'') has_photo,x.role myrole,(SELECT count(*)::int FROM group_members y WHERE y.group_id=g.id) members,(SELECT body FROM group_msgs m WHERE m.group_id=g.id ORDER BY id DESC LIMIT 1) last,(SELECT created_at FROM group_msgs m WHERE m.group_id=g.id ORDER BY id DESC LIMIT 1) last_at,(SELECT user_id FROM group_msgs m WHERE m.group_id=g.id ORDER BY id DESC LIMIT 1) last_uid FROM groups g JOIN group_members x ON x.group_id=g.id AND x.user_id=$1 ORDER BY g.id`, [rq.u.id]))));
app.post('/api/groups', auth, wrap(async (rq, rs) => {
  const b = rq.body, n = String(b.name || '').trim().slice(0, 40), k = b.kind === 'setor' && ['admin', 'mod'].includes(rq.u.role) ? 'setor' : 'grupo'; if (!n) return err(rs, 400, 'Dá um nome ao grupo.');
  const [g] = await q('INSERT INTO groups(name,description,photo,kind,owner_id) VALUES($1,$2,$3,$4,$5) RETURNING id', [n, String(b.description || '').trim().slice(0, 200), okPhoto(b.photo) ? b.photo : null, k, rq.u.id]);
  const ids = k === 'setor' ? (await q(`SELECT id FROM users WHERE status NOT IN ('suspenso','banido')`)).map(x => x.id) : (Array.isArray(b.members) ? b.members.map(Number).filter(Boolean) : []);
  for (const u of new Set([rq.u.id, ...ids])) { await q('INSERT INTO group_members(group_id,user_id,role) VALUES($1,$2,$3) ON CONFLICT DO NOTHING', [g.id, u, u === rq.u.id ? 'admin' : 'member']); join(u, g.id); }
  io.emit('refresh'); rs.json({ id: g.id });
}));
app.get('/api/groups/:id', auth, wrap(async (rq, rs) => {
  const m = await myGm(rq, rs); if (!m) return;
  const [g] = await q(`SELECT id,name,description,kind,created_at,owner_id,(photo IS NOT NULL AND photo<>'') has_photo FROM groups WHERE id=$1`, [rq.params.id]); if (!g) return err(rs, 404, 'Grupo não encontrado.');
  g.members = await q(`SELECT u.id,u.name,u.foto,u.classe,x.role FROM group_members x JOIN users u ON u.id=x.user_id WHERE x.group_id=$1 ORDER BY (x.role='admin') DESC,x.joined_at`, [rq.params.id]); g.myrole = m.role; rs.json(g);
}));
app.get('/api/groups/:id/img', auth, img('groups', 'photo'));
app.put('/api/groups/:id', auth, wrap(async (rq, rs) => {
  const m = await myGm(rq, rs); if (!m || !onlyAdm(m, rs)) return; const b = rq.body, ph = b.photo === '' ? '' : okPhoto(b.photo) ? b.photo : null;
  await q(`UPDATE groups SET name=COALESCE(NULLIF($2,''),name),description=COALESCE($3,description),photo=CASE WHEN $4::text IS NULL THEN photo WHEN $4::text='' THEN NULL ELSE $4::text END WHERE id=$1`, [rq.params.id, String(b.name || '').trim().slice(0, 40), b.description == null ? null : String(b.description).trim().slice(0, 200), ph]);
  io.emit('refresh'); rs.json({ ok: 1 });
}));
app.post('/api/groups/:id/members', auth, wrap(async (rq, rs) => {
  const m = await myGm(rq, rs); if (!m || !onlyAdm(m, rs)) return;
  for (const u of (Array.isArray(rq.body.user_ids) ? rq.body.user_ids.map(Number).filter(Boolean) : [])) { await q(`INSERT INTO group_members(group_id,user_id) SELECT $1,id FROM users WHERE id=$2 AND status NOT IN ('suspenso','banido') ON CONFLICT DO NOTHING`, [rq.params.id, u]); join(u, rq.params.id); }
  io.emit('refresh'); rs.json({ ok: 1 });
}));
app.delete('/api/groups/:id/members/:uid', auth, wrap(async (rq, rs) => {
  const gid = +rq.params.id, uid = +rq.params.uid, m = await myGm(rq, rs); if (!m) return; if (uid !== rq.u.id && !onlyAdm(m, rs)) return;
  if (!(await q('DELETE FROM group_members WHERE group_id=$1 AND user_id=$2 RETURNING 1', [gid, uid])).length) return err(rs, 404, 'Essa pessoa não está no grupo.');
  io.in('u' + uid).socketsLeave('grp' + gid); const left = await q('SELECT user_id,role FROM group_members WHERE group_id=$1 ORDER BY joined_at', [gid]);
  if (!left.length) { await q('DELETE FROM groups WHERE id=$1', [gid]); await q('DELETE FROM group_msgs WHERE group_id=$1', [gid]); }
  else if (!left.some(x => x.role === 'admin')) await q(`UPDATE group_members SET role='admin' WHERE group_id=$1 AND user_id=$2`, [gid, left[0].user_id]);
  io.emit('refresh'); rs.json({ ok: 1 });
}));
app.post('/api/groups/:id/members/:uid/role', auth, wrap(async (rq, rs) => {
  const m = await myGm(rq, rs); if (!m || !onlyAdm(m, rs)) return; const r = rq.body.role === 'admin' ? 'admin' : 'member';
  if (r === 'member' && +rq.params.uid === rq.u.id && !(await q(`SELECT 1 FROM group_members WHERE group_id=$1 AND role='admin' AND user_id<>$2`, [rq.params.id, rq.u.id])).length) return err(rs, 400, 'Promove outro admin antes de deixares de ser admin.');
  await q('UPDATE group_members SET role=$3 WHERE group_id=$1 AND user_id=$2', [rq.params.id, rq.params.uid, r]); io.emit('refresh'); rs.json({ ok: 1 });
}));
app.get('/api/groups/:id/messages', auth, wrap(async (rq, rs) => { if (await myGm(rq, rs)) rs.json((await q('SELECT m.id,m.group_id,m.user_id,u.name,m.body,m.created_at,m.reply_to,m.edited,m.fwd FROM group_msgs m JOIN users u ON u.id=m.user_id WHERE m.group_id=$1 ORDER BY m.id DESC LIMIT 150', [rq.params.id])).reverse()); }));
app.post('/api/groups/:id/messages', auth, wrap(async (rq, rs) => {
  if (!active(rq, rs) || !(await myGm(rq, rs))) return; const b = String(rq.body.body || '').trim().slice(0, 300); if (!b) return err(rs, 400, 'Mensagem vazia.'); if (!(await media.canSend(b, rq.u.id))) return err(rs, 403, 'Áudio indisponível.');
  const [m] = await q('INSERT INTO group_msgs(group_id,user_id,body,reply_to,fwd) VALUES($1,$2,$3,$4,$5) RETURNING *', [rq.params.id, rq.u.id, b, rid(rq.body.reply_to), !!rq.body.fwd]); io.to('grp' + m.group_id).emit('gmsg', { ...m, name: rq.u.name }); q('SELECT user_id FROM group_members WHERE group_id=$1 AND user_id<>$2', [m.group_id, rq.u.id]).then(r => push(r.map(x => x.user_id), { title: rq.u.name + ' (grupo)', body: preview(b), tag: 'g' + m.group_id })).catch(console.error); rs.json({ ok: 1 });
}));
app.put('/api/groups/:gid/messages/:id', auth, wrap(async (rq, rs) => {
  const b = canEdit(rq, rs); if (b === null) return; const r = await q(`UPDATE group_msgs SET body=$4,edited=true WHERE id=$1 AND group_id=$2 AND user_id=$3 AND body !~ '^(🎤audio:|::stk:)' RETURNING id,group_id,body,edited`, [rq.params.id, rq.params.gid, rq.u.id, b]);
  if (!r.length) return err(rs, 404, 'Não podes editar esta mensagem.'); io.to('grp' + r[0].group_id).emit('editg', r[0]); rs.json({ ok: 1 });
}));
app.delete('/api/groups/:gid/messages/:id', auth, wrap(async (rq, rs) => {
  const r = await q(`DELETE FROM group_msgs WHERE id=$1 AND group_id=$2 AND (user_id=$3 OR $4 OR EXISTS(SELECT 1 FROM group_members WHERE group_id=$2 AND user_id=$3 AND role='admin')) RETURNING id`, [rq.params.id, rq.params.gid, rq.u.id, rq.u.role === 'admin']);
  if (!r.length) return err(rs, 403, 'Não podes apagar esta mensagem.'); io.to('grp' + rq.params.gid).emit('delg', r[0].id); rs.json({ ok: 1 });
}));
// ---- Stickers (criados pelos utilizadores) ----
app.get('/api/stickers', auth, wrap(async (rq, rs) => rs.json(await q('SELECT id FROM stickers WHERE user_id=$1 ORDER BY id DESC LIMIT 60', [rq.u.id]))));
app.post('/api/stickers', auth, wrap(async (rq, rs) => {
  const im = String(rq.body.image || ''); if (!/^data:image\/(png|webp);base64,/.test(im) || im.length > 400000) return err(rs, 400, 'Imagem inválida ou demasiado grande.');
  if ((await q('SELECT count(*)::int n FROM stickers WHERE user_id=$1', [rq.u.id]))[0].n >= 60) return err(rs, 400, 'Já tens 60 stickers. Apaga alguns.');
  const [s] = await q('INSERT INTO stickers(user_id,image) VALUES($1,$2) RETURNING id', [rq.u.id, im]); rs.json({ id: s.id });
}));
app.post('/api/stickers/:id/copy', auth, wrap(async (rq, rs) => {
  if ((await q('SELECT count(*)::int n FROM stickers WHERE user_id=$1', [rq.u.id]))[0].n >= 60) return err(rs, 400, 'Já tens 60 stickers. Apaga alguns.');
  const [s] = await q('INSERT INTO stickers(user_id,image) SELECT $2::int,image FROM stickers WHERE id=$1 RETURNING id', [rq.params.id, rq.u.id]); if (!s) return err(rs, 404, 'Sticker não encontrado.'); rs.json({ id: s.id });
}));
app.delete('/api/stickers/:id', auth, wrap(async (rq, rs) => { await q('DELETE FROM stickers WHERE id=$1 AND user_id=$2', [rq.params.id, rq.u.id]); rs.json({ ok: 1 }); }));
app.get('/api/stickers/:id/img', auth, img('stickers'));
// ---- Mensagens temporárias (apagam-se para todos): 'g' = chat colectivo, 'G12' = grupo, 5 = conversa privada ----
const tkey = (rq, rs) => { const p = rq.params.peer; if (p === 'g') return [0, 0]; if (/^G\d+$/.test(p)) return [-p.slice(1), 0]; const n = +p; if (!Number.isInteger(n) || n < 1) { err(rs, 400, 'Conversa inválida.'); return null; } return [Math.min(n, rq.u.id), Math.max(n, rq.u.id)]; };
app.get('/api/timer/:peer', auth, wrap(async (rq, rs) => { const k = tkey(rq, rs); if (!k) return; const [r] = await q('SELECT secs FROM chat_timers WHERE user_a=$1 AND user_b=$2', k); rs.json({ secs: r ? r.secs : 0 }); }));
app.put('/api/timer/:peer', auth, wrap(async (rq, rs) => {
  if (!active(rq, rs)) return; const k = tkey(rq, rs); if (!k) return; const p = rq.params.peer;
  if (p === 'g' && rq.u.role !== 'admin') return err(rs, 403, 'Só o admin muda o chat colectivo.');
  if (/^G\d+$/.test(p)) { const m = await gm(+p.slice(1), rq.u.id); if (!m || m.role !== 'admin') return err(rs, 403, 'Só os admins do grupo mudam isto.'); }
  const s = [0, 300, 3600, 86400, 604800].includes(+rq.body.secs) ? +rq.body.secs : 0;
  if (!s) await q('DELETE FROM chat_timers WHERE user_a=$1 AND user_b=$2', k); else await q('INSERT INTO chat_timers(user_a,user_b,secs,since) VALUES($1,$2,$3,now()) ON CONFLICT(user_a,user_b) DO UPDATE SET secs=excluded.secs,since=now()', [...k, s]);
  rs.json({ ok: 1 });
}));
setInterval(async () => { try {
  (await q(`DELETE FROM messages m USING chat_timers t WHERE t.user_a=0 AND t.user_b=0 AND t.secs>0 AND m.created_at>=t.since AND m.created_at<now()-make_interval(secs=>t.secs) RETURNING m.id`)).forEach(x => io.emit('del', x.id));
  (await q(`DELETE FROM dms d USING chat_timers t WHERE t.user_a=least(d.from_id,d.to_id) AND t.user_b=greatest(d.from_id,d.to_id) AND t.secs>0 AND d.created_at>=t.since AND d.created_at<now()-make_interval(secs=>t.secs) RETURNING d.id,d.from_id,d.to_id`)).forEach(x => io.to('u' + x.from_id).to('u' + x.to_id).emit('deldm', x.id));
  (await q(`DELETE FROM group_msgs m USING chat_timers t WHERE t.user_a=-m.group_id AND t.user_b=0 AND t.secs>0 AND m.created_at>=t.since AND m.created_at<now()-make_interval(secs=>t.secs) RETURNING m.id,m.group_id`)).forEach(x => io.to('grp' + x.group_id).emit('delg', x.id));
} catch (e) { console.error('limpeza', e.message); } }, 30000);
// ---- Feed (publicações só de texto, como no Facebook) ----
const feedLast = new Map(), feedGate = (rq, rs) => { if (rq.u.status !== 'ativo') { err(rs, 403, 'Estás castigado: não podes publicar.'); return false; } const t = Date.now(), l = feedLast.get(rq.u.id) || 0; if (t - l < 4000) { err(rs, 429, 'Calma, espera uns segundos.'); return false; } feedLast.set(rq.u.id, t); return true; };
app.get('/api/feed', auth, wrap(async (rq, rs) => rs.json(await q(`SELECT p.id,p.user_id,u.name,u.role,p.body,p.created_at,(SELECT count(*)::int FROM feed_likes l WHERE l.post_id=p.id) likes,EXISTS(SELECT 1 FROM feed_likes l WHERE l.post_id=p.id AND l.user_id=$1) liked,(SELECT count(*)::int FROM feed_comments c WHERE c.post_id=p.id) comments FROM feed_posts p JOIN users u ON u.id=p.user_id WHERE u.status NOT IN ('suspenso','banido') ORDER BY p.id DESC LIMIT 60`, [rq.u.id]))));
app.post('/api/feed', auth, wrap(async (rq, rs) => {
  const t = String((rq.body || {}).body || '').replace(/\r\n/g, '\n').trim().slice(0, 1000); if (!t) return err(rs, 400, 'Escreve alguma coisa.');
  if (!feedGate(rq, rs)) return; const [r] = await q('INSERT INTO feed_posts(user_id,body) VALUES($1,$2) RETURNING id', [rq.u.id, t]); io.emit('feedup', { id: r.id }); rs.json({ ok: 1, id: r.id });
}));
app.delete('/api/feed/:id', auth, wrap(async (rq, rs) => {
  const id = +rq.params.id; if (!(id > 0)) return err(rs, 400, 'Inválido.');
  const r = await q('DELETE FROM feed_posts WHERE id=$1 AND (user_id=$2 OR $3) RETURNING id', [id, rq.u.id, ['admin', 'mod'].includes(rq.u.role)]); if (!r.length) return err(rs, 403, 'Não podes apagar esta publicação.');
  await q('DELETE FROM feed_likes WHERE post_id=$1', [id]); await q('DELETE FROM feed_comments WHERE post_id=$1', [id]); io.emit('feedup', { id, del: 1 }); rs.json({ ok: 1 });
}));
app.post('/api/feed/:id/like', auth, wrap(async (rq, rs) => {
  const id = +rq.params.id; if (!(id > 0) || !(await q('SELECT 1 FROM feed_posts WHERE id=$1', [id])).length) return err(rs, 404, 'Publicação não encontrada.');
  const had = (await q('DELETE FROM feed_likes WHERE post_id=$1 AND user_id=$2 RETURNING 1', [id, rq.u.id])).length; if (!had) await q('INSERT INTO feed_likes(post_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [id, rq.u.id]);
  const [c] = await q('SELECT count(*)::int n FROM feed_likes WHERE post_id=$1', [id]); io.emit('feedlike', { id, likes: c.n }); rs.json({ ok: 1, liked: !had, likes: c.n });
}));
app.get('/api/feed/:id/comments', auth, wrap(async (rq, rs) => rs.json(await q(`SELECT c.id,c.user_id,u.name,c.body,c.created_at FROM feed_comments c JOIN users u ON u.id=c.user_id WHERE c.post_id=$1 ORDER BY c.id LIMIT 200`, [+rq.params.id || 0]))));
app.post('/api/feed/:id/comments', auth, wrap(async (rq, rs) => {
  const id = +rq.params.id, t = String((rq.body || {}).body || '').trim().slice(0, 400); if (!(id > 0) || !t) return err(rs, 400, 'Escreve um comentário.');
  if (!(await q('SELECT 1 FROM feed_posts WHERE id=$1', [id])).length) return err(rs, 404, 'Publicação não encontrada.'); if (!feedGate(rq, rs)) return;
  await q('INSERT INTO feed_comments(post_id,user_id,body) VALUES($1,$2,$3)', [id, rq.u.id, t]); const [c] = await q('SELECT count(*)::int n FROM feed_comments WHERE post_id=$1', [id]); io.emit('feedcom', { id, comments: c.n }); rs.json({ ok: 1, comments: c.n });
}));
app.delete('/api/feed/comments/:cid', auth, wrap(async (rq, rs) => {
  const r = await q('DELETE FROM feed_comments WHERE id=$1 AND (user_id=$2 OR $3) RETURNING post_id', [+rq.params.cid || 0, rq.u.id, ['admin', 'mod'].includes(rq.u.role)]); if (!r.length) return err(rs, 403, 'Não podes apagar.');
  const [c] = await q('SELECT count(*)::int n FROM feed_comments WHERE post_id=$1', [r[0].post_id]); io.emit('feedcom', { id: r[0].post_id, comments: c.n }); rs.json({ ok: 1, comments: c.n });
}));
// ---- Eventos ----
app.get('/api/events', auth, wrap(async (rq, rs) => rs.json(await q(`SELECT e.id,e.user_id,u.name author,u.role author_role,(CASE e.kind WHEN 'comunicado' THEN '📢 Comunicado: '||e.title WHEN 'atividade' THEN '🎯 Atividade: '||e.title ELSE e.title END) AS title,e.body,e.starts_at,e.created_at,(e.image IS NOT NULL AND e.image<>'') has_img,(SELECT count(*)::int FROM event_likes l WHERE l.event_id=e.id) likes,EXISTS(SELECT 1 FROM event_likes l WHERE l.event_id=e.id AND l.user_id=$1) liked FROM events e LEFT JOIN users u ON u.id=e.user_id ORDER BY COALESCE(e.starts_at,e.created_at) DESC LIMIT 50`, [rq.u.id]))));
app.post('/api/events/:id/like', auth, wrap(async (rq, rs) => {
  const id = +rq.params.id; if (!(id > 0)) return err(rs, 400, 'Inválido.'); if (!(await q('SELECT 1 FROM events WHERE id=$1', [id])).length) return err(rs, 404, 'Evento não encontrado.');
  const had = (await q('DELETE FROM event_likes WHERE event_id=$1 AND user_id=$2 RETURNING 1', [id, rq.u.id])).length; if (!had) await q('INSERT INTO event_likes(event_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [id, rq.u.id]);
  const [c] = await q('SELECT count(*)::int n FROM event_likes WHERE event_id=$1', [id]); io.emit('evlike', { id, likes: c.n }); rs.json({ ok: 1, liked: !had, likes: c.n });
}));
app.post('/api/events', auth, mod, wrap(async (rq, rs) => {
  const b = rq.body; if (!String(b.title || '').trim()) return err(rs, 400, 'Falta o título.'); if (b.image && !/^data:image\/(jpeg|png|webp);base64,/.test(b.image)) return err(rs, 400, 'Imagem inválida.');
  await q('INSERT INTO events(user_id,title,body,image,starts_at) VALUES($1,$2,$3,$4,$5)', [rq.u.id, String(b.title).slice(0, 80), String(b.body || '').slice(0, 500), b.image || null, b.starts_at || null]); io.emit('refresh'); rs.json({ ok: 1 });
}));
app.delete('/api/events/:id', auth, mod, wrap(async (rq, rs) => { await q('DELETE FROM events WHERE id=$1', [rq.params.id]); await q('DELETE FROM event_likes WHERE event_id=$1', [rq.params.id]); io.emit('refresh'); rs.json({ ok: 1 }); }));
// ---- Direção: ver alunos/classes e publicar comunicados e atividades (NÃO pode apagar nem desativar contas) ----
const staff = (rq, rs, n) => ['admin', 'direcao'].includes(rq.u.role) ? n() : err(rs, 403, 'Só a direção.');
app.get('/api/staff/overview', auth, staff, wrap(async (rq, rs) => rs.json({
  students: await q(`SELECT id,username,name,genero,classe,sala,curso,estados,bio,status,avisos FROM users WHERE role IN ('aluno','mod') ORDER BY classe,sala,name`),
  direcao: await q(`SELECT id,name,estados FROM users WHERE role='direcao' ORDER BY name`),
  posts: await q(`SELECT e.id,e.user_id,e.kind,e.title,e.body,e.starts_at,e.created_at,(e.image IS NOT NULL AND e.image<>'') has_img,u.name author FROM events e LEFT JOIN users u ON u.id=e.user_id WHERE e.kind IN ('comunicado','atividade') ORDER BY e.id DESC LIMIT 100`)
})));
app.post('/api/staff/posts', auth, staff, wrap(async (rq, rs) => {
  const b = rq.body || {}, k = b.kind === 'atividade' ? 'atividade' : 'comunicado', t = String(b.title || '').trim().slice(0, 80);
  if (!t) return err(rs, 400, 'Falta o título.');
  if (b.image && (!/^data:image\/(jpeg|png|webp);base64,/.test(b.image) || b.image.length > 600000)) return err(rs, 400, 'Imagem inválida ou demasiado grande.');
  const [e] = await q('INSERT INTO events(user_id,title,body,image,starts_at,kind) VALUES($1,$2,$3,$4,$5,$6) RETURNING id', [rq.u.id, t, String(b.body || '').trim().slice(0, 1000), b.image || null, b.starts_at || null, k]);
  io.emit('refresh');
  q("SELECT id FROM users WHERE id<>$1 AND status NOT IN ('suspenso','banido')", [rq.u.id]).then(r => enq(r.map(x => x.id), { title: k === 'atividade' ? '🎯 Nova atividade' : '📢 Comunicado da direção', body: t, tag: 'staff' + e.id })).catch(console.error); q('SELECT DISTINCT user_id FROM push_subs WHERE user_id<>$1', [rq.u.id]).then(r => wpOnly(r.map(x => x.user_id), { title: k === 'atividade' ? '🎯 Nova atividade' : '📢 Comunicado da direção', body: t, tag: 'staff' + e.id })).catch(console.error);
  rs.json({ ok: 1, id: e.id });
}));
app.delete('/api/staff/posts/:id', auth, staff, wrap(async (rq, rs) => {
  const r = await q(`DELETE FROM events WHERE id=$1 AND kind IN ('comunicado','atividade') AND ($2 OR user_id=$3) RETURNING id`, [rq.params.id, rq.u.role === 'admin', rq.u.id]);
  if (!r.length) return err(rs, 404, 'Não encontrada ou não és o autor.'); await q('DELETE FROM event_likes WHERE event_id=$1', [r[0].id]); io.emit('refresh'); rs.json({ ok: 1 });
}));
// ---- Painel de administração e histórico (lib/) ----
getSettings = require('./lib/admin')({ app, pool, q, auth, adm, wrap, err, io, isOwner, bcrypt, ready });
require('./lib/history')({ app, auth, wrap, err, q });
// ---- Tempo real ----
app.get('/api/online', auth, (rq, rs) => rs.json([...new Set([...io.sockets.sockets.values()].map(x => x.u && x.u.id).filter(Boolean))]));
const online = () => io.emit('online', new Set([...io.sockets.sockets.values()].map(s => s.u.id)).size);
io.use(async (s, n) => { try { const t = jwt.verify(s.handshake.auth.token, SECRET); const [u] = await q('SELECT * FROM users WHERE id=$1', [t.id]); if (!u || ['suspenso', 'banido'].includes(u.status) || !svOk(t, u)) throw 0; s.u = u; n(); } catch { n(new Error('auth')); } });
io.on('connection', async s => {
  s.join('u' + s.u.id); (await q('SELECT group_id g FROM group_members WHERE user_id=$1', [s.u.id])).forEach(r => s.join('grp' + r.g)); online();
  q('UPDATE dms SET delivered_at=now() WHERE to_id=$1 AND delivered_at IS NULL RETURNING id,from_id', [s.u.id]).then(r => { const by = {}; r.forEach(x => (by[x.from_id] = by[x.from_id] || []).push(x.id)); Object.entries(by).forEach(([f, ids]) => io.to('u' + f).emit('dmdelivered', { to: s.u.id, ids })); }).catch(console.error);
  let last = 0; s.on('msg', async x => { try { if (Date.now() - last < 600) return; last = Date.now(); const [u] = await q('SELECT status FROM users WHERE id=$1', [s.u.id]); if (u.status !== 'ativo') return s.emit('blocked'); const o = x && typeof x === 'object' ? x : { body: x }, b = String(o.body || '').trim().slice(0, 300); if (!b || !(await media.canSend(b, s.u.id))) return;
    const [m] = await q('INSERT INTO messages(user_id,body,reply_to,fwd) VALUES($1,$2,$3,$4) RETURNING id,user_id,body,created_at,reply_to,edited,fwd', [s.u.id, b, rid(o.reply_to), !!o.fwd]); io.emit('msg', { ...m, name: s.u.name }); q("SELECT id FROM users WHERE id<>$1 AND status NOT IN ('suspenso','banido')", [s.u.id]).then(r => enq(r.map(x => x.id), { title: 'Chat geral · ' + s.u.name, body: preview(b), tag: 'chat' })).catch(console.error); q('SELECT DISTINCT user_id FROM push_subs WHERE user_id<>$1', [s.u.id]).then(r => wpOnly(r.map(x => x.user_id), { title: 'Chat geral · ' + s.u.name, body: preview(b), tag: 'chat' })).catch(console.error); } catch (e) { console.error(e); } });
  let lt = 0; s.on('typing', x => { try { const now = Date.now(); if (now - lt < 1200) return; lt = now; const r = String(x && x.room || ''), me = s.u.id;
    if (r === 'g') s.broadcast.emit('typing', { room: 'g', uid: me });
    else if (/^G\d+$/.test(r)) { if (s.rooms.has('grp' + r.slice(1))) s.to('grp' + r.slice(1)).emit('typing', { room: r, uid: me }); }
    else if (/^\d+$/.test(r) && +r !== me) io.to('u' + r).emit('typing', { room: String(me), uid: me }); } catch (e) {} });
  s.on('disconnect', online);
});
// Junta o push ao service worker e à página existentes, sem mexer nos teus ficheiros em public/
const fs = require('fs');
const inject = h => { if (!h.includes('/theme.js')) h = h.replace('</head>', '<script src="/theme.js"></script></head>'); if (!h.includes('/live.js')) h = h.replace('</body>', '<script src="/live.js"></script><script src="/push.js"></script><script src="/staff.js"></script><script src="/wallpaper.js"></script><script src="/qr.js"></script><script src="/chatplus.js"></script></body>'); return h; };
app.get('/sw.js', (rq, rs) => fs.readFile(path.join(dir, 'public', 'sw.js'), 'utf8', (e, c) => rs.type('application/javascript').set('Cache-Control', 'no-cache').send("importScripts('/push-sw.js');\n" + (e ? '' : c))));
app.get(['/', '/index.html'], (rq, rs, n) => fs.readFile(path.join(dir, 'public', 'index.html'), 'utf8', (e, h) => e ? n() : rs.type('html').send(inject(h))));
app.use(express.static(path.join(dir, 'public'), { index: 'index.html' }));
ready.then(() => srv.listen(process.env.PORT || 3000, () => console.log('IMTELC Connect no ar')));
