// Zugzwang: pass the mine. Everyone answers the same prompt in turn, nobody may repeat an answer, and whoever holds the mine when it blows loses a life.
// One player's page (the host) runs the game and shares its state; the others send only their answers. If the host leaves, the next player's page takes over.
{
const{$,el,save,store,push,show,home,avatar,SFX,tone}=window.G;
const LIVES=2,MAXL=3,BONUS=600,MIN=8000,MAX=10,LAPS=3,rand=(a,b)=>a+Math.random()*(b-a),pickOf=a=>a[Math.floor(Math.random()*a.length)];
const DECK=PROMPTS.filter(p=>!p.ty&&!p.fen).map(parsePrompt).filter(p=>p.list.length>=35),PQ=Object.fromEntries(DECK.map(p=>[p.id,p]));
const BOTS=['Pawnbot','Knightbot','Bishopbot','Rookbot','Queenbot','Kingbot'];
const MINE=sprite(['.....##.....','.....##.....','..##.##.##..','..#oooooo#..','.#oo+ooooo#.','##o+ooooo-##','##oooooo--##','.#ooooo--o#.','..#oo---o#..','..##.##.##..','.....##.....','.....##.....'],{'#':'#1b0f1e',o:'#5d4a72','+':'#c9b6e6','-':'#40325a'});
let net=null,lobby=null,room=null,code='',st=null,H=null,loop=0,gone={},shown='',since=0,seenTurn=-1,ticked=0,pend=null,hunt=0,counted=false;
const clean=n=>String(n??'').replace(/[^\p{L}\p{N} ._'’-]/gu,'').trim().slice(0,14)||'Diver';
const nameNow=()=>clean($('#zname').value||save.name);
const seat=(id,n,h,b)=>({id,n:clean(n),h:HATS[h]?h:'none',l:LIVES,x:0,b:b?1:0});
const at=id=>st?.pl.find(p=>p.id==id),alive=()=>st.pl.filter(p=>p.l>0),hosting=()=>st&&room&&st.host==room.me();
const share=()=>{st.rev++;room.set({st:JSON.parse(JSON.stringify(st))})};
// Other pages' data is untrusted: only accept a state with the right shape
const okState=s=>s&&typeof s=='object'&&Number.isFinite(s.rev)&&typeof s.host=='string'&&['lobby','ready','play','boom','over'].includes(s.ph)&&Array.isArray(s.pl)&&s.pl.length<=MAX&&Array.isArray(s.used)&&(s.ph=='lobby'||PQ[s.q])&&s.pl.every(p=>p&&typeof p.id=='string'&&Number.isFinite(p.l)&&Number.isFinite(p.x));

// ---------- menu, hosting and joining
async function menu(){G.phase('party');Scene.mode='end';Scene.endless=false;Scene.to(90);show('zug');view('zmenu');$('#zerr').textContent='';$('#znet').textContent='Connecting…';
  if(!save.name){const u=await Net.within(Net.me(),5000);if(u?.name&&!$('#zname').value)$('#zname').value=clean(u.name.split(' ')[0])}else $('#zname').value=save.name;
  net=await Net.live();$('#znet').textContent=net.online?'Friends need this page open. Give them your code, or let them pick your game below.':'You’re not connected to other players here. You can play bots, or join from another tab of this browser. To play with friends, open Brillion on claude.ai while signed in.';
  if(!lobby){lobby=net.lobby()}clearInterval(loop);loop=setInterval(tick,200)}
const view=id=>['zmenu','zlobby','zgame'].forEach(v=>$('#'+v).hidden=v!=id);
const keepName=()=>{save.name=nameNow();store()};
const roomName=c=>'zug-'+c.toLowerCase();
async function enter(c){room=await net.join(roomName(c));code=c;gone={};shown='';seenTurn=-1;counted=false;for(let i=0;i<30&&!room.me();i++)await new Promise(r=>setTimeout(r,100));if(!room.me())throw Error('no peer');await room.set({name:nameNow(),hat:save.hat})}
const busy=on=>document.querySelectorAll('#zmenu button').forEach(b=>b.disabled=on);
async function host(pub,bots=0){keepName();busy(true);try{await enter(Array.from({length:4},()=>pickOf([...'BCDFGHJKLMNPQRSTVWXZ'])).join(''));
    st={rev:0,host:room.me(),ph:'lobby',pub:pub?1:0,pl:[seat(room.me(),nameNow(),save.hat)],q:null,used:[],tn:0,turn:null,last:null,hit:null,win:null};for(let i=0;i<bots;i++)addBot();H={};if(bots)start();else share();tick()}
  catch{$('#zerr').textContent='Couldn’t open a game. Try again.';room?.leave();room=st=null}busy(false)}
async function join(c){c=c.trim().toUpperCase();$('#zerr').textContent='';if(!/^[A-Z]{4}$/.test(c)){SFX.no();return $('#zerr').textContent='A code is four letters.'}
  keepName();busy(true);try{await enter(c);hunt=Date.now()+6000;$('#zerr').textContent='Looking for '+c+'…'}catch{$('#zerr').textContent='Couldn’t connect. Try again.';room?.leave();room=null}busy(false)}
function leave(){room?.leave();room=st=H=null;hunt=0;advert(null);pend=null}
let told='null';const advert=o=>{const k=JSON.stringify(o);if(k!=told){told=k;lobby?.set({open:o})}};
const addBot=()=>{if(st.pl.length>=MAX)return;const n=BOTS.find(b=>!st.pl.some(p=>p.n==b))||'Bot '+st.pl.length;st.pl.push(seat('b'+Math.random().toString(36).slice(2,9),n,pickOf(Object.keys(HATS)),1))};

// ---------- the host's side
function start(){Traffic.hit('zug');st.pl.forEach(p=>{p.l=LIVES;p.x=0});st.win=null;st.last=null;st.hit=null;st.turn=pickOf(st.pl).id;st.tn++;deal();ready(3200);share()}
const deal=()=>{const o=DECK.filter(p=>p.id!=st.q&&!(H.past||=[]).includes(p.id));st.q=pickOf(o.length?o:DECK).id;H.past=[...H.past,st.q].slice(-12);st.used=[];H.n=0};
const ready=ms=>{st.ph='ready';H.t=Date.now()+ms};
const nextOf=id=>{const i=st.pl.findIndex(p=>p.id==id);for(let k=1;k<=st.pl.length;k++){const p=st.pl[(i+k)%st.pl.length];if(p.l>0)return p.id}};
const bot=()=>{H.think=Date.now()+(Math.random()<.14?rand(9000,20000):rand(1400,5200))};
const light=()=>{st.ph='play';H.boom=Date.now()+rand(12000,27000);bot()};
function accept(i){const p=at(st.turn),a=PQ[st.q].list[i],v=TIERS[a.t].v;st.used.push(i);st.last={p:p.id,n:a.n,t:a.t};st.up=null;p.x+=v;if(p.x>=BONUS){p.x-=BONUS;if(p.l<MAXL){p.l++;st.up=p.id}}
  st.tn++;st.turn=nextOf(p.id);H.boom=Math.max(H.boom,Date.now()+MIN);bot();if(++H.n>=alive().length*LAPS||st.used.length>PQ[st.q].list.length*.6)deal();share()}
function finish(){st.ph='over';st.win=alive()[0]?.id||null;st.turn=null;share()}
function lose(id,boom){const p=at(id);p.l=boom?p.l-1:0;st.hit=boom?id:null;if(boom){st.ph='boom';H.t=Date.now()+2800;share()}else if(alive().length<2)finish();else{if(st.turn==id){st.turn=nextOf(id);st.tn++;H.boom=Math.max(H.boom||0,Date.now()+MIN);bot()}share()}}
function run(peers){const now=Date.now(),here=new Map(peers.map(p=>[p.peer,p]));
  for(const p of st.pl)if(!p.b&&!here.has(p.id))gone[p.id]??=now;else delete gone[p.id];
  const left=st.pl.filter(p=>gone[p.id]&&now-gone[p.id]>5000);
  if(st.ph=='lobby'||st.ph=='over'){let ch=false;if(left.length){st.pl=st.pl.filter(p=>!left.includes(p));ch=true}
    if(st.ph=='lobby')for(const p of peers)if(p.presence.name&&!at(p.peer)&&st.pl.length<MAX){st.pl.push(seat(p.peer,p.presence.name,p.presence.hat));ch=true}if(ch)share();return}
  for(const p of left)if(p.l>0)return lose(p.id,false);
  if(st.ph=='ready'){if(now>=H.t){light();share()}return}
  if(st.ph=='boom'){if(now<H.t)return;if(alive().length<2)return finish();const n=nextOf(st.turn);st.turn=n;st.tn++;st.hit=null;st.last=null;deal();ready(2600);return share()}
  const t=at(st.turn),L=PQ[st.q].list;
  if(t.b){if(now>=H.think){const f=L.map((a,i)=>i).filter(i=>!st.used.includes(i)),easy=f.filter(i=>'psr'.includes(L[i].t));return accept(pickOf(easy.length&&Math.random()<.85?easy:f))}}
  else{const a=here.get(t.id)?.presence.act;if(a&&a.tn===st.tn&&Number.isInteger(a.i)&&L[a.i]&&!st.used.includes(a.i))return accept(a.i)}
  if(now>=H.boom)lose(st.turn,true)}

// ---------- everyone's side
function tick(){if(!room){if(!$('#zug').hidden&&!$('#zmenu').hidden)listOpen();return}
  const me=room.me(),peers=room.all().map(p=>({...p,presence:p.presence||{}})),best=peers.filter(p=>p.peer!=me).map(p=>p.presence.st).filter(okState).sort((a,b)=>b.rev-a.rev)[0];
  if(best&&(!st||best.rev>st.rev)){if(hosting()){room.set({st:null});H=null}st=JSON.parse(JSON.stringify(best));hunt=0}
  if(!st){if(hunt&&Date.now()>hunt){const c=code;leave();$('#zerr').textContent=`No game found with the code ${c}.`}return}
  if(hosting())run(peers);else if(!peers.some(p=>p.peer==st.host)){gone.host??=Date.now();const heir=st.pl.find(p=>!p.b&&p.id!=st.host&&peers.some(q=>q.peer==p.id));if(Date.now()-gone.host>3500&&heir?.id==me){delete gone.host;st.host=me;st.rev+=10;H={boom:Date.now()+15000,t:Date.now()+2500,n:0};bot();share()}}else delete gone.host;
  if(!st)return;advert(hosting()&&st.ph=='lobby'&&st.pub?{c:code,n:st.pl[0].n,k:st.pl.length}:null);
  draw(peers);beat()}
let openKey='';function listOpen(){const o=(lobby?.all()||[]).map(p=>p.presence?.open).filter(o=>o&&/^[A-Z]{4}$/.test(o.c)&&o.k<MAX).slice(0,30),k=JSON.stringify(o);if(k==openKey)return;openKey=k;const w=$('#zopen');w.replaceChildren();
  if(!o.length)w.append(el('p','small','No open games right now.'));o.forEach(g=>{const b=el('button','',`${clean(g.n)}’s game, ${+g.k||1} in`);b.onclick=()=>join(g.c);w.append(b)})}
// the mine ticks faster the longer you hold it, but never says when it will blow
function beat(){if(st.ph!='play')return;const el=Date.now()-since,gap=Math.max(170,900-el*.05);if(Date.now()-ticked>gap){ticked=Date.now();tone(st.turn==room.me()?740:420,0,.04,'square',st.turn==room.me()?.035:.015)}
  $('#zmine').style.animationDuration=Math.max(.18,.9-el/16000)+'s'}
const hearts=n=>'♥'.repeat(Math.max(0,Math.min(MAXL,n)));
function draw(peers){const me=room.me(),typ=st.turn&&peers.find(p=>p.peer==st.turn)?.presence.typ;const tl=$('#ztyping');
  const ty=st.ph=='play'&&typeof typ=='string'&&st.turn!=me?typ.slice(0,40):'';if(tl.textContent!=ty)tl.textContent=ty;
  const key=st.rev+st.host+me;if(key==shown)return;shown=key;const mine=at(me);
  if(st.ph=='lobby'){view('zlobby');seenTurn=-1;$('#zcode').textContent=code;$('#zpub').textContent=st.pub?'Anyone on this page can join from the list, or with the code.':'Only people with the code can join.';
    $('#zseats').replaceChildren(...st.pl.map(p=>card(p,me)));const h=hosting();$('#zstart').hidden=$('#zbot').hidden=!h;$('#zstart').disabled=st.pl.length<2;$('#zbot').disabled=st.pl.length>=MAX;$('#zwait').textContent=h?(st.pl.length<2?'You need at least one more player or a bot.':''):mine?'Waiting for the host to start.':'This game is full.';counted=false;return}
  view('zgame');const L=PQ[st.q],T=at(st.turn),you=st.ph=='play'&&st.turn==me;
  if(seenTurn<0&&!hosting()&&mine)Traffic.hit('zug');if(seenTurn!=st.tn){seenTurn=st.tn;since=Date.now();if(st.last)SFX.tier(TIERS[st.last.t]?st.last.t:'p');$('#zmsg').textContent='';unask();if(st.turn==me)$('#zin').value='';room.set({typ:null})}
  $('#zq').textContent=st.ph=='over'?(st.win==me?'You win!':at(st.win)?at(st.win).n+' wins!':'Nobody is left afloat'):L.q;
  $('#zplayers').replaceChildren(...st.pl.map(p=>card(p,me,true)));
  const l=$('#zlast');l.replaceChildren();if(st.last&&st.ph!='over'){const b=el('b','',String(st.last.n).slice(0,60)),k=TIERS[st.last.t]||TIERS.p;b.style.color=k.c;l.append((at(st.last.p)?.n||'Someone')+': ',b,` (${k.n})`);if(st.up)l.append(', and an extra life')}
  $('#zstate').textContent=st.ph=='ready'?(st.turn==me?'You start. Get ready…':`${T?.n} starts. Get ready…`):st.ph=='boom'?`Boom! ${at(st.hit)?.id==me?'You lose':at(st.hit)?.n+' loses'} a life`:st.ph=='over'?'':you?'It’s your move!':`${T?.n} is holding the mine`;
  $('#zstate').classList.toggle('hot',you||st.ph=='boom');$('#zmine').hidden=st.ph=='over';$('#zmine').className=st.ph=='boom'?'boom':st.ph=='play'?'on':'';
  if(st.ph=='boom'){tone(90,0,.5,'sawtooth',.12);tone(60,.05,.7,'square',.1)}
  const was=$('#zform').hidden;$('#zform').hidden=!you;if(!you){unask();$('#zmsg').textContent=''}if(you&&was){SFX.go();$('#zin').focus({preventScroll:true})}
  $('#zend').hidden=st.ph!='over';$('#zagain').hidden=!hosting();$('#zwait2').textContent=st.ph=='over'&&!hosting()?'Waiting for the host to play again.':!mine&&st.ph!='over'?'You’re watching. You’ll join when the next game starts.':'';
  if(st.ph=='over'&&!counted){counted=true;if(st.win==me){SFX.tier('g');if(st.pl.some(p=>!p.b&&p.id!=me)){save.wins++;store();push()}}}}
function card(p,me,game){const c=el('div','zp'+(p.id==me?' me':'')+(game&&p.id==st.turn&&st.ph!='over'?' turn':'')+(game&&p.l<1?' out':'')+(st.hit==p.id?' hit':''));c.append(avatar(p.h),el('b','',p.id==me?p.n+' (you)':p.n));
  if(game){const h=el('span','lives',p.l>0?hearts(p.l):'Sunk');h.ariaLabel=p.l>0?p.l+' lives':'out';const b=el('span','xp'),i=el('i');i.style.width=Math.max(0,Math.min(100,p.x/BONUS*100))+'%';b.append(i);c.append(h,b)}else if(p.b){const x=el('button','small','Remove');x.hidden=!hosting();x.onclick=()=>{st.pl=st.pl.filter(q=>q!=p&&q.id!=p.id);share();tick()};c.append(x)}
  else c.append(el('span','',p.id==st.host?'Host':'Ready'));return c}

// ---------- answering
const unask=()=>{pend=null;$('#zsug').hidden=true},note=(t)=>{const e=$('#zmsg');e.textContent=t;e.className='';void e.offsetWidth;e.className='bad';SFX.no();$('#zin').select()};
function send(a){const i=PQ[st.q].list.indexOf(a);unask();if(st.used.includes(i))return note(`“${a.n}” has been used. Try another`);room.set({act:{tn:st.tn,i},typ:null});$('#zin').value='';tick()}
function answer(){const v=$('#zin').value.trim();if(!v||st?.ph!='play'||st.turn!=room.me())return;if(pend?.v==v)return send(pend.a);const g=match(PQ[st.q],v);if(!g){unask();return note(`“${v}” isn’t on the list. Try another`)}if(g.exact)return send(g.a);pend={a:g.a,v};$('#zmsg').textContent='';$('#zsugname').textContent=g.a.n;$('#zsug').hidden=false}
$('#zform').onsubmit=e=>{e.preventDefault();answer()};$('#zin').addEventListener('input',()=>{unask();room?.set({typ:$('#zin').value.slice(0,40)||null})});
$('#zyes').onclick=()=>{if(pend)send(pend.a)};$('#zno').onclick=()=>{unask();$('#zin').focus();$('#zin').select()};
$('#zbtn').onclick=menu;$('#zhost').onclick=()=>host(true);$('#zpriv').onclick=()=>host(false);$('#zbots').onclick=()=>host(false,3);$('#zjoin').onsubmit=e=>{e.preventDefault();join($('#zjcode').value)};
$('#zstart').onclick=()=>{if(hosting()&&st.pl.length>1){start();tick()}};$('#zbot').onclick=()=>{addBot();share();tick()};
$('#zagain').onclick=()=>{if(!hosting())return;st.ph='lobby';st.last=st.hit=st.win=st.turn=null;st.used=[];share();tick()};
document.querySelectorAll('.zleave').forEach(b=>b.onclick=()=>{leave();openKey='';menu()});$('#zback').onclick=()=>{leave();clearInterval(loop);home()};
{const c=$('#zmine');c.width=c.height=48;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(MINE,0,0,48,48)}
window.__z={get st(){return st},get H(){return H},get room(){return room},menu,host,join,leave,PQ,okState};
}
