const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const D=__dirname,PORT=process.env.PORT||8090,rooms=new Map();
const data=()=>JSON.parse(fs.readFileSync(path.join(D,'data/games.json'),'utf8'));
const MODES={classic:'quiz',gold:'quiz',survival:'quiz',caption:'caption',bluff:'bluff',impostor:'impostor',rare:'rare',herd:'herd',closest:'closest',draw:'draw',phone:'phone',dub:'dub',snakes:'board',life:'board',mineopoly:'board',reaction:'reaction'};
const more=require('./more'),EXTRA=['draw','phone','dub','snakes','life','mineopoly','reaction'];
const norm=t=>String(t||'').trim().toLowerCase(),mix=a=>a.map(x=>[Math.random(),x]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
const all=r=>[...r.players.values()],active=r=>all(r).filter(p=>r.mode!=='survival'||p.alive);
function begin(r){r.i++;const q=r.set[r.i];if(!q)return r.phase='end';
 r.phase='input';r.lines=[];r.opts=null;r.order=0;all(r).forEach(p=>{p.input=null;p.vote=null;p.secret=''});
 if(r.mode==='impostor'){const odd=mix(all(r))[0];r.odd=odd.id;all(r).forEach(p=>p.secret='Your word: '+q[p===odd?1:0])}}
function resolve(r){const q=r.set[r.i],ps=active(r),L=r.lines;
 if(MODES[r.mode]==='quiz'){const right=ps.filter(p=>p.input===q.options[q.answer]);L.push('Answer: '+q.options[q.answer]);
  for(const p of right){if(r.mode==='classic')p.score+=Math.max(500,1000-p.at*25);
   if(r.mode==='survival')p.score+=100;
   if(r.mode==='gold'){const top=all(r).filter(x=>x!==p).sort((a,b)=>b.score-a.score)[0];
    if(top&&top.score&&Math.random()<.3){const n=Math.ceil(top.score/4);top.score-=n;p.score+=n;L.push(p.name+' stole '+n+' gold from '+top.name)}
    else p.score+=100+100*Math.floor(Math.random()*3)}}
  if(r.mode==='survival'&&right.length){ps.filter(p=>!right.includes(p)).forEach(p=>{p.alive=false;L.push(p.name+' is out')});if(right.length===1)r.set.length=r.i+1}}
 if(r.mode==='rare'||r.mode==='herd'){const n={};ps.forEach(p=>p.input&&(n[norm(p.input)]=(n[norm(p.input)]||0)+1));
  for(const p of ps){if(!p.input)continue;const t=norm(p.input),ok=r.mode==='herd'||q.answers.includes(t),pts=!ok?0:r.mode==='rare'?Math.round(100/n[t]):100*(n[t]-1);p.score+=pts;L.push(p.name+': '+p.input+' (+'+pts+')')}}
 if(r.mode==='closest'){const g=ps.filter(p=>p.input&&!isNaN(+p.input)),d=p=>Math.abs(+p.input-q.answer),best=Math.min(...g.map(d));L.push('Answer: '+q.answer);
  g.forEach(p=>{if(d(p)===best)p.score+=500;L.push(p.name+': '+p.input+(d(p)===best?' (closest!)':''))})}
 if(r.opts){const votes=id=>ps.filter(p=>p.vote===id);
  for(const o of r.opts){const v=votes(o.id),a=r.players.get(o.id);L.push((a?a.name:'THE TRUTH')+': '+o.text+' ('+v.length+' votes)');
   if(a&&r.mode==='caption')a.score+=100*v.length;
   if(r.mode==='bluff'){if(a)a.score+=250*v.length;else v.forEach(p=>p.score+=500)}}
  if(r.mode==='impostor'){const odd=r.players.get(r.odd),hit=votes(r.odd);L.push('The impostor was '+odd.name);
   if(hit.length>ps.length/2)hit.forEach(p=>p.score+=300);else odd.score+=600}}
 r.phase='reveal'}
function advance(r){
 if(r.phase==='lobby'||r.phase==='reveal')return begin(r);
 if(r.phase==='input'&&['caption','bluff','impostor'].includes(r.mode)){r.phase='vote';
  r.opts=active(r).filter(p=>p.input).map(p=>({id:p.id,text:p.input}));
  if(r.mode==='bluff')r.opts.push({id:'truth',text:r.set[r.i].truth});r.opts=mix(r.opts);return}
 if(r.phase==='input'||r.phase==='vote')resolve(r)}
function api(p,b){
 if(p==='/api/create'){for(const[k,x]of rooms)if(Date.now()-x.seen>36e5*3)rooms.delete(k);
  if(!MODES[b.mode]||rooms.size>=100)return{error:'Could not create a room.'};
  let code;do code=String(crypto.randomInt(1000,10000));while(rooms.has(code));
  rooms.set(code,{mode:b.mode,code,media:[],set:mix(data()[MODES[b.mode]]||[]).slice(0,10),players:new Map(),phase:'lobby',i:-1,lines:[],seen:Date.now()});b.code=code;p='/api/join'}
 const r=rooms.get(String(b.code));if(!r)return{error:'Room not found.'};r.seen=Date.now();
 if(p==='/api/join'){const name=String(b.name||'').trim().slice(0,20);if(!name)return{error:'Enter a name.'};if(r.players.size>=100)return{error:'Room is full.'};
  const id=crypto.randomUUID();r.players.set(id,{id,name,score:0,alive:true,secret:''});r.host=r.host||id;return{id,code:String(b.code)}}
 const me=r.players.get(b.id);if(!me)return{error:'Join the room first.'};
 if(EXTRA.includes(r.mode))return more.handle(r,p,b,me);
 if(p==='/api/next'&&me.id===r.host){if(r.mode==='impostor'&&r.players.size<3)return{error:'Impostor needs 3 players.'};advance(r)}
 if(p==='/api/send'&&(r.mode!=='survival'||me.alive)){const v=String(b.value||'').trim().slice(0,80);
  if(r.phase==='input'&&v&&me.input==null){me.input=v;me.at=r.order++}
  if(r.phase==='vote'&&v!==me.id&&r.opts.some(o=>o.id===v))me.vote=v;
  const ps=active(r);if(ps.every(x=>r.phase==='input'?x.input!=null:r.phase==='vote'&&x.vote!=null))advance(r)}
 const q=r.set[r.i],live=r.phase!=='lobby'&&r.phase!=='end';
 return{phase:r.phase,mode:r.mode,round:r.i+1,host:me.id===r.host,out:!me.alive,secret:me.secret,sent:r.phase==='vote'?me.vote!=null:me.input!=null,
  prompt:live?(r.mode==='impostor'?'Give a one-word clue, then vote for the impostor.':q.q):'',
  choices:r.phase==='input'&&MODES[r.mode]==='quiz'?q.options.map(o=>({id:o,text:o})):r.phase==='vote'?r.opts.filter(o=>o.id!==me.id).map(o=>({id:o.id,text:r.mode==='impostor'?r.players.get(o.id).name+': '+o.text:o.text})):null,
  lines:r.phase==='reveal'?r.lines:[],players:all(r).sort((a,b)=>b.score-a.score).map(x=>x.name+': '+x.score)}}
const files={'/':'index.html','/play':'play.html','/style.css':'style.css'};
http.createServer((req,res)=>{const u=req.url.split('?')[0];
 if(u.startsWith('/m/')){const[,,c,n]=u.split('/'),m=rooms.get(c)?.media[n];if(!m){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':m.type,'X-Content-Type-Options':'nosniff'});return res.end(m.buf)}
 if(u.startsWith('/api/')){let s='';req.on('data',c=>{s+=c;if(s.length>600000)req.destroy()});
  req.on('end',()=>{let o;try{o=api(u,JSON.parse(s)||{})}catch(e){console.error(e);o={error:'Something went wrong.'}}
   res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(o))})}
 else{const f=files[u];if(!f){res.writeHead(404);return res.end('Not found')}
  res.writeHead(200,{'Content-Type':(f.endsWith('css')?'text/css':'text/html')+'; charset=utf-8'});fs.createReadStream(path.join(D,'public',f)).pipe(res)}
}).listen(PORT,'127.0.0.1',()=>console.log('http://localhost:'+PORT));
