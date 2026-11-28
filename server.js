const express=require('express'),http=require('http'),{Server}=require('socket.io'),{Pool}=require('pg'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken');
const app=express(),srv=http.createServer(app),io=new Server(srv,{maxHttpBufferSize:1e5}),
pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:false},max:10}),
SECRET=process.env.JWT_SECRET||'muda-este-segredo',ADMIN=(process.env.ADMIN_USERNAME||'').toLowerCase().trim(),
CUR=['Electrónica e Telecomunicações','Informática'],
EST=['Inteligente','Estudioso(a)','Engraçado(a)','Bonito(a)','Simpático(a)','Líder','Artista','Atleta'];
const q=(s,p)=>pool.query(s,p).then(r=>r.rows),clean=(t,n)=>String(t??'').trim().slice(0,n);
const pub=u=>({id:u.id,name:u.name,genero:u.genero,classe:u.classe,sala:u.sala,curso:u.curso,estados:u.estados,bio:u.bio,foto:u.foto,status:u.status,role:u.role});
const tok=u=>jwt.sign({id:u.id},SECRET,{expiresIn:'30d'});
const wrap=f=>(req,res)=>f(req,res).catch(e=>{console.error(e);res.status(500).json({e:'Erro no servidor.'})});
async function auth(req,res,next){try{const {id}=jwt.verify((req.headers.authorization||'').slice(7),SECRET);const [u]=await q('select * from users where id=$1',[id]);
 if(!u||u.status==='suspenso')return res.status(401).json({e:'Sessão inválida ou conta suspensa.'});req.u=u;next()}catch{res.status(401).json({e:'Inicia sessão.'})}}
const adm=(req,res,next)=>req.u.role==='admin'?next():res.status(403).json({e:'Só administradores.'});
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
  [un,await bcrypt.hash(pw,10),name,b.genero,+b.classe,clean(b.sala,10),b.curso,est,ADMIN&&un===ADMIN?'admin':'aluno']);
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
app.get('/api/admin/users',auth,adm,wrap(async(req,res)=>res.json(await q('select id,name,username,classe,curso,status,avisos,role from users order by id'))));
const AC={avisar:'update users set avisos=avisos+1 where id=$1',castigar:"update users set status='castigado' where id=$1",suspender:"update users set status='suspenso' where id=$1",reativar:"update users set status='ativo' where id=$1",remover:'delete from users where id=$1'};
app.post('/api/admin/:id/:a',auth,adm,wrap(async(req,res)=>{const id=+req.params.id,sql=AC[req.params.a];if(!sql||id===req.u.id)return res.status(400).json({e:'Ação inválida.'});
 const [t]=await q('select role from users where id=$1',[id]);if(!t||t.role==='admin')return res.status(400).json({e:'Não podes agir sobre outro administrador.'});
 await q(sql,[id]);if(['suspender','remover'].includes(req.params.a)){io.to('u'+id).emit('kick');io.in('u'+id).disconnectSockets(true)}io.emit('refresh');res.json({})}));
app.delete('/api/admin/message/:id',auth,adm,wrap(async(req,res)=>{await q('delete from messages where id=$1',[+req.params.id]);io.emit('del',+req.params.id);res.json({})}));

io.use(async(s,n)=>{try{const {id}=jwt.verify(s.handshake.auth.token,SECRET),[u]=await q('select id,status from users where id=$1',[id]);if(!u||u.status==='suspenso')throw 0;s.uid=id;n()}catch{n(new Error('auth'))}});
io.on('connection',s=>{s.join('u'+s.uid);io.emit('online',io.engine.clientsCount);let last=0;
 s.on('msg',async t=>{try{const x=clean(t,300);if(!x||Date.now()-last<700)return;last=Date.now();
  const [u]=await q('select id,name,status from users where id=$1',[s.uid]);if(!u||u.status!=='ativo')return s.emit('blocked');
  const [m]=await q('insert into messages(user_id,body) values($1,$2) returning id,created_at',[u.id,x]);
  io.emit('msg',{id:m.id,user_id:u.id,name:u.name,body:x,created_at:m.created_at})}catch(e){console.error(e)}});
 s.on('disconnect',()=>io.emit('online',io.engine.clientsCount))});
srv.listen(process.env.PORT||3000,()=>console.log('IMTELC Connect a correr'));
