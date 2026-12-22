const JUMPS={3:12,8:19,17:7,24:14,27:9};
const EVENTS=[['got a job',300],['won a giveaway',500],['bought a house',-400],['car broke down',-200],['went viral',800],['lost a bet',-300]];
const rnd=n=>Math.floor(Math.random()*n),norm=t=>String(t).trim().toLowerCase();
const BOARD=['snakes','life','mineopoly'];
function save(r,v){const m=/^data:(image\/png|audio\/[\w.;=, -]+?);base64,([A-Za-z0-9+/=]+)$/.exec(v||'');if(!m||r.media.length>300)return null;
 r.media.push({type:m[1],buf:Buffer.from(m[2],'base64')});return '/m/'+r.code+'/'+(r.media.length-1)}
function next(r){const P=[...r.players.values()];r.lines=[];
 if(BOARD.includes(r.mode)){if(r.phase==='lobby'){r.order=P.map(p=>p.id);r.turn=0;r.own={};r.buy=null;P.forEach(p=>{p.pos=0;p.score=r.mode==='snakes'?0:1500});r.phase='input'}else pass(r);return}
 if(r.mode==='phone'){if(r.phase==='lobby'){if(P.length<3)return;r.order=P.map(p=>p.id);r.chains=P.map(()=>[]);r.step=0;r.sub={};r.phase='input'}
  else if(r.phase==='input')collect(r);else if(++r.show>=r.chains.length)r.phase='end';return}
 if(r.phase==='input'&&r.mode==='dub'){r.phase='vote';return}
 if(r.phase==='input'||r.phase==='vote'){if(r.mode==='dub')for(const p of P){const n=P.filter(x=>x.vote===p.id).length;p.score+=100*n;if(p.input)r.lines.push(p.name+': '+n+' votes')}
  if(r.mode==='draw')r.lines.push('The word was '+r.set[r.i]);r.phase='reveal';return}
 r.i++;if(r.i>=(r.mode==='reaction'?5:r.set.length))return r.phase='end';
 r.phase='input';r.pic=null;r.hits=0;r.drawer=P[r.i%P.length].id;r.delay=2000+rnd(4000);P.forEach(p=>{p.input=null;p.vote=null})}
function collect(r){const n=r.order.length;r.order.forEach((id,k)=>{const c=r.chains[(k+r.step)%n];c.push(r.sub[id]||{text:'(nothing)'})});
 r.sub={};if(++r.step>=Math.min(n,6)){r.phase='reveal';r.show=0}}
function pass(r){r.buy=null;const n=r.order.length;for(let k=0;k<n;k++){r.turn++;const p=r.players.get(r.order[r.turn%n]);if(r.mode==='mineopoly'||p.pos<30)break}
 if(r.mode==='mineopoly'&&r.turn>=n*10){for(const i in r.own)r.players.get(r.own[i]).score+=200;r.phase='end'}
 if(r.mode==='life'&&r.order.every(id=>r.players.get(id).pos>=30))r.phase='end'}
function roll(r,me){const d=1+rnd(6);let msg=me.name+' rolled '+d;
 if(r.mode==='mineopoly'){if(me.pos+d>=20)me.score+=200;me.pos=(me.pos+d)%20;const o=r.own[me.pos];
  if(o&&o!==me.id){const c=Math.min(100,me.score);me.score-=c;r.players.get(o).score+=c;msg+=', paid rent to '+r.players.get(o).name}
  r.log=msg;if(!o&&me.pos&&me.score>=200){r.buy=me.id;return}}
 else{me.pos=Math.min(30,me.pos+d);
  if(r.mode==='snakes'){if(JUMPS[me.pos]){msg+=JUMPS[me.pos]>me.pos?', climbed a ladder':', slid down a snake';me.pos=JUMPS[me.pos]}
   r.log=msg;if(me.pos>=30){r.log=me.name+' wins!';return r.phase='end'}}
  else{const e=EVENTS[rnd(EVENTS.length)];me.score=Math.max(0,me.score+e[1]);r.log=msg+', '+e[0]}}
 pass(r)}
exports.handle=(r,path,b,me)=>{const P=[...r.players.values()];
 if(path==='/api/next'&&me.id===r.host)next(r);
 if(path==='/api/send'){const v=String(b.value??''),cur=r.order&&r.order[r.turn%r.order.length]===me.id;
  if(BOARD.includes(r.mode)&&r.phase==='input'&&cur){if(!r.buy)roll(r,me);else{if(v==='buy'){r.own[me.pos]=me.id;me.score-=200}pass(r)}}
  else if(r.mode==='phone'&&r.phase==='input'&&r.order.includes(me.id)&&!r.sub[me.id]){const u=r.step%2?save(r,v):null,t=v.trim().slice(0,80);
   if(r.step%2?u:t)r.sub[me.id]=u?{media:u}:{text:t};if(Object.keys(r.sub).length===r.order.length)collect(r)}
  else if(r.phase==='input'){
   if(r.mode==='draw'){if(me.id===r.drawer)r.pic=r.pic||save(r,v);else if(r.pic&&!me.input&&norm(v)===norm(r.set[r.i])){me.input=v;me.score+=Math.max(100,500-100*r.hits++);r.players.get(r.drawer).score+=100;if(r.hits===P.length-1)next(r)}}
   if(r.mode==='dub'&&!me.input){me.input=save(r,v);if(P.every(p=>p.input))next(r)}
   if(r.mode==='reaction'&&me.input==null){const ms=+v;me.input=v;if(ms>0){const pts=Math.max(0,300-100*r.hits++);me.score+=pts;r.lines.push(me.name+': '+ms+' ms (+'+pts+')')}else r.lines.push(me.name+' tapped too early');if(P.every(p=>p.input!=null))r.phase='reveal'}}
  else if(r.phase==='vote'&&v!==me.id&&r.players.get(v)?.input){me.vote=v;if(P.every(p=>p.vote||!P.some(x=>x!==p&&x.input)))next(r)}}
 const s={phase:r.phase,mode:r.mode,round:r.i+1,host:me.id===r.host,prompt:'',secret:'',sent:false,lines:r.phase==='reveal'?r.lines:[],players:[...P].sort((a,c)=>c.score-a.score).map(x=>x.name+': '+x.score)};
 if(r.phase==='lobby'){if(r.mode==='phone')s.secret='Needs 3 or more players.';return s}
 if(BOARD.includes(r.mode)){const cur=r.players.get(r.order[r.turn%r.order.length]);s.turn=r.turn+'-'+!!r.buy;s.lines=[r.log||''];
  s.players=r.order.map(id=>{const p=r.players.get(id);return p.name+': square '+p.pos+(r.mode==='snakes'?'':', $'+p.score)});
  if(r.phase==='input'){s.prompt=cur.name+'’s turn';if(cur===me)s.choices=r.buy?[{id:'buy',text:'Buy this square for $200'},{id:'no',text:'Pass'}]:[{id:'roll',text:'Roll the dice'}]}return s}
 if(r.mode==='phone'){s.round=(r.step||0)+1;
  if(r.phase==='reveal'){s.turn=r.show;s.chain=r.chains[r.show];s.prompt='Story '+(r.show+1)}
  else if(r.phase==='input'&&r.order.includes(me.id)){const prev=r.chains[(r.order.indexOf(me.id)+r.step)%r.order.length][r.step-1];s.sent=!!r.sub[me.id];s.kind=r.step%2?'canvas':'text';
   s.prompt=!prev?'Write a silly sentence':prev.text?'Draw: '+prev.text:'What is this drawing?';s.media=prev?.media}return s}
 if(r.phase==='end')return s;
 if(r.mode==='draw'){const mine=me.id===r.drawer;s.media=r.pic;s.sent=mine?!!r.pic:!!me.input;s.kind=mine?'canvas':r.pic?'guess':null;
  s.prompt=mine?'Draw: '+r.set[r.i]:r.pic?'Guess the drawing':r.players.get(r.drawer).name+' is drawing'}
 if(r.mode==='dub'){s.prompt='Perform: '+r.set[r.i];s.sent=r.phase==='vote'?!!me.vote:!!me.input;
  if(r.phase==='input')s.kind='audio';if(r.phase==='vote'||r.phase==='reveal')s.choices=P.filter(p=>p.input&&p!==me).map(p=>({id:p.id,text:'Vote for '+p.name,audio:p.input}));if(r.phase==='reveal')s.choices=null}
 if(r.mode==='reaction'){s.prompt='Tap when the button says TAP';s.sent=me.input!=null;if(r.phase==='input'){s.kind='tap';s.delay=r.delay}}
 return s};
