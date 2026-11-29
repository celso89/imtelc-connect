import express from 'express'; import http from 'http'; import { Server } from 'socket.io'; import pg from 'pg'; import bcrypt from 'bcryptjs'; import jwt from 'jsonwebtoken';
import path from 'path'; import { fileURLToPath } from 'url';
pg.types.setTypeParser(20, v => +v);
const dir = path.dirname(fileURLToPath(import.meta.url)), SECRET = process.env.JWT_SECRET || process.env.SECRET || 'muda-isto', OWNER = (process.env.OWNER_NAME || 'Celso Martinho').toLowerCase();
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 8 }); pool.on('error', e => console.error(e.message));
const q = async (s, a = []) => (await pool.query(s, a)).rows;
// ---- Base de dados: só ADICIONA (não mexe em users, messages, dms, friendships, likes) ----
for (const s of [
 `CREATE TABLE IF NOT EXISTS statuses(id bigserial PRIMARY KEY,user_id int,kind text,text text,image text,created_at timestamptz DEFAULT now(),expires_at timestamptz DEFAULT now()+interval '24 hours')`,
 `CREATE TABLE IF NOT EXISTS status_views(status_id bigint,user_id int,PRIMARY KEY(status_id,user_id))`,
 `CREATE TABLE IF NOT EXISTS media(id bigserial PRIMARY KEY,user_id int,mime text,data bytea,created_at timestamptz DEFAULT now(),expires_at timestamptz DEFAULT now()+interval '48 hours')`,
 `CREATE TABLE IF NOT EXISTS groups(id serial PRIMARY KEY,name text,kind text DEFAULT 'grupo',owner_id int,created_at timestamptz DEFAULT now())`,
 `CREATE TABLE IF NOT EXISTS group_members(group_id int,user_id int,PRIMARY KEY(group_id,user_id))`,
 `CREATE TABLE IF NOT EXISTS group_msgs(id bigserial PRIMARY KEY,group_id int,user_id int,body text,created_at timestamptz DEFAULT now())`,
 `CREATE TABLE IF NOT EXISTS events(id serial PRIMARY KEY,user_id int,title text,body text,image text,starts_at timestamptz,created_at timestamptz DEFAULT now())`,
 `CREATE TABLE IF NOT EXISTS quizzes(id serial PRIMARY KEY,title text,questions jsonb,user_id int,created_at timestamptz DEFAULT now())`,
 `CREATE TABLE IF NOT EXISTS quiz_scores(quiz_id int,user_id int,score int,total int,PRIMARY KEY(quiz_id,user_id))`,
 `CREATE INDEX IF NOT EXISTS i_dms ON dms(from_id,to_id,id)`, `CREATE INDEX IF NOT EXISTS i_gm ON group_msgs(group_id,id)`,
 `CREATE INDEX IF NOT EXISTS i_st ON statuses(expires_at)`, `CREATE INDEX IF NOT EXISTS i_media ON media(expires_at)`,
 `CREATE UNIQUE INDEX IF NOT EXISTS u_like ON likes(from_id,to_id)`, `CREATE INDEX IF NOT EXISTS i_fr ON friendships(a,b)`
]) { try { await q(s); } catch (e) { console.error('migração:', e.message); } }
await q(`UPDATE users SET role='admin' WHERE lower(name)=$1 AND role<>'admin'`, [OWNER]); // Celso Martinho = fundador + admin
const purge = () => Promise.all([q('DELETE FROM media WHERE expires_at<now()'), q('DELETE FROM statuses WHERE expires_at<now()')]).catch(console.error); purge(); setInterval(purge, 36e5); // áudios apagados após 48 h

const app = express(), srv = http.createServer(app), io = new Server(srv, { maxHttpBufferSize: 1e5 });
app.set('trust proxy', 1); app.use(express.json({ limit: '3mb' }));
const err = (r, c, e) => r.status(c).json({ e }), tok = u => jwt.sign({ id: u.id }, SECRET, { expiresIn: '60d' });
const isOwner = u => u.name.toLowerCase() === OWNER && u.role === 'admin';
const me = u => ({ id: u.id, username: u.username, name: u.name, genero: u.genero, classe: u.classe, sala: u.sala, curso: u.curso, estados: u.estados, bio: u.bio, foto: u.foto, role: u.role, status: u.status, avisos: u.avisos, owner: isOwner(u) });
const wrap = f => (a, b, c) => f(a, b, c).catch(e => { console.error(e); err(b, 500, 'Erro no servidor.'); });
async function auth(rq, rs, n) { try { const { id } = jwt.verify((rq.headers.authorization || '').slice(7) || rq.query.t || '', SECRET); const [u] = await q('SELECT * FROM users WHERE id=$1', [id]); if (!u || ['suspenso', 'banido'].includes(u.status)) throw 0; rq.u = u; n(); } catch { err(rs, 401, 'Sessão expirada.'); } }
const mod = (rq, rs, n) => ['admin', 'mod'].includes(rq.u.role) ? n() : err(rs, 403, 'Sem permissão.');
const adm = (rq, rs, n) => rq.u.role === 'admin' ? n() : err(rs, 403, 'Só administradores.');
const active = (rq, rs) => rq.u.status === 'ativo' || (err(rs, 403, 'Estás castigado: não podes enviar.'), false);

app.post('/api/register', wrap(async (rq, rs) => {
  const b = rq.body, un = String(b.username || '').trim().toLowerCase();
  if (!/^[a-z0-9_.]{3,20}$/.test(un) || String(b.password || '').length < 6 || !String(b.name || '').trim()) return err(rs, 400, 'Preenche o nome, o utilizador (3 a 20 letras/números) e a palavra-passe (6+).');
  if ((await q('SELECT 1 FROM users WHERE lower(username)=$1', [un])).length) return err(rs, 409, 'Esse utilizador já existe.');
  const [u] = await q(`INSERT INTO users(username,pass_hash,name,genero,classe,sala,curso,estados,bio,role,status,avisos) VALUES($1,$2,$3,$4,$5,$6,$7,$8,'','aluno','ativo',0) RETURNING *`,
    [un, await bcrypt.hash(String(b.password), 10), String(b.name).trim().slice(0, 60), b.genero === 'F' ? 'F' : 'M', +b.classe || 10, String(b.sala || '').slice(0, 10), b.curso, Array.isArray(b.estados) ? b.estados.slice(0, 8) : []]);
  await q(`INSERT INTO group_members SELECT id,$1 FROM groups WHERE kind='setor'`, [u.id]); io.emit('refresh'); rs.json({ token: tok(u), me: me(u) });
}));
app.post('/api/login', wrap(async (rq, rs) => {
  const [u] = await q('SELECT * FROM users WHERE lower(username)=$1', [String(rq.body.username || '').trim().toLowerCase()]);
  if (!u || !(await bcrypt.compare(String(rq.body.password || ''), u.pass_hash))) return err(rs, 401, 'Utilizador ou palavra-passe errados.');
  if (['suspenso', 'banido'].includes(u.status)) return err(rs, 403, 'Conta suspensa ou banida.'); rs.json({ token: tok(u), me: me(u) });
}));
app.get('/api/me', auth, (rq, rs) => rs.json({ me: me(rq.u) }));
app.put('/api/me', auth, wrap(async (rq, rs) => {
  const b = rq.body, u = rq.u;
  const [n] = await q('UPDATE users SET name=$2,bio=$3,classe=$4,sala=$5,curso=$6,genero=$7,estados=$8,foto=COALESCE($9,foto) WHERE id=$1 RETURNING *',
    [u.id, String(b.name || u.name).trim().slice(0, 60) || u.name, String(b.bio || '').slice(0, 200), +b.classe || u.classe, String(b.sala || '').slice(0, 10), b.curso || u.curso, b.genero === 'F' ? 'F' : 'M', Array.isArray(b.estados) ? b.estados.slice(0, 8) : u.estados, /^data:image\//.test(b.foto || '') ? b.foto : null]);
  io.emit('refresh'); rs.json({ me: me(n) });
}));
app.get('/api/users', auth, wrap(async (rq, rs) => rs.json(await q(`SELECT u.id,u.name,u.genero,u.classe,u.sala,u.curso,u.estados,u.bio,u.foto,u.role,u.status,(lower(u.name)=$2 AND u.role='admin') owner,
 (SELECT count(*)::int FROM likes l WHERE l.to_id=u.id) likes,EXISTS(SELECT 1 FROM likes l WHERE l.to_id=u.id AND l.from_id=$1) liked,
 (SELECT text FROM statuses s WHERE s.user_id=u.id AND s.kind='txt' AND s.expires_at>now() ORDER BY id DESC LIMIT 1) estado,
 CASE WHEN EXISTS(SELECT 1 FROM friendships f WHERE f.accepted AND ((f.a=$1 AND f.b=u.id) OR (f.b=$1 AND f.a=u.id))) THEN 'amigos'
 WHEN EXISTS(SELECT 1 FROM friendships f WHERE NOT f.accepted AND f.a=$1 AND f.b=u.id) THEN 'enviado'
 WHEN EXISTS(SELECT 1 FROM friendships f WHERE NOT f.accepted AND f.b=$1 AND f.a=u.id) THEN 'recebido' END rel
 FROM users u WHERE u.status NOT IN ('suspenso','banido') ORDER BY u.name`, [rq.u.id, OWNER]))));
app.post('/api/friend/:id', auth, wrap(async (rq, rs) => {
  const a = rq.u.id, b = +rq.params.id; if (a === b) return err(rs, 400, 'Inválido.');
  const r = await q('UPDATE friendships SET accepted=true WHERE a=$2 AND b=$1 AND NOT accepted RETURNING 1', [a, b]);
  if (!r.length && !(await q('SELECT 1 FROM friendships WHERE (a=$1 AND b=$2) OR (a=$2 AND b=$1)', [a, b])).length) await q('INSERT INTO friendships(a,b,accepted) VALUES($1,$2,false)', [a, b]);
  io.emit('refresh'); rs.json({ ok: 1 });
}));
app.post('/api/friend/:id/reject', auth, wrap(async (rq, rs) => { await q('DELETE FROM friendships WHERE a=$2 AND b=$1 AND NOT accepted', [rq.u.id, +rq.params.id]); io.emit('refresh'); rs.json({ ok: 1 }); }));
app.post('/api/like/:id', auth, wrap(async (rq, rs) => {
  const a = rq.u.id, b = +rq.params.id; if (a !== b && !(await q('DELETE FROM likes WHERE from_id=$1 AND to_id=$2 RETURNING 1', [a, b])).length) await q('INSERT INTO likes(from_id,to_id) VALUES($1,$2)', [a, b]);
  io.emit('refresh'); rs.json({ ok: 1 });
}));
// ---- Mensagens ----
app.get('/api/messages', auth, wrap(async (rq, rs) => rs.json((await q('SELECT m.id,m.user_id,u.name,m.body,m.created_at FROM messages m JOIN users u ON u.id=m.user_id ORDER BY m.id DESC LIMIT 150')).reverse())));
app.get('/api/dms', auth, wrap(async (rq, rs) => rs.json((await q('SELECT id,from_id,to_id,body,created_at FROM dms WHERE from_id=$1 OR to_id=$1 ORDER BY id DESC LIMIT 500', [rq.u.id])).reverse())));
app.post('/api/dm/:id', auth, wrap(async (rq, rs) => {
  if (!active(rq, rs)) return; const b = String(rq.body.body || '').trim().slice(0, 300), to = +rq.params.id; if (!b) return err(rs, 400, 'Mensagem vazia.');
  const [d] = await q('INSERT INTO dms(from_id,to_id,body) VALUES($1,$2,$3) RETURNING *', [rq.u.id, to, b]); io.to('u' + to).to('u' + rq.u.id).emit('dm', d); rs.json(d);
}));
app.delete('/api/dm/:id', auth, wrap(async (rq, rs) => {
  const r = await q('DELETE FROM dms WHERE id=$1 AND from_id=$2 RETURNING *', [rq.params.id, rq.u.id]); if (!r.length) return err(rs, 404, 'Não encontrada.');
  io.to('u' + r[0].from_id).to('u' + r[0].to_id).emit('deldm', r[0].id); rs.json({ ok: 1 });
}));
const delMsg = admin => wrap(async (rq, rs) => {
  const r = await q(`DELETE FROM messages WHERE id=$1 AND ($2 OR user_id=$3) RETURNING id`, [rq.params.id, rq.u.role === 'admin' && admin, rq.u.id]);
  if (!r.length) return err(rs, 404, 'Não encontrada.'); io.emit('del', r[0].id); rs.json({ ok: 1 });
});
app.delete('/api/message/:id', auth, delMsg(false)); app.delete('/api/admin/message/:id', auth, adm, delMsg(true));
// ---- Áudio (máx. 1 min no cliente, ~900 KB no servidor, apagado após 48 h) ----
app.post('/api/audio', auth, express.raw({ type: 'audio/*', limit: '900kb' }), wrap(async (rq, rs) => {
  if (!active(rq, rs)) return; if (!Buffer.isBuffer(rq.body) || !rq.body.length) return err(rs, 400, 'Áudio vazio.');
  const [m] = await q('INSERT INTO media(user_id,mime,data) VALUES($1,$2,$3) RETURNING id', [rq.u.id, rq.headers['content-type'].split(';')[0], rq.body]); rs.json({ id: m.id });
}));
app.get('/api/audio/:id', auth, wrap(async (rq, rs) => {
  const [m] = await q('SELECT mime,data FROM media WHERE id=$1 AND expires_at>now()', [rq.params.id]); if (!m) return rs.status(404).end();
  const b = m.data, r = /bytes=(\d*)-(\d*)/.exec(rq.headers.range || ''); rs.type(m.mime).set({ 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600' });
  if (r) { const s = +r[1] || 0, e = r[2] ? +r[2] : b.length - 1; return rs.status(206).set('Content-Range', `bytes ${s}-${e}/${b.length}`).send(b.subarray(s, e + 1)); } rs.send(b);
}));
// ---- Estados (foto ou texto, 24 h) ----
const img = tb => wrap(async (rq, rs) => { const [r] = await q(`SELECT image FROM ${tb} WHERE id=$1`, [rq.params.id]), m = r && /^data:(image\/\w+);base64,(.+)$/.exec(r.image || ''); if (!m) return rs.status(404).end(); rs.type(m[1]).set('Cache-Control', 'private, max-age=86400').send(Buffer.from(m[2], 'base64')); });
app.get('/api/statuses/:id/img', auth, img('statuses')); app.get('/api/events/:id/img', auth, img('events'));
app.get('/api/statuses', auth, wrap(async (rq, rs) => rs.json(await q(`SELECT s.id,s.user_id,s.kind,s.text,s.created_at,(SELECT count(*)::int FROM status_views v WHERE v.status_id=s.id) views FROM statuses s WHERE s.expires_at>now() ORDER BY s.id`))));
app.post('/api/statuses', auth, wrap(async (rq, rs) => {
  const b = rq.body, k = b.kind === 'foto' ? 'foto' : 'txt', t = String(b.text || '').trim().slice(0, 120);
  if (k === 'foto' && !/^data:image\/(jpeg|png|webp);base64,/.test(b.image || '')) return err(rs, 400, 'Foto inválida.'); if (k === 'txt' && !t) return err(rs, 400, 'Escreve o estado.');
  await q('INSERT INTO statuses(user_id,kind,text,image) VALUES($1,$2,$3,$4)', [rq.u.id, k, t, k === 'foto' ? b.image : null]); io.emit('refresh'); rs.json({ ok: 1 });
}));
app.delete('/api/statuses/:id', auth, wrap(async (rq, rs) => { await q('DELETE FROM statuses WHERE id=$1 AND (user_id=$2 OR $3)', [rq.params.id, rq.u.id, rq.u.role === 'admin']); io.emit('refresh'); rs.json({ ok: 1 }); }));
app.post('/api/statuses/:id/view', auth, wrap(async (rq, rs) => {
  const r = await q('INSERT INTO status_views SELECT s.id,$2 FROM statuses s WHERE s.id=$1 AND s.user_id<>$2 ON CONFLICT DO NOTHING RETURNING status_id', [rq.params.id, rq.u.id]);
  if (r.length) { const [s] = await q('SELECT user_id FROM statuses WHERE id=$1', [rq.params.id]); io.to('u' + s.user_id).emit('refresh'); } rs.json({ ok: 1 });
}));
// ---- Grupos e setores ----
const mem = async (rq, rs) => (await q('SELECT 1 FROM group_members WHERE group_id=$1 AND user_id=$2', [rq.params.id || rq.params.gid, rq.u.id])).length || (err(rs, 403, 'Não és membro.'), 0);
app.get('/api/groups', auth, wrap(async (rq, rs) => rs.json(await q(`SELECT g.id,g.name,g.kind,g.owner_id,(SELECT count(*)::int FROM group_members x WHERE x.group_id=g.id) members,(SELECT body FROM group_msgs m WHERE m.group_id=g.id ORDER BY id DESC LIMIT 1) last FROM groups g WHERE EXISTS(SELECT 1 FROM group_members x WHERE x.group_id=g.id AND x.user_id=$1) ORDER BY g.id`, [rq.u.id]))));
app.post('/api/groups', auth, wrap(async (rq, rs) => {
  const b = rq.body, n = String(b.name || '').trim().slice(0, 40), k = b.kind === 'setor' && ['admin', 'mod'].includes(rq.u.role) ? 'setor' : 'grupo'; if (!n) return err(rs, 400, 'Dá um nome.');
  const [g] = await q('INSERT INTO groups(name,kind,owner_id) VALUES($1,$2,$3) RETURNING id', [n, k, rq.u.id]);
  const ids = k === 'setor' ? (await q(`SELECT id FROM users WHERE status NOT IN ('suspenso','banido')`)).map(x => x.id) : [...new Set([rq.u.id, ...(Array.isArray(b.members) ? b.members.map(Number).filter(Boolean) : [])])];
  for (const u of ids) { await q('INSERT INTO group_members VALUES($1,$2) ON CONFLICT DO NOTHING', [g.id, u]); io.in('u' + u).socketsJoin('grp' + g.id); } io.emit('refresh'); rs.json({ id: g.id });
}));
app.get('/api/groups/:id/messages', auth, wrap(async (rq, rs) => { if (await mem(rq, rs)) rs.json((await q('SELECT m.id,m.group_id,m.user_id,u.name,m.body,m.created_at FROM group_msgs m JOIN users u ON u.id=m.user_id WHERE m.group_id=$1 ORDER BY m.id DESC LIMIT 150', [rq.params.id])).reverse()); }));
app.post('/api/groups/:id/messages', auth, wrap(async (rq, rs) => {
  if (!active(rq, rs) || !(await mem(rq, rs))) return; const b = String(rq.body.body || '').trim().slice(0, 300); if (!b) return err(rs, 400, 'Mensagem vazia.');
  const [m] = await q('INSERT INTO group_msgs(group_id,user_id,body) VALUES($1,$2,$3) RETURNING *', [rq.params.id, rq.u.id, b]); io.to('grp' + m.group_id).emit('gmsg', { ...m, name: rq.u.name }); rs.json({ ok: 1 });
}));
app.delete('/api/groups/:gid/messages/:id', auth, wrap(async (rq, rs) => {
  const r = await q('DELETE FROM group_msgs WHERE id=$1 AND group_id=$2 AND (user_id=$3 OR $4) RETURNING id', [rq.params.id, rq.params.gid, rq.u.id, rq.u.role === 'admin']);
  if (!r.length) return err(rs, 404, 'Não encontrada.'); io.to('grp' + rq.params.gid).emit('delg', r[0].id); rs.json({ ok: 1 });
}));
// ---- Eventos ----
app.get('/api/events', auth, wrap(async (rq, rs) => rs.json(await q(`SELECT id,user_id,title,body,starts_at,created_at,(image IS NOT NULL AND image<>'') has_img FROM events ORDER BY COALESCE(starts_at,created_at) DESC LIMIT 50`))));
app.post('/api/events', auth, mod, wrap(async (rq, rs) => {
  const b = rq.body; if (!String(b.title || '').trim()) return err(rs, 400, 'Falta o título.'); if (b.image && !/^data:image\/(jpeg|png|webp);base64,/.test(b.image)) return err(rs, 400, 'Imagem inválida.');
  await q('INSERT INTO events(user_id,title,body,image,starts_at) VALUES($1,$2,$3,$4,$5)', [rq.u.id, String(b.title).slice(0, 80), String(b.body || '').slice(0, 500), b.image || null, b.starts_at || null]); io.emit('refresh'); rs.json({ ok: 1 });
}));
app.delete('/api/events/:id', auth, mod, wrap(async (rq, rs) => { await q('DELETE FROM events WHERE id=$1', [rq.params.id]); io.emit('refresh'); rs.json({ ok: 1 }); }));
// ---- Quiz ----
app.get('/api/quizzes', auth, wrap(async (rq, rs) => rs.json(await q(`SELECT z.id,z.title,jsonb_array_length(z.questions)::int total,(SELECT jsonb_agg(jsonb_build_object('q',e->>'q','o',e->'o')) FROM jsonb_array_elements(z.questions) e) qs,(SELECT score FROM quiz_scores s WHERE s.quiz_id=z.id AND s.user_id=$1) mine FROM quizzes z ORDER BY z.id DESC`, [rq.u.id]))));
app.post('/api/quizzes', auth, mod, wrap(async (rq, rs) => {
  const qs = (rq.body.questions || []).filter(x => x.q && Array.isArray(x.o) && x.o.length > 1 && Number.isInteger(x.a)).slice(0, 30); if (!String(rq.body.title || '').trim() || !qs.length) return err(rs, 400, 'Quiz inválido: precisa de título e perguntas com uma opção marcada com *.');
  await q('INSERT INTO quizzes(title,questions,user_id) VALUES($1,$2,$3)', [String(rq.body.title).slice(0, 80), JSON.stringify(qs), rq.u.id]); io.emit('refresh'); rs.json({ ok: 1 });
}));
app.post('/api/quizzes/:id/answer', auth, wrap(async (rq, rs) => {
  const [z] = await q('SELECT questions FROM quizzes WHERE id=$1', [rq.params.id]); if (!z) return err(rs, 404, 'Não existe.');
  const a = rq.body.answers || [], score = z.questions.reduce((s, x, i) => s + (a[i] === x.a ? 1 : 0), 0);
  await q('INSERT INTO quiz_scores VALUES($1,$2,$3,$4) ON CONFLICT(quiz_id,user_id) DO UPDATE SET score=GREATEST(quiz_scores.score,$3),total=$4', [rq.params.id, rq.u.id, score, z.questions.length]);
  rs.json({ score, total: z.questions.length, board: await q('SELECT u.name,s.score FROM quiz_scores s JOIN users u ON u.id=s.user_id WHERE s.quiz_id=$1 ORDER BY s.score DESC,u.name LIMIT 5', [rq.params.id]) });
}));
// ---- Administração (o fundador promove, bane e remove) ----
app.get('/api/admin/users', auth, adm, wrap(async (rq, rs) => rs.json(await q('SELECT id,username,name,classe,role,status,avisos FROM users ORDER BY id'))));
app.post('/api/admin/:id/:a', auth, adm, wrap(async (rq, rs) => {
  const id = +rq.params.id, a = rq.params.a, [t] = await q('SELECT * FROM users WHERE id=$1', [id]);
  if (!t) return err(rs, 404, 'Não existe.'); if (t.role === 'admin' || t.id === rq.u.id) return err(rs, 403, 'Não podes alterar um administrador.');
  if (['promover', 'rebaixar', 'banir', 'remover'].includes(a) && !isOwner(rq.u)) return err(rs, 403, 'Só o fundador pode fazer isto.');
  const S = { avisar: `avisos=avisos+1,status=CASE WHEN avisos+1>=3 THEN 'castigado' ELSE status END`, castigar: `status='castigado'`, suspender: `status='suspenso'`, reativar: `status='ativo',avisos=0`, banir: `status='banido'`, promover: `role='mod'`, rebaixar: `role='aluno'` };
  if (a === 'remover') await q('DELETE FROM users WHERE id=$1', [id]); else if (S[a]) await q(`UPDATE users SET ${S[a]} WHERE id=$1`, [id]); else return err(rs, 400, 'Ação inválida.');
  if (['suspender', 'banir', 'remover'].includes(a)) io.to('u' + id).emit('kick'); if (a === 'castigar') io.to('u' + id).emit('blocked'); io.emit('refresh'); rs.json({ ok: 1 });
}));
// ---- Tempo real ----
const online = () => io.emit('online', new Set([...io.sockets.sockets.values()].map(s => s.u.id)).size);
io.use(async (s, n) => { try { const { id } = jwt.verify(s.handshake.auth.token, SECRET); const [u] = await q('SELECT * FROM users WHERE id=$1', [id]); if (!u || ['suspenso', 'banido'].includes(u.status)) throw 0; s.u = u; n(); } catch { n(new Error('auth')); } });
io.on('connection', async s => {
  s.join('u' + s.u.id); (await q('SELECT group_id g FROM group_members WHERE user_id=$1', [s.u.id])).forEach(r => s.join('grp' + r.g)); online();
  s.on('msg', async x => { try { const [u] = await q('SELECT status FROM users WHERE id=$1', [s.u.id]); if (u.status !== 'ativo') return s.emit('blocked'); const b = String(x || '').trim().slice(0, 300); if (!b) return;
    const [m] = await q('INSERT INTO messages(user_id,body) VALUES($1,$2) RETURNING id,user_id,body,created_at', [s.u.id, b]); io.emit('msg', { ...m, name: s.u.name }); } catch (e) { console.error(e); } });
  s.on('disconnect', online);
});
app.use(express.static(path.join(dir, 'public'), { index: 'index.html' }));
srv.listen(process.env.PORT || 3000, () => console.log('IMTELC Connect no ar'));
