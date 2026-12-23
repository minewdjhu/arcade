const $=i=>document.getElementById(i),el=(t,x)=>{const e=document.createElement(t);e.textContent=x;return e},page=document.body.dataset.page;
const api=(p,b={})=>{const t=localStorage.mwd_token;return fetch(API_BASE_URL+'/arcade/api/'+p,{method:'POST',headers:t?{Authorization:'Bearer '+t}:{},body:JSON.stringify(b)}).then(r=>r.json()).catch(()=>({error:'Cannot reach the server.'}))};
function card(c){if(c.error)return $('info').textContent=c.error;
$('card').replaceChildren(el('h2',c.name+'  Level '+c.level+' '+c.numeral),el('p',c.into+' of 200 XP to the next level. Next prestige at level '+c.need+'.'),el('p',c.games+' games, '+c.wins+' wins, '+c.winRate+'% win rate'+(c.favourite?', favourite: '+c.favourite:'')),el('h3','Badges'),...c.badges.map(b=>el('p',(b.got?'★ ':'☆ ')+b.name)));$('prestige').hidden=!c.canPrestige}
async function board(){const r=await api('top',{board:$('board').value});$('rows').replaceChildren(...(r.rows||[]).map(x=>el('li',x.name+' (Lv'+x.level+' '+x.numeral+'): '+x.value)))}
const FIELDS={off:'Games switched off (comma separated)',notice:'Maintenance message (blocks new rooms while set)',banned:'Banned usernames',blocked:'Blocked words in names',maxRooms:'Room limit',maxPlayers:'Players per room'};
function admin(d){if(d.error){$('save').hidden=true;return $('info').textContent=d.error}
$('form').replaceChildren(el('p','Game keys: '+d.modes.join(', ')),...Object.entries(FIELDS).flatMap(([k,t])=>{const i=el('input','');i.id='f_'+k;i.value=d.config[k];return[el('label',t),i]}));
$('rooms').replaceChildren(...d.rooms.map(r=>{const b=el('button','Close '+r.code+' ('+r.mode+', '+r.players+' players)');b.onclick=async()=>admin(await api('admin',{action:'close',room:r.code}));return b}));
let q=$('queue');if(!q){q=el('div','');q.id='queue';$('form').before(el('h2','Questions to review'),q)}
q.replaceChildren(...d.pending.flatMap((x,i)=>[el('p',x.cat+' by '+x.by+': '+x.q+' ['+x.options.join(' | ')+'] correct: '+x.options[x.answer]),...[['Approve',true],['Reject',false]].map(([t,ok])=>{const b=el('button',t);b.onclick=async()=>admin(await api('admin',{action:'review',i,ok}));return b})]));
$('log').replaceChildren(...d.log.map(l=>el('li',l.at.slice(0,16).replace('T',' ')+' '+l.who+': '+l.action)))}
const main=(p,body)=>fetch(API_BASE_URL+'/api/friends'+p,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+localStorage.mwd_token,'Content-Type':'application/json'},body:body&&JSON.stringify(body)}).then(r=>r.json());
async function friends(){if(!localStorage.mwd_token)return $('info').textContent='Sign in on a game page or the stock site first.';
const d=await main(''),h=await api('h2h'),i=await api('invites');
$('inv').replaceChildren(...(i.rows||[]).map(x=>{const a=el('a',x.from+' invited you to '+x.mode+'. Join room '+x.code);a.href='play.html?code='+x.code;return a}));
$('list').replaceChildren(...(d.incoming||[]).map(x=>{const b=el('button','Accept '+x.username);b.onclick=async()=>{await main('/requests/'+x.id+'/accept',{});friends()};return b}),...(d.friends||[]).map(x=>el('p',x.username)));
$('h2h').replaceChildren(...(h.rows||[]).map(v=>el('li',v.name+': '+v.title+'. Won '+v.w+', lost '+v.l+', drew '+v.d)))}
if(page==='friends'){friends();setInterval(friends,15000);$('addgo').onclick=async()=>{const r=await main('/request',{username:$('add').value});$('info').textContent=r.error||'Request sent.'};
$('send').onclick=async()=>{const r=await api('suggest',{q:$('sq').value,options:$('so').value.split(','),answer:$('sa').value,cat:$('sc').value});$('info').textContent=r.error||'Sent for review.'}}
else if(page==='admin'){$('save').onclick=async()=>{const b={action:'set'};for(const k in FIELDS)b[k]=$('f_'+k).value;admin(await api('admin',b));$('info').textContent='Saved.'};api('admin',{action:'get'}).then(admin)}
else{const names={all:'All time XP',solo:'Solo wins against bots',week:'This week XP',classic:'Classic quiz',gold:'Gold rush',survival:'Last one standing',caption:'Caption Clash',bluff:'Fake facts',impostor:'Impostor',rare:'Rare answers',herd:'Community says',closest:'Closest Wins',draw:'Draw and guess',phone:'Drawing telephone',dub:'Dub Off',snakes:'Snakes and ladders',life:'Life journey',mineopoly:'Mineopoly',reaction:'Reaction Royale'};
for(const k in names){const o=el('option',names[k]);o.value=k;$('board').append(o)}$('board').onchange=board;board();api('me').then(card);$('prestige').onclick=async()=>card(await api('prestige'))}
