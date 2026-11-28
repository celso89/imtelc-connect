const express=require('express'),http=require('http'),{Server}=require('socket.io'),{Pool}=require('pg'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken');
const app=express(),srv=http.createServer(app),io=new Server(srv,{maxHttpBufferSize:1e5}),
pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:false},max:10}),
SECRET=process.env.JWT_SECRET||'muda-este-segredo',
CUR=['Electrónica e Telecomunicações','Informática'],
EST=['Inteligente','Estudioso(a)','Engraçado(a)','Bonito(a)','Simpático(a)','Líder','Artista','Atleta'];
const q=(s,p)=>pool.query(s,p).then(r=>r.rows),clean=(t,n)=>String(t??'').trim().slice(0,n);
const pub=u=>({id:u.id,name:u.name,genero:u.genero,classe:u.classe,sala:u.sala,curso:u.curso,estados:u.estados,bio:u.bio,foto:u.foto,status:u.status,role:u.role});
const tok=u=>jwt.sign({id:u.id},SECRET,{expiresIn:'30d'});
const wrap=f=>(req,res)=>f(req,res).catch(e=>{console.error(e);res.status(500).json({e:'Erro no servidor.'})});
async function auth(req,res,next){try{const {id}=jwt.verify((req.headers.authorization||'').slice(7),SECRET);const [u]=await q('select * from users where id=$1',[id]);
 if(!u||u.status==='suspenso')return res.status(401).json({e:'Sessão inválida ou conta suspensa.'});req.u=u;next()}catch{res.status(401).json({e:'Inicia sessão.'})}}
const act=(req,res,next)=>req.u.status==='ativo'?next():res.status(403).json({e:'Estás castigado: não podes fazer isto.'});
app.use(express.json({limit:'200kb'}));app.use(express.static('public'));
app.get('/health',(req,res)=>res.send('ok'));

app.post('/api/register',wrap(async(req,res)=>{
 const b=req.body||{},un=clean(b.username,20).toLowerCase(),name=clean(b.name,60),pw=String(b.password||'');
 if(!/^[a-z0-9_.]{3,20}$/.test(un))return res.status(400).json({e:'Utilizador: 3 a 20 letras minúsculas, números, _ ou .'});
 if(!name||pw.length<6)return res.status(400).json({e:'Indica o nome e uma palavra-passe de 6 ou mais caracteres.'});
 if(!['M','F'].includes(b.genero)||![10,11,12,13].includes(+b.classe)||!CUR.includes(b.curso))return res.status(400).json({e:'Dados inválidos.'});
 const est=(Array.isArray(b.estados)?b.estados:[]).filter(x=>EST.includes(x)).slice(0,5);
 try{const [u]=await q('insert into users(username,pass_hash,name,genero,classe,sala,curso,estados,role) values($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *',
  [un,await bcrypt.hash(pw,10),name,b.genero,+b.classe,clean(b.sala,10),b.curso,est,'aluno']);
  res.json({token:tok(u),me:pub(u)})}catch(e){if(e.code==='23505')return res.status(409).json({e:'Esse utilizador já existe.'});throw e}}));
app.post('/api/login',wrap(async(req,res)=>{const b=req.body||{},[u]=await q('select * from users where username=$1',[clean(b.username,20).toLowerCase()]);
 if(!u||!(await bcrypt.compare(String(b.password||''),u.pass_hash)))return res.status(401).json({e:'Utilizador ou palavra-passe incorretos.'});
 if(u.status==='suspenso')return res.status(403).json({e:'A tua conta está suspensa.'});res.json({token:tok(u),me:pub(u)})}));
app.get('/api/me',auth,(req,res)=>res.json({me:pub(req.u)}));
app.put('/api/me',auth,wrap(async(req,res)=>{const b=req.body||{},u=req.u;
 const classe=[10,11,12,13].includes(+b.classe)?+b.classe:u.classe,curso=CUR.includes(b.curso)?b.curso:u.curso,genero=['M','F'].includes(b.genero)?b.genero:u.genero;
 const foto=typeof b.foto==='string'&&b.foto.startsWith('data:image/jpeg')&&b.foto.length<80000?b.foto:u.foto;
 const est=(Array.isArray(b.estados)?b.estados:[]).filter(x=>EST.includes(x)).slice(0,5);
 const [n]=await q('update users set name=$2,bio=$3,classe=$4,sala=$5,curso=$6,genero=$7,estados=$8,foto=$9 where id=$1 returning *',[u.id,clean(b.name,60)||u.name,clean(b.bio,200),classe,clean(b.sala,10),curso,genero,est,foto]);
 res.json({me:pub(n)})}));
app.get('/api/users',auth,wrap(async(req,res)=>res.json(await q(`select u.id,u.name,u.genero,u.classe,u.sala,u.curso,u.estados,u.bio,u.foto,u.status,
 (select count(*) from likes where to_id=u.id)::int likes,exists(select 1 from likes where from_id=$1 and to_id=u.id) liked,
 (select case when f.accepted then 'amigos' when f.a=$1 then 'enviado' else 'recebido' end from friendships f where (f.a=$1 and f.b=u.id) or (f.b=$1 and f.a=u.id) limit 1) rel
 from users u where u.status<>'suspenso' order by u.name`,[req.u.id]))));
app.post('/api/like/:id',auth,wrap(async(req,res)=>{const id=+req.params.id;if(id!==req.u.id){const d=await pool.query('delete from likes where from_id=$1 and to_id=$2',[req.u.id,id]);
 if(!d.rowCount)await pool.query('insert into likes values($1,$2) on conflict do nothing',[req.u.id,id])}res.json({})}));
app.post('/api/friend/:id',auth,act,wrap(async(req,res)=>{const id=+req.params.id,me=req.u.id;if(id===me)return res.json({});
 const r=await pool.query('update friendships set accepted=true where a=$1 and b=$2',[id,me]);
 if(!r.rowCount)await pool.query('insert into friendships(a,b) select $1::int,$2::int where not exists(select 1 from friendships where a=$2::int and b=$1::int) and exists(select 1 from users where id=$2::int) on conflict do nothing',[me,id]);
 io.to('u'+id).emit('refresh');res.json({})}));
app.post('/api/friend/:id/reject',auth,wrap(async(req,res)=>{await q('delete from friendships where a=$1 and b=$2 and accepted=false',[+req.params.id,req.u.id]);res.json({})}));
app.get('/api/messages',auth,wrap(async(req,res)=>res.json((await q('select m.id,m.user_id,u.name,m.body,m.created_at from messages m join users u on u.id=m.user_id order by m.id desc limit 100')).reverse())));
app.get('/api/dms',auth,wrap(async(req,res)=>res.json((await q('select id,from_id,to_id,body,created_at from dms where from_id=$1 or to_id=$1 order by id desc limit 300',[req.u.id])).reverse())));
app.post('/api/dm/:id',auth,act,wrap(async(req,res)=>{const id=+req.params.id,x=clean(req.body&&req.body.body,300);if(!x||id===req.u.id)return res.status(400).json({e:'Mensagem inválida.'});
 const [t]=await q("select id from users where id=$1 and status<>'suspenso'",[id]);if(!t)return res.status(404).json({e:'Utilizador não encontrado.'});
 const [d]=await q('insert into dms(from_id,to_id,body) values($1,$2,$3) returning id,from_id,to_id,body,created_at',[req.u.id,id,x]);
 io.to('u'+id).to('u'+req.u.id).emit('dm',d);res.json({})}));

/* ── Novo: estados, apagar sms e temporárias (tabelas status e chat_timers no Neon) ── */
const isAdm=u=>u.role==='admin';
app.get('/api/status',auth,wrap(async(req,res)=>res.json(await q("select s.id,s.user_id,u.name,s.body,s.created_at from status s join users u on u.id=s.user_id where s.created_at>now()-interval '24 hours' and u.status<>'suspenso' order by s.created_at desc"))));
app.post('/api/status',auth,act,wrap(async(req,res)=>{const x=clean(req.body&&req.body.body,140);if(!x)return res.status(400).json({e:'Escreve algo.'});
 await q('insert into status(user_id,body) values($1,$2) on conflict(user_id) do update set body=excluded.body,created_at=now()',[req.u.id,x]);io.emit('status');res.json({})}));
app.delete('/api/status',auth,wrap(async(req,res)=>{await q('delete from status where user_id=$1',[req.u.id]);io.emit('status');res.json({})}));
const delGlobal=wrap(async(req,res)=>{const r=await q('delete from messages where id=$1 and (user_id=$2 or $3::boolean) returning id',[+req.params.id,req.u.id,isAdm(req.u)]);
 if(!r.length)return res.status(403).json({e:'Não podes apagar esta mensagem.'});io.emit('del',r[0].id);res.json({})});
app.delete('/api/message/:id',auth,delGlobal);app.delete('/api/admin/message/:id',auth,delGlobal);
app.delete('/api/dm/:id',auth,wrap(async(req,res)=>{const r=await q('delete from dms where id=$1 and from_id=$2 returning id,to_id',[+req.params.id,req.u.id]);
 if(!r.length)return res.status(403).json({e:'Só podes apagar as tuas mensagens.'});io.to('u'+r[0].to_id).to('u'+req.u.id).emit('deldm',r[0].id);res.json({})}));
const pr=(req,res)=>{if(req.params.peer==='g')return[0,0];const p=+req.params.peer;if(!Number.isInteger(p)||p<1){res.status(400).json({e:'Conversa inválida.'});return null}return[Math.min(p,req.u.id),Math.max(p,req.u.id)]};
app.get('/api/timer/:peer',auth,wrap(async(req,res)=>{const k=pr(req,res);if(!k)return;
 const [r]=await q('select secs,(extract(epoch from since)*1000)::bigint as since from chat_timers where user_a=$1 and user_b=$2',k);res.json(r||{secs:0,since:0})}));
app.put('/api/timer/:peer',auth,act,wrap(async(req,res)=>{const k=pr(req,res);if(!k)return;
 if(req.params.peer==='g'&&!isAdm(req.u))return res.status(403).json({e:'Só o admin muda o chat colectivo.'});
 const s=[0,300,3600,86400,604800].includes(+(req.body&&req.body.secs))?+req.body.secs:0;
 if(!s)await q('delete from chat_timers where user_a=$1 and user_b=$2',k);
 else await q('insert into chat_timers(user_a,user_b,secs,since) values($1,$2,$3,now()) on conflict(user_a,user_b) do update set secs=excluded.secs,since=now()',[...k,s]);
 res.json({})}));
setInterval(async()=>{try{
 (await q("delete from messages m using chat_timers t where t.user_a=0 and t.user_b=0 and t.secs>0 and m.created_at>=t.since and m.created_at<now()-make_interval(secs=>t.secs) returning m.id")).forEach(x=>io.emit('del',x.id));
 (await q("delete from dms d using chat_timers t where t.user_a=least(d.from_id,d.to_id) and t.user_b=greatest(d.from_id,d.to_id) and t.secs>0 and d.created_at>=t.since and d.created_at<now()-make_interval(secs=>t.secs) returning d.id,d.from_id,d.to_id")).forEach(x=>io.to('u'+x.from_id).to('u'+x.to_id).emit('deldm',x.id));
 await q("delete from status where created_at<now()-interval '24 hours'")}catch(e){console.error('limpeza',e.message)}},30000);

io.use(async(s,n)=>{try{const {id}=jwt.verify(s.handshake.auth.token,SECRET),[u]=await q('select id,status from users where id=$1',[id]);if(!u||u.status==='suspenso')throw 0;s.uid=id;n()}catch{n(new Error('auth'))}});
io.on('connection',s=>{s.join('u'+s.uid);io.emit('online',io.engine.clientsCount);let last=0;
 s.on('msg',async t=>{try{const x=clean(t,300);if(!x||Date.now()-last<700)return;last=Date.now();
  const [u]=await q('select id,name,status from users where id=$1',[s.uid]);if(!u||u.status!=='ativo')return s.emit('blocked');
  const [m]=await q('insert into messages(user_id,body) values($1,$2) returning id,created_at',[u.id,x]);
  io.emit('msg',{id:m.id,user_id:u.id,name:u.name,body:x,created_at:m.created_at})}catch(e){console.error(e)}});
 s.on('disconnect',()=>io.emit('online',io.engine.clientsCount))});
srv.listen(process.env.PORT||3000,()=>console.log('IMTELC Connect a correr'));
