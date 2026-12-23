const $=i=>document.getElementById(i),mode=document.body.dataset.mode||null,B=API_BASE_URL;
let me={},last='';
const token=()=>{try{return localStorage.mwd_token||''}catch{return''}},auth=()=>token()?{Authorization:'Bearer '+token()}:{};
async function account(){let u=null;if(token())try{const r=await fetch(B+'/api/profile/me',{headers:auth()});if(r.ok)u=await r.json();else if(r.status===401)localStorage.removeItem('mwd_token')}catch{}
for(const i of['user','pin','signin'])$(i).hidden=!!u;$('signout').hidden=!u;$('name').hidden=!!u;$('who').textContent=u?'Signed in as '+u.username+'.':'Playing as a guest.'}
setTimeout(()=>{$('signin').onclick=async()=>{const r=await fetch(B+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:$('user').value,pin:$('pin').value})}),d=await r.json().catch(()=>({}));
$('pin').value='';if(!r.ok)return $('info').textContent=d.error||'Could not sign in.';localStorage.mwd_token=d.token;localStorage.mwd_username=d.username;localStorage.mwd_is_admin=d.is_admin;$('info').textContent='';account()};
$('signout').onclick=async()=>{await fetch(B+'/api/auth/logout',{method:'POST',headers:auth()});localStorage.removeItem('mwd_token');account()};account()});try{if(!mode)me=JSON.parse(sessionStorage.me||'{}')}catch{}
if(mode){$('code').hidden=true;$('go').textContent='Create room';$('title').textContent='Host a game'}
const api=(p,b={})=>fetch(B+'/arcade/api/'+p,{method:'POST',headers:auth(),body:JSON.stringify({...me,...b})}).then(r=>r.json());
const el=(t,x)=>{const e=document.createElement(t);e.textContent=x;return e};
$('go').onclick=async()=>{const r=await api(mode?'create':'join',{mode,cat:$('cat')?.value,rounds:$('rounds')?.value,pub:$('pub')?.checked,name:$('name').value,code:$('code').value});if(r.error)return $('info').textContent=r.error;
me=r;try{sessionStorage.me=localStorage.seat=JSON.stringify(me)}catch{}draw(await api('state'))};
const TONES={'sound-arcade':[523,659,784],'sound-bell':[1047,1319],'sound-laser':[1200,800,400],'sound-drum':[150,120]};
function buzz(){const n=TONES[equip().sound];if(n)try{const a=new AudioContext();n.forEach((f,i)=>{const o=a.createOscillator();o.type='square';o.frequency.value=f;o.connect(a.destination);o.start(a.currentTime+i*.09);o.stop(a.currentTime+i*.09+.08)})}catch{}}
const send=async v=>(buzz(),0)||draw(await api('send',{value:v}));
$('next').onclick=async()=>draw(await api('next'));
const act=async(p,b)=>draw(await api(p,b));
function controls(s){let c=$('host');if(!c){c=el('div','');c.id='host';$('next').after(c)}const sig=JSON.stringify([s.audience,s.members,s.botList,s.host,s.phase,s.locked,s.kick,s.canBot,s.teamCount,s.teams]);if(c.dataset.s===sig)return;c.dataset.s=sig;c.replaceChildren(...(s.teams||[]).map(t=>el('p',t)));
if(s.phase==='lobby'&&token())fetch(B+'/api/friends',{headers:auth()}).then(r=>r.json()).then(d=>(d.friends||[]).forEach(f=>{const b=el('button','Invite '+f.username);b.onclick=()=>{act('invite',{name:f.username});b.disabled=true};c.append(b)}));
if(!s.host)return;
const add=(t,f)=>{const b=el('button',t);b.onclick=f;c.append(b)};
add('Audience: '+(s.audience?'on':'off'),()=>act('audience'));(s.members||[]).forEach(m=>add('Switch team: '+m.name,()=>act('move',{target:m.id})));
if(s.canBot)for(const l of s.botList)add('Add '+l+' bot',()=>act('bot',{level:l}));if(s.phase==='lobby')add('Teams: '+(s.teamCount||'off'),()=>act('teams'));add(s.locked?'Unlock room':'Lock room',()=>act('lock'));if(s.phase==='end')add('Rematch',()=>act('rematch'));(s.kick||[]).forEach(p=>add('Remove '+p.name,()=>act('kick',{target:p.id})))}
function draw(s){if(s.error){$('info').textContent=s.error;return}controls(s);const rt={'room-neon':'#1b0b33','room-forest':'#0b2416'}[s.roomTheme];document.body.style.background=rt||'';
$('join').hidden=true;$('title').textContent='Room '+me.code;
$('info').textContent=s.phase==='lobby'?'Share the room code, then the host starts.':s.phase==='end'?'Game over!':s.out?'You are out. Watch the rest.':s.sent?'Locked in. Waiting for others.':'Round '+s.round;
$('secret').textContent=s.notice?'Maintenance soon: '+s.notice:s.secret;$('q').textContent=s.prompt;
$('next').hidden=!s.host||s.phase==='end';$('next').textContent=s.phase==='lobby'?'Start game':s.phase==='reveal'?'Next round':'Skip waiting';
if(s.phase==='end'&&last.indexOf('end')<0)celebrate();$('lines').replaceChildren(...s.lines.map(x=>el('li',x)));$('scores').replaceChildren(...s.players.map(x=>{const i=x.lastIndexOf(': '),li=el('li',x.slice(0,i));li.append(el('b',x.slice(i+2)));return li}));
$('mode').textContent={'classic': 'Classic quiz', 'gold': 'Gold rush', 'survival': 'Last one standing', 'caption': 'Caption Clash', 'bluff': 'Fake facts', 'impostor': 'Impostor', 'rare': 'Rare answers', 'herd': 'Community says', 'closest': 'Closest Wins', 'draw': 'Draw and guess', 'phone': 'Drawing telephone', 'dub': 'Dub Off', 'snakes': 'Snakes and ladders', 'life': 'Life journey', 'mineopoly': 'Mineopoly', 'reaction': 'Reaction Royale'}[s.mode];
const sig=[s.phase,s.round,s.sent,s.out,s.turn,s.kind,s.media].join();if(sig===last)return;last=sig;const box=$('box');box.replaceChildren();
$('media').replaceChildren(...(s.chain||(s.media?[{media:s.media}]:[])).map(c=>c.media?pic(c.media):el('p',c.text)));
if(s.sent||s.out)return;
if(s.choices)s.choices.forEach(c=>{if(c.audio){const a=el('audio','');a.controls=true;load(a,c.audio);box.append(a)}const b=el('button',c.text);b.onclick=()=>send(c.id);box.append(b)});
else if(s.kind==='canvas')canvas(box);
else if(s.kind==='audio')recorder(box);
else if(s.kind==='tap'){const b=el('button','Wait...');let t=0;const h=setTimeout(()=>{t=performance.now();b.textContent='TAP'},s.delay);b.onclick=()=>{clearTimeout(h);b.disabled=true;send(t?Math.round(performance.now()-t)||1:-1)};box.append(b)}
else if(s.phase==='input'&&(s.kind==='text'||s.kind==='guess'||!['draw','phone','dub','reaction','snakes','life','mineopoly'].includes(s.mode))){const i=el('input',''),b=el('button','Send');i.maxLength=80;b.onclick=()=>send(i.value);box.append(i,b)}}
const load=(e,u)=>fetch(B+'/arcade/'+u).then(r=>r.blob()).then(b=>e.src=URL.createObjectURL(b));
function pic(u){const i=el('img','');i.style.cssText='width:100%;background:#fff';load(i,u);return i}
function canvas(box){const c=el('canvas',''),x=c.getContext('2d');c.width=c.height=320;c.style.cssText='width:100%;touch-action:none;background:#fff';
const clear=()=>{x.fillStyle='#fff';x.fillRect(0,0,320,320)};clear();let down=false,col='#000';
const at=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*320/r.width,(e.clientY-r.top)*320/r.height]};
c.onpointerdown=e=>{down=true;c.setPointerCapture(e.pointerId);x.beginPath();x.moveTo(...at(e))};c.onpointerup=()=>down=false;
c.onpointermove=e=>{if(!down)return;x.lineWidth=col==='#fff'?20:4;x.lineCap='round';x.strokeStyle=col;x.lineTo(...at(e));x.stroke()};
box.append(c);for(const[n,v]of[['Black','#000'],['Red','#d22'],['Blue','#24c'],['Green','#182'],['Eraser','#fff'],['Clear',''],['Send drawing','go']]){const b=el('button',n);b.onclick=()=>v==='go'?send(c.toDataURL('image/png')):v?col=v:clear();box.append(b)}}
function recorder(box){const b=el('button','Record (6 seconds max)');box.append(b);let m;
b.onclick=async()=>{if(m)return m.state==='recording'&&m.stop();try{const st=await navigator.mediaDevices.getUserMedia({audio:true}),parts=[];m=new MediaRecorder(st,{audioBitsPerSecond:32000});
m.ondataavailable=e=>parts.push(e.data);m.onstop=()=>{st.getTracks().forEach(t=>t.stop());const f=new FileReader();f.onload=()=>send(f.result);f.readAsDataURL(new Blob(parts,{type:m.mimeType}))};
m.start();b.textContent='Stop and send';setTimeout(()=>m.state==='recording'&&m.stop(),6000)}catch{$('info').textContent='Allow microphone access, then try again.';m=null}}}
setInterval(async()=>{if(me.id)draw(await api('state'))},1000);

if(mode&&!['phone','snakes','life','mineopoly','reaction'].includes(mode)){const c=el('select','');c.id='cat';for(const[v,t]of[['all','All questions'],['lore','Server lore'],['minewdjhu','Minewdjhu and streams'],['gaming','Gaming'],['minecraft','Minecraft'],['general','General']].concat(mode==='classic'?[['daily','Daily challenge']]:[])){const o=el('option',t);o.value=v;c.append(o)}$('go').before(c)}
const join=new URLSearchParams(location.search).get('code');if(join)$('code').value=join.replace(/\D/g,'');

if(mode){const l=el('label','Public room (anyone can find it) '),i=el('input','');i.type='checkbox';i.id='pub';l.append(i);$('go').before(l)}
else fetch(B+'/arcade/api/rooms',{method:'POST',body:'{}'}).then(r=>r.json()).then(d=>(d.rows||[]).forEach(r=>{const b=el('button','Public '+r.mode+' room '+r.code+' ('+r.players+' in)');b.onclick=()=>$('code').value=r.code;$('go').after(b)}));

let seat;try{seat=JSON.parse(localStorage.seat||'null')}catch{}
if(seat){const b=el('button','Rejoin room '+seat.code);b.onclick=async()=>{me=seat;const s=await api('state');if(s.error){me={};localStorage.removeItem('seat');b.remove();$('info').textContent='That room has closed.';return}b.remove();draw(s)};$('go').after(b)}
const rep=el('button','Report a player or question');rep.onclick=async()=>{if(!me.id)return $('info').textContent='Join a room first.';const text=prompt('What is wrong?');if(text){const r=await(await fetch(B+'/arcade/api/report',{method:'POST',headers:auth(),body:JSON.stringify({...me,text})})).json();$('info').textContent=r.error||'Report sent to the admins.'}};$('scores').after(rep);

function celebrate(){const e=equip();buzz();
if(e.win&&!matchMedia('(prefers-reduced-motion: reduce)').matches)for(let i=0;i<60;i++){const d=el('div','');d.style.cssText='position:fixed;top:-10px;left:'+Math.random()*100+'vw;width:8px;height:12px;pointer-events:none;background:hsl('+Math.random()*360+' 90% 60%)';document.body.append(d);d.animate([{transform:'none'},{transform:'translateY(105vh) rotate(720deg)'}],{duration:1500+Math.random()*1500}).onfinish=()=>d.remove()}}

if(mode&&!['reaction','snakes','life','mineopoly','phone'].includes(mode)){const c=el('select','');c.id='rounds';for(const n of[10,5,3]){const o=el('option',n+' rounds at most');o.value=n;c.append(o)}$('go').before(c)}

const GAME={classic:'quiz',gold:'quiz',survival:'quiz',caption:'caption',bluff:'bluff',impostor:'impostor',rare:'rare',herd:'herd',closest:'closest',draw:'draw',dub:'dub'}[mode];
if(GAME){const hint={quiz:'Answers, correct one first, separated by commas',closest:'The correct number',bluff:'The true answer',rare:'At least 3 accepted answers, separated by commas',impostor:'The odd word'}[GAME],d=el('details','');d.append(el('summary','Suggest a question for this game'));
const t=el('input',''),x=el('input',''),c=el('select',''),b=el('button','Send for review'),m=el('p','');t.placeholder=GAME==='draw'?'Word to draw':GAME==='impostor'?'Main word':'Question or prompt';x.placeholder=hint||'';x.hidden=!hint;for(const v of['general','gaming','minecraft','minewdjhu','lore']){const o=el('option',v);o.value=v;c.append(o)}
b.onclick=async()=>{const r=await(await fetch(B+'/arcade/api/suggest',{method:'POST',headers:auth(),body:JSON.stringify({game:GAME,cat:c.value,text:t.value,extra:x.value})})).json();m.textContent=r.error||'Sent to the admins for review.'};d.append(t,x,c,b,m);($('scores').closest('section')||document.body).append(d)}
