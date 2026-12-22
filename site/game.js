{
const $=s=>document.querySelector(s),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const SECS=25,KEY='brillion-v1',PR=Object.fromEntries(PROMPTS.map(p=>[p.id,p]));
// Every format: how it is answered (ui), its label, and what the free-dive button says
const FORMATS={best:{ui:'move',cat:'Best move'},worst:{ui:'move',cat:'Worst move'},mates:{ui:'move',cat:'Unusual checkmate'},odd:{ui:'move',cat:'Offbeat but good'},drop:{ui:'sq',cat:'Drop a piece'},far:{ui:'sq',cat:'Long way round'},mem:{ui:'sq',cat:'Flash memory'},eval:{ui:'eval',cat:'Eval bar'},count:{ui:'num',cat:'Count the moves'},year:{ui:'num',cat:'What year'},open:{ui:'text',cat:'Name that opening'},game:{ui:'text',cat:'Famous game'},name:{ui:'text',cat:'Name something'}};
const ZZ={};[...PUZZLES,...PROMPTS.filter(p=>p.ty)].forEach(z=>ZZ[z.id]=z);
const byType={};for(const id in ZZ)(byType[ZZ[id].ty]??=[]).push(id);
const side=p=>p.fen.split(' ')[1]=='w'?'White':'Black';
// One shape for every round, whatever its format
function P(r){if(r.k=='b'){const b=BOARDS[r.id];b.ty='best';b.ui='move';b.cat='Best move';b.q=`${side(b)} to move. What’s the best move?`;return b}
  if(r.k=='n'){const p=PR[r.id];p.ui='text';return p}
  const z=ZZ[r.id],f=FORMATS[z.ty];z.ui=f.ui;z.cat=f.cat;
  if(z.ty=='worst')z.q=`${side(z)} to move. What’s the worst move on the board?`;
  if(z.ty=='odd')z.q=`${side(z)} to move. Play a good move that hardly anyone plays here`;return z}
let save={days:{},inf:{p:0,n:0},wins:0,hat:'none',mute:false,metres:0,streak:0,lastDay:0,best:0};try{Object.assign(save,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch{}};
const sum=res=>res.reduce((a,x)=>a+TIERS[x.t].v,0),done=d=>save.days[d]?.res?.length>=7;
// Best, streak and total depth all follow from the saved days, so two devices can be merged. A day finished late (from the archive) doesn't feed the streak.
// Only daily dives count towards total depth and hats; infinite and free dives don't.
delete save.free;
function recount(){const ds=Object.keys(save.days).map(Number).filter(done).sort((a,b)=>a-b),on=ds.filter(d=>!save.days[d].late);let k=on.length-1,n=on.length?1:0;while(k>0&&on[k-1]==on[k]-1){n++;k--}
  save.streak=n;save.lastDay=on.at(-1)||0;save.best=Math.max(0,...ds.map(d=>sum(save.days[d].res)));save.metres=10*ds.reduce((a,d)=>a+sum(save.days[d].res),0);if(save.metres<(HATS[save.hat]?.at||0))save.hat=Scene.hat='none'}
// ---------- today's dive
const now=new Date(),dayNo=Math.max(1,Math.round((new Date(now.getFullYear(),now.getMonth(),now.getDate())-new Date(2026,11,22))/864e5)+1);
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuf=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// Walk an endless run of shuffled decks, so nothing repeats until the deck is used up.
function deal(ids,per,day,seed){let deck=[],n=0;for(let d=1;;d++){const hand=[];while(hand.length<per){if(!deck.length)deck=shuf(ids,rng(seed+n++));const i=deck.findIndex(x=>!hand.includes(x));if(i<0){deck=[];continue}hand.push(deck.splice(i,1)[0])}if(d>=day)return hand}}
const PLAN='nzbznzz';
const lay=(n,b,z)=>[...PLAN].map(k=>({k,id:(k=='n'?n:k=='b'?b:z).shift()}));
const NID=PROMPTS.filter(p=>!p.ty).map(p=>p.id),BID=BOARDS.map((_,i)=>i).filter(i=>!BOARDS[i].off),TYPES=Object.keys(byType).sort();
const dailyRounds=d=>{const old=save.days[d];if(old?.rounds)return old.rounds;
  const z=deal(TYPES,4,d,6100).map(t=>deal(byType[t],1,d,7000+97*TYPES.indexOf(t))[0]);
  return lay(d==1?['gambit','mate']:deal(NID,2,d,4100),d==1?[0]:deal(BID,1,d,9200),z)};
const freeRounds=f=>{const R=Math.random,some=(a,n)=>shuf(a,R).slice(0,n),z=t=>({k:'z',id:some(byType[t],1)[0]}),n=()=>some(NID,7).map(id=>({k:'n',id})),b=()=>some(BID,7).map(id=>({k:'b',id}));
  if(f=='name')return n();if(f=='best')return b();if(byType[f])return some(byType[f],7).map(id=>({k:'z',id}));
  if(f=='boards')return shuf([...b().slice(0,1),...some(TYPES.filter(t=>FORMATS[t].ui!='text'&&t!='year'),6).map(z)],R);
  if(f=='words')return shuf([...n().slice(0,4),z('open'),z('game'),z('year')],R);
  return lay(some(NID,2),some(BID,1),some(TYPES,4).map(t=>z(t).id))};
// Infinite: a random format each time, never the same twice running, and no repeats until a format's deck runs out
function endless(){const decks={},pool=[...Object.keys(FORMATS),'name','name','best'];let last='';return()=>{let t;do t=pool[Math.floor(Math.random()*pool.length)];while(t==last);last=t;
  const ids=t=='name'?NID:t=='best'?BID:byType[t];if(!decks[t]?.length)decks[t]=shuf(ids,Math.random);return{k:t=='name'?'n':t=='best'?'b':'z',id:decks[t].pop()}}}
const dateOf=d=>new Date(2026,11,21+d).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
// ---------- sound
let ac;const tone=(f,t=0,d=.12,type='square',v=.05)=>{if(save.mute||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,s);g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.0001,s+d);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+d)};
addEventListener('pointerdown',()=>{try{ac??=new AudioContext();ac.resume()}catch{}},true);addEventListener('keydown',()=>{try{ac??=new AudioContext()}catch{}},true);
const SFX={no(){tone(150,0,.12);tone(110,.08,.16)},tick(){tone(880,0,.04,'square',.025)},go(){[262,330,392].forEach((f,i)=>tone(f,i*.07,.1))},
  move(){tone(190,0,.05,'triangle',.18);tone(95,.01,.07,'square',.05)},
  charge(t){const hot=t=='g'||t=='c',b=hot?262:196;for(let i=0;i<8;i++)tone(b*2**(i*(hot?2:1)/12),i*.1,.12,'square',.02+i*.004)},
  drop(){tone(520,0,.09);tone(390,.07,.12)},
  tier(t){({x:[220,175,131],p:[262,247],c:[294,277,262],s:[330,392],r:[392,494,587],d:[392,494,587,784],g:[523,659,784,1047,1319,1568]})[t].forEach((f,i)=>tone(f,i*.09,.2))}};
// ---------- state
recount();
let run=null,timer=0,ends=0,lastTick=0,phase='home',lockT=0;
const total=()=>sum(run.res),m=p=>(p*10).toLocaleString('en-US')+' m';
const show=id=>{document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!=id);$('#hud').hidden=id!='ask'&&id!='tell'&&id!='fall';scrollTo(0,0)};
const board=new Board($('#board')),tboard=new Board($('#tboard'));
function home(){clearInterval(timer);phase='home';run=null;Scene.endless=false;Scene.mode='home';Scene.to(0);show('home');
  const d=save.days[dayNo],n=d?.res?.length||0;$('#daynum').textContent='Dive #'+dayNo;
  $('#start').textContent=n>=7?'See today’s dive':n?'Resume dive ('+n+'/7)':'Begin descent';
  $('#stats').textContent=save.metres?`Best ${m(save.best)}, ${save.streak} day streak`:'New dive every midnight'}
function begin(mode,filter,day=dayNo){const old=mode=='daily'&&save.days[day];
  run={mode,filter,day,rounds:mode=='daily'?dailyRounds(day):mode=='inf'?[]:freeRounds(filter),draw:mode=='inf'?endless():null,res:old?[...old.res]:[]};
  if(mode=='daily'&&!old){save.days[day]={rounds:run.rounds,res:[]};store()}if(mode=='daily'&&day<dayNo&&run.res.length<7){save.days[day].late=1;store()}
  Scene.endless=mode=='inf';if(run.res.length>=7)return end();if(!run.res.length)Traffic.hit(mode=='daily'?day<dayNo?'late':'daily':mode);SFX.go();Scene.to(total());ask()}
const nums=s=>{$('#score').textContent=Math.round(s);$('#depth').textContent=m(Math.round(s))};
function hud(s=total()){nums(s);const p=$('#pips');p.replaceChildren();if(run.draw){p.append(el('span','',`Infinite, ${run.res.length} answered`));return}for(let i=0;i<7;i++){const e=el('i',i==run.res.length&&phase=='ask'?'on':'');if(run.res[i])e.style.background=TIERS[run.res[i].t].c;p.append(e)}}
const cur=()=>run.draw?run.rounds[run.res.length]??=run.draw():run.rounds[run.res.length];
let memo=false;
function ask(){phase='ask';Scene.mode='play';show('ask');hud();const p=P(cur()),ui=p.ui;
  $('#cat').textContent=p.cat;$('#round').textContent='Prompt '+(run.res.length+1)+(run.draw?'':' of 7');$('#q').textContent=p.q;
  $('#ask').classList.toggle('withboard',!!p.fen);$('#ask').classList.toggle('tall',ui=='eval');$('#bwrap').hidden=!p.fen;$('#promo').hidden=true;$('#form').hidden=ui=='sq'||ui=='eval';$('#evalbox').hidden=ui!='eval';
  memo=p.ty=='mem';if(p.fen){board.set(p.fen,p.last);if(ui=='text'||ui=='sq'||ui=='eval'){board.flip=false;board.draw()}coords($('#bwrap'),board.flip)}
  $('#board').classList.toggle('live',ui=='move'||ui=='sq');if(ui=='eval'){$('#eslide').value=0;slide()}
  const a=$('#answer');a.value='';a.inputMode=ui=='num'?'numeric':'text';a.placeholder=ui=='move'?'or type it, like Nf3':ui=='num'?'type a number':'type an answer';$('#msg').textContent='';$('#msg').className='';unask();
  if(ui=='text'||ui=='num'||ui=='move'&&matchMedia('(pointer:fine)').matches)a.focus({preventScroll:true});else a.blur();
  ends=performance.now()+SECS*1000;lastTick=99;clearInterval(timer);timer=setInterval(tick,100);tick()}
const fmt=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1);
const slide=()=>{const v=+$('#eslide').value;$('#enum').textContent=fmt(v);$('#ewhite').style.width=50+v/8*50+'%';$('#eside').textContent=v>0?'White is better':v<0?'Black is better':'Equal'};
$('#eslide').oninput=slide;$('#elock').onclick=()=>{const p=run&&P(cur()||{k:"n",id:"gambit"});if(phase=='ask'&&p.ui=='eval'){const v=+$('#eslide').value;settle({t:near(p,v),n:fmt(v)})}};
const near=(p,v)=>{const d=Math.abs(v-p.n);return d==0?'g':v===p.trap?'c':d<=p.tol[0]?'d':d<=p.tol[1]?'r':d<=p.tol[2]?'s':'p'};
const six=s=>s.charCodeAt(0)-97+(s[1]-1)*8;
function tap(p,s){if(memo)return;const t=p.sq[six(s)];if(t=='-'){SFX.no();return say('That square is taken',true)}
  clearInterval(timer);board.busy=1;SFX.move();mark(board,p,s);board.draw();setTimeout(()=>{board.busy=0;settle({t,n:s,sq:s})},380)}
function mark(B,p,s){if(p.ty=='drop')B.sq[s]=p.pc;if(p.ty=='far'){for(const k in B.sq)if(B.sq[k]=='N')delete B.sq[k];B.sq[s]='N'}B.last=[s]}
// Flash memory splits its time: LOOK seconds to memorise, then a fresh bar for the answer
const LOOK=5;
function tick(){const l=(ends-performance.now())/1000,p=P(cur()),mem=p.ty=='mem';
  if(memo&&l<=SECS-LOOK){memo=false;lastTick=99;board.sq={};board.draw();$('#q').textContent=p.q2;SFX.drop()}
  const left=memo?l-(SECS-LOOK):l,of=memo?LOOK:mem?SECS-LOOK:SECS,s=Math.max(0,Math.ceil(left));
  $('#bar i').style.width=Math.max(0,left/of*100)+'%';$('#time').textContent=memo?s+' s to memorise':s;$('#bar').classList.toggle('look',memo);$('#bar').classList.toggle('low',!memo&&left<6);
  if(s!=lastTick){lastTick=s;if(s<=(memo?3:5)&&s>0)SFX.tick()}
  if(l<=0&&!board.busy)settle({t:'x',n:''})}
const say=(t,bad)=>{const e=$('#msg');e.textContent=t;e.className='';void e.offsetWidth;e.className=bad?'bad':''};
function submit(){if(phase!='ask')return;const r=cur(),a=$('#answer'),v=a.value.trim();if(!v)return;
  const p=P(r);if(p.ui=='num'){const n=/^\d{1,4}$/.test(v)?+v:NaN;if(isNaN(n)||p.ty=='year'&&n<1000){SFX.no();say(p.ty=='year'?'Type a year, like 1999':'Type a number',true);a.select();return}return settle({t:near(p,n),n:v})}
  if(p.ui=='move'){const mv=moves(p),c=s=>s.replace(/[+#x=\s!?.]/g,'').replace(/0/g,'O'),k=c(v);
    let h=mv.filter(x=>c(x.san)==k||x.u==k.toLowerCase());if(!h.length)h=mv.filter(x=>c(x.san).toLowerCase()==k.toLowerCase());
    if(h.length==1)return play(h[0]);SFX.no();say(h.length?'Which piece? Add the square it starts from':'Not a legal move here',true);a.select();return}
  if(pend&&pend.v==v)return settle({t:pend.a.t,n:pend.a.n});
  const g=match(p,v);if(!g){unask();SFX.no();say(`“${v}” isn’t on the list. Try another`,true);a.select();return}
  if(g.exact)return settle({t:g.a.t,n:g.a.n});
  pend={a:g.a,v};$('#msg').textContent='';$('#sugname').textContent=g.a.n;$('#sug').hidden=false}
let pend=null;const unask=()=>{pend=null;$('#sug').hidden=true};
$('#answer').addEventListener('input',unask);$('#sugyes').onclick=()=>{if(pend&&phase=='ask')settle({t:pend.a.t,n:pend.a.n})};$('#sugno').onclick=()=>{unask();$('#answer').focus();$('#answer').select()};
const moves=b=>b.moves??=b.mv.split(';').map(s=>{const[u,san,g]=s.split(' ');return{u,san,t:g[0],cp:+g.slice(1)}});
function play(mv){if(board.busy)return;if(mv.t=='n'){SFX.no();board.sel=null;board.dots=[];board.draw();$('#promo').hidden=true;$('#answer').value='';return say(mv.san+' isn’t checkmate. Try another',true)}board.sel=null;board.dots=[];$('#promo').hidden=true;clearInterval(timer);SFX.move();board.anim(mv.u,()=>setTimeout(()=>settle({t:mv.t,n:mv.san,u:mv.u,cp:mv.cp}),260))}
function pick(s){if(phase!='ask'||board.busy||!s)return;const p=P(cur());if(p.ui=='sq')return tap(p,s);if(p.ui!='move')return;const mv=moves(p);
  if(board.sel){const h=mv.filter(x=>x.u.startsWith(board.sel+s));if(h.length==1)return play(h[0]);
    if(h.length){const w=$('#promo');w.replaceChildren();h.forEach(x=>{const b=el('button');const c=PIECE[board.turn=='w'?x.u[4].toUpperCase():x.u[4]];const i=document.createElement('canvas');i.width=i.height=32;i.getContext('2d').drawImage(c,0,0);b.append(i);b.ariaLabel='Promote to '+{q:'queen',r:'rook',b:'bishop',n:'knight'}[x.u[4]];b.onclick=()=>play(x);w.append(b)});w.hidden=false;return}}
  const from=mv.filter(x=>x.u.startsWith(s));board.sel=from.length&&board.sel!=s?s:null;board.dots=board.sel?[...new Set(from.map(x=>x.u.slice(2,4)))]:[];$('#promo').hidden=true;board.draw()}
const at=e=>{const r=$('#board').getBoundingClientRect();return board.at((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)};
let down=null;$('#board').addEventListener('pointerdown',e=>{e.preventDefault();down=at(e);if(board.sel!=down||!down)pick(down);else down=null;try{e.target.setPointerCapture(e.pointerId)}catch{}});
$('#board').addEventListener('pointerup',e=>{const s=at(e);if(down&&s&&s!=down&&board.sel==down)pick(s);down=null});
function coords(w,f){const a='abcdefgh'.split(''),n='87654321'.split('');if(f){a.reverse();n.reverse()}w.querySelector('.files').replaceChildren(...a.map(c=>el('span','',c)));w.querySelector('.ranks').replaceChildren(...n.map(c=>el('span','',c)))}
const ev=(c,t)=>{const v=t=='b'?-c:c;return Math.abs(c)>9000?(c>0?'':'-')+'mate in '+Math.max(1,10000-Math.abs(c)):(v>0?'+':v<0?'−':'')+Math.abs(v/100).toFixed(1)};
const bestOf=b=>moves(b).find(x=>x.u==b.line[0].split(' ')[0]);
function lineText(b){const n=b.fen.split(' ')[1]=='b';return b.line.map((s,i)=>{const w=(i%2==0)!=n,k=Math.floor((i+(n?1:0))/2)+1;return(w?k+'. ':i==0?k+'... ':'')+s.split(' ')[1]}).join(' ')}
function boardNote(b,res){const t=b.fen.split(' ')[1],best=bestOf(b),same=res.u==best.u,f=document.createDocumentFragment();
  const p=el('p');p.append(res.u?(same?'That’s the best move':`You: ${res.n} (${ev(res.cp,t)}). Best: `):'Best: ');if(!same)p.append(el('b','',best.san));p.append(` (${ev(best.cp,t)}).`);f.append(p);
  const l=el('p','line',lineText(b));f.append(l);const w=el('p','from');if(b.title){w.append(el('b','',b.title+'. '),b.note)}else w.textContent='From a real online rapid game.';f.append(w);return f}
function settle(res){if(phase!='ask')return;clearInterval(timer);const r=cur(),from=total(),T=TIERS[res.t];run.res.push(res);
  if(run.mode=='daily'){save.days[run.day].res=run.res;if(run.res.length==7)finish();push(run.day)}else if(run.draw&&total()>save.inf.p)save.inf={p:total(),n:run.res.length}
  store();document.activeElement?.blur?.();unask();
  if(!T.v){Scene.mode='reveal';Scene.to(from);return tell(r,res)}
  // the dive: colour first, name of the tier only when it stops
  phase='fall';lockT=performance.now()+450;show('fall');hud(from);Scene.mode='reveal';const c=$('#count');c.style.color=T.c;c.textContent='';SFX.charge(res.t);let off=false,hit=0;
  Scene.sink(from,from+T.v,T.c,()=>{if(phase=='fall')tell(r,res)},(p,go)=>{if(go){if(!off){off=true;SFX.drop()}while(hit<6&&p-from>=TIERS['pcsrdg'[hit]].v){hit++;if(p-from<T.v)SFX.tick()}nums(p);c.textContent='+'+m(Math.round(p-from))}})}
const skip=()=>{if(phase=='fall'&&performance.now()>lockT)Scene.skip()};
addEventListener('pointerdown',skip);addEventListener('keydown',e=>{if(!e.repeat&&(e.key=='Enter'||e.key==' '))skip()});
// What we can say about your own answer without giving a better one away
function fact(p,res){if(!res.n)return'';if(p.ty=='drop'){const n=p.cnt[six(res.sq)];return`Attacks ${n} piece${n==1?'':'s'}`}if(p.ty=='far')return`${p.cnt[six(res.sq)]} moves away`;
  if(p.ty=='odd')return pct(p,res.u)+(res.t=='g'?'. Sound, and the least played':res.t=='c'?', but it isn’t sound':'');
  if(p.ty=='worst'&&res.t=='g')return'It’s the only move that allows mate in one';if(p.ty=='mates')return res.t=='g'?'The oddest mate on the board':'Checkmate';
  if(res.t=='g'&&p.ty=='count')return'Exactly right';if(res.t=='g'&&p.ty=='year')return'That’s the year';if(res.t=='g'&&p.ty=='eval')return'Exactly where Stockfish puts it';return''}
const pct=(p,u)=>{p.pm??=Object.fromEntries(p.pc.split(' ').map(x=>x.split(':')));const c=+(p.pm[u]||0),q=c/p.n*100;return`Played in ${c?q<1?'under 1':Math.round(q):0}% of ${p.n.toLocaleString('en-US')} games`};
function tell(r,res){const T=TIERS[res.t],p=P(r);phase='tell';lockT=performance.now()+450;SFX.tier(res.t);show('tell');hud();
  const tn=$('#tier');tn.textContent=res.t=='x'?'Time’s up':T.n+(res.t=='g'?'!!':'');tn.style.color=T.c;$('#gain').textContent=T.v?`+${T.v} points, ${m(T.v)} deeper`:'You stay where you are';
  $('#given').textContent=res.n||'No answer';const box=$('#why');box.replaceChildren();const isB=p.ui=='move'||p.ui=='sq'&&p.ty!='mem',found=p.ty=='best'&&res.t=='g';$('#twrap').hidden=!isB;$('#tell').classList.toggle('withboard',isB);$('#replay').hidden=!found;
  if(isB){tboard.set(p.fen,p.last);if(p.ui=='sq')tboard.flip=false;if(res.u)tboard.push(res.u);if(res.sq)mark(tboard,p,res.sq);tboard.draw();coords($('#twrap'),tboard.flip)}
  if(found){box.append(boardNote(p,res));$('#replay').onclick=()=>watch(p)}else{const f=fact(p,res);if(f)box.append(el('p','',f))}
  $('#stop').hidden=run.mode=='daily'||!run.draw&&run.res.length>=7;$('#next').textContent=run.draw||run.res.length<7?'Next prompt':'See results';
  if(!Scene.still)Scene.burst(res.t=='g'?90:res.t=='d'?40:res.t=='x'?0:14,[T.c,'#ffffff',res.t=='g'?'#ffd257':T.c]);$('#flash').className=res.t=='g'?'go':'';
  setTimeout(()=>{if(phase=='tell')$('#next').focus({preventScroll:true})},460)}
let wt=0;function watch(b){clearTimeout(wt);tboard.set(b.fen,b.last);let i=0;const id=run?.res.length,go=()=>{if(phase!='tell'||run.res.length!=id||i>=b.line.length)return;SFX.move();tboard.anim(b.line[i++].split(' ')[0],()=>wt=setTimeout(go,650))};wt=setTimeout(go,250)}
function finish(){recount();if(run.day==dayNo)Traffic.hit('done');if(!save.days[run.day].late)post(run.day,total()).catch(()=>{})}
function next(){if(phase!='tell'||performance.now()<lockT)return;clearTimeout(wt);$('#flash').className='';run.draw||run.res.length<7?ask():end()}
function end(){phase='end';Scene.mode='end';const s=total();Scene.to(s);show('end');$('#etitle').textContent=run.mode=='daily'?`Dive #${run.day}, ${dateOf(run.day)}`:run.draw?'Infinite':'Free dive';$('#etotal').textContent=m(s);
  $('#ezone').textContent=run.draw?`${run.res.length} prompt${run.res.length==1?'':'s'}, ${Math.round(s/run.res.length)} points each on average. Your deepest is ${m(save.inf.p)}.`:s>=650?'You touched the bottom board.':s>=520?'Down where the light stops.':s>=380?'Deep among the sunken pieces.':s>=220?'Past the reef and sinking.':'Still close to the ship.';
  crowd(run.day,s);const ul=$('#rounds');ul.replaceChildren();run.rounds.slice(0,run.res.length).forEach((r,i)=>{const res=run.res[i],T=TIERS[res.t],d=el('details'),sm=el('summary'),q=el('span','rq',r.k=='b'?(BOARDS[r.id].title||'Best move'):P(r).q2||P(r).q),a=el('span','ra',res.n||'No answer'),v=el('span','rv',T.n+' '+T.v);v.style.color=T.c;sm.append(q,a,v);d.append(sm);const body=el('div','sheet');d.append(body);d.ontoggle=()=>{if(d.open&&!body.childNodes.length)sheet(body,r,res)};ul.append(d)});const all=$('#openall'),lab=()=>all.textContent=[...ul.children].every(d=>d.open)?'Hide all answers':'Show all answers';lab();all.onclick=()=>{const on=![...ul.children].every(d=>d.open);[...ul.children].forEach(d=>d.open=on);lab()};
  $('#again').textContent='Free dive';$('#copied').textContent='';$('#copy').onclick=async()=>{const t=`Brillion ${run.mode=='daily'?'#'+run.day:run.draw?'infinite':'free dive'}\n${m(s)} (${run.draw?run.res.length+' prompts':s+'/'+run.res.length*100})\n${run.res.map(r=>TIERS[r.t].e).join('')}`;try{await navigator.clipboard.writeText(t);$('#copied').textContent='Copied'}catch{$('#copied').textContent=t}}}
// ---------- everyone's scores today. One document per person: {d1:score, d2:score, ...}
const posts={},cloud=Net.cloud;
const post=(day,s)=>posts[day]??=(async()=>{const v=await Net.server();if(v){if(!v.user()){delete posts[day];return false}await v.call('score',{day,s});return true}const c=await cloud();if(!c?.id)return false;const ref=c.db.doc('scores/'+c.id),k='d'+day;let was=await ref.get();
  if(was.metadata.fromCache){await new Promise(r=>setTimeout(r,1500));was=await ref.get();if(was.metadata.fromCache)throw Error('unconfirmed')}
  if(!was.exists)await ref.set({[k]:s});else if(was.data()[k]==null)await ref.update({[k]:s});return true})().catch(e=>{delete posts[day];throw e});
// Whole numbers, and two decimals above 99. Rounded down so it never claims too much.
const share=(n,of)=>{const v=n/of*100;return(v>99?(Math.floor(n*1e4/of)/100).toFixed(2):Math.floor(v))+'%'};
function standing(o,s,now,late,of){const rank=$('#crank'),n=o.length;rank.replaceChildren();if(!n)rank.textContent='No one else has finished this dive yet.';else rank.append('You did better than ',el('b','',share(o.filter(v=>v<s).length,n)),` of the ${of.toLocaleString('en-US')} other ${n==1?'person':'people'} who finished${now?' today':' it'}.`);if(late)rank.append(' Dives finished late don’t join the graph.')}
let look=0;async function crowd(day,s){const my=++look,box=$('#crowd'),rank=$('#crank'),on=()=>my==look&&phase=='end';box.hidden=run.mode!='daily';if(box.hidden)return;
  plot([],s);const late=!!save.days[day].late,now=day==dayNo;$('#crowd h3').textContent=now?'Scores today':'Scores on this dive';rank.textContent='Loading scores…';$('#cread').textContent='';const slow=setTimeout(()=>{if(on())rank.textContent='Scores can’t be reached right now.'},10000);
  try{const v=await Net.server();if(v){const added=late||await post(day,s).catch(()=>false),r=await v.call('scores?day='+day);if(!on())return;const o=r.hist.flatMap(([x,n])=>Array(n-(x===r.mine?1:0)).fill(x));plot(o,s);standing(o,s,now,late,o.length);
      if(!added)rank.append(v.user()?' Your score couldn’t be added to the graph.':' Log in to add your score to the graph.');return}
    const c=await cloud();if(!c){if(on())rank.textContent='Everyone’s scores aren’t available here.';return}
    const added=late||await post(day,s).catch(()=>false),k='d'+day,q=await c.db.collection('scores').where(k,'>=',0).limit(1000).get();if(!on())return;
    const o=q.docs.filter(d=>d.id!=c.id).map(d=>d.data()[k]).filter(v=>Number.isFinite(v)&&v>=0&&v<=700),n=o.length;plot(o,s);standing(o,s,now,late,q.size>=1000?'1,000+':n);
    if(!added)rank.append(' Your score couldn’t be added to the graph.')}
  catch{if(on())rank.textContent='Scores can’t be reached right now.'}finally{clearTimeout(slow)}}
// 14 bars of 500 m each; yours is marked
function plot(o,s){const at=v=>Math.min(13,Math.floor(v/50)),n=Array(14).fill(0),me=at(s);[...o,s].forEach(v=>n[at(v)]++);const top=Math.max(...n),out=$('#cread');
  $('#cplot').replaceChildren(...n.map((c,i)=>{const t=`${(i*500).toLocaleString('en-US')} to ${(i==13?7000:i*500+490).toLocaleString('en-US')} m: ${c} ${c==1?'person':'people'}${i==me?', including you':''}`,b=el('button',i==me?'me':''),f=el('i');b.type='button';b.ariaLabel=t;f.style.height=c?Math.max(4,c/top*100)+'%':'0';if(i==me)f.append(el('span','','You'));b.append(f);b.onpointerenter=b.onfocus=b.onclick=()=>out.textContent=t;return b}))}
function sheet(body,r,res){const p=P(r),t=p.fen?.split(' ')[1];
  if(p.ty=='best'){const c=document.createElement('canvas');c.className='mini';const B=new Board(c);B.set(p.fen,p.last);B.arrows=[...(res.u&&res.u!=bestOf(p).u?[[res.u,'#ff6b5c']]:[]),[bestOf(p).u,'#3ff0df']];B.draw();body.append(c,boardNote(p,res));
    tierRows(body,moves(p).slice().sort((x,y)=>y.cp-x.cp).map(x=>({t:x.t,n:`${x.san} (${ev(x.cp,t)})`})));return}
  if(p.ui!='text'&&p.fen){const c=document.createElement('canvas');c.className='mini';const B=new Board(c);B.set(p.fen,p.last);if(p.ui!='move'){B.flip=false;B.last=[]}
    if(p.ui=='move'){const g=moves(p).find(x=>x.t=='g');B.arrows=[...(res.u&&res.u!=g.u?[[res.u,'#ff6b5c']]:[]),[g.u,'#3ff0df']]}
    if(p.ui=='sq')B.heat=p.sq;B.draw();body.append(c);if(p.ui=='sq')coordsNote(body,p)}
  if(p.ui=='move'){const l=moves(p).filter(x=>x.t!='n').sort((x,y)=>p.ty=='worst'?x.cp-y.cp:0);if(p.ty=='odd'&&p.line)body.append(el('p','line','After '+p.line.split(' ').map((s,i)=>(i%2?'':i/2+1+'. ')+s).join(' ')));
    tierRows(body,l.map(x=>({t:x.t,n:p.ty=='worst'?`${x.san} (${x.t=='g'?'allows mate in 1':ev(x.cp,t)})`:p.ty=='odd'?`${x.san} (${pct(p,x.u).match(/in (.*?%)/)[1]})`:x.san})));return}
  if(p.ui=='num'||p.ui=='eval'){const f=p.ui=='eval'?fmt:String;const a=el('p');a.append('Answer: ',el('b','',f(p.n)),'. ',p.note||'');body.append(a);if(p.trap!=null)body.append(el('p','from',`Too Clever: ${f(p.trap)}`+({count:', which counts moves that leave the king in check',eval:', which only counts the material'}[p.ty]||'')));return}
  if(p.ui=='sq')return;parsePrompt(p);if(p.fen){const c=document.createElement('canvas');c.className='mini';new Board(c).set(p.fen,p.last);body.append(c)}
  const i=el('input');i.type='search';i.placeholder='Search '+p.list.length+' answers';i.ariaLabel='Search answers';const o=el('div');body.append(i,o);const f=()=>{const k=norm(i.value);o.replaceChildren();tierRows(o,p.list.filter(a=>!k||norm(a.n).includes(k)))};i.oninput=f;f()}
function coordsNote(body,p){const at=k=>{const i=p.sq.indexOf(k);return i<0?null:'abcdefgh'[i%8]+(Math.floor(i/8)+1)},g=at('g'),c=at('c'),d=s=>p.ty=='drop'?` (attacks ${p.cnt[six(s)]})`:p.ty=='far'?` (${p.cnt[six(s)]} moves)`:'';
  const a=el('p');a.append('Answer: ',el('b','',g+d(g)));body.append(a);if(c)body.append(el('p','from','Too Clever: '+c+d(c)))}
function tierRows(o,l){for(const t of'gdrscp'){const a=l.filter(x=>x.t==t).sort((x,y)=>x.n.localeCompare(y.n,'en',{numeric:true}));if(!a.length)continue;const h=el('h3','',`${TIERS[t].n} (${TIERS[t].v})`);h.style.color=TIERS[t].c;o.append(h,el('p','',a.map(x=>x.n).join(', ')))}}
// ---------- menus
const dlg=(id,on)=>{const d=$(id);on?d.showModal():d.close()};
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{if(b.dataset.open=='#hats')hats();dlg(b.dataset.open,true)});
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target==d||e.target.closest('.close'))d.close()}));
$('#kinds').replaceChildren(...Object.entries(FORMATS).map(([k,f])=>{const b=el('button','',f.cat);b.dataset.free=k;return b}));
document.querySelectorAll('[data-free]').forEach(b=>b.onclick=()=>{$('#free').close();begin('free',b.dataset.free)});
function hats(){const w=$('#hatlist');w.replaceChildren();$('#hatm').textContent=`You have sunk ${save.metres.toLocaleString('en-US')} m in daily dives.`;for(const k in HATS){const h=HATS[k],ok=save.metres>=h.at,b=el('button','hat'),c=document.createElement('canvas');c.width=c.height=40;const x=c.getContext('2d');x.scale(2,2);put(x,DIVER,0,6);if(h.d.length)put(x,sprite(h.d,h.c),6,8-h.d.length);b.append(c,el('span','',ok?h.n:`${h.at.toLocaleString('en-US')} m`));b.disabled=!ok;b.setAttribute('aria-pressed',save.hat==k);b.onclick=()=>{save.hat=Scene.hat=k;store();push();hats()};w.append(b)}}
// ---------- archive
function archive(){const w=$('#archlist'),n=Object.keys(save.days).filter(done).length;w.replaceChildren();
  $('#archsum').textContent=n?`${n} of ${dayNo} dives finished. Best ${m(save.best)}, average ${m(Math.round(Object.keys(save.days).filter(done).reduce((a,d)=>a+sum(save.days[d].res),0)/n))}, ${save.streak} day streak.`:'No dives finished yet.';
  for(let d=dayNo;d>0;d--){const day=save.days[d],res=day?.res||[],b=el('button','day'),sq=el('span','sq');for(let i=0;i<7;i++){const q=el('i');if(res[i])q.style.background=TIERS[res[i].t].c;sq.append(q)}
    b.append(el('b','','#'+d),el('span','',d==dayNo?'Today':dateOf(d)),sq,el('span','dep',done(d)?m(sum(res)):res.length?`Resume (${res.length}/7)`:'Play'));b.onclick=()=>{$('#archive').close();begin('daily',null,d)};w.append(b)}
  if(dayNo==1)w.append(el('p','small','Dive #1 is the first one. Each day’s dive joins this list at midnight.'))}
// ---------- account: signing in keeps a private copy of your dives, so they follow you between devices
const profile=()=>({hat:save.hat,inf:save.inf,wins:save.wins});
const push=d=>{if(!save.signed)return;const j=[Net.put('me',profile())];if(d)j.push(Net.put('day'+d,JSON.parse(JSON.stringify(save.days[d]))));return Promise.all(j).then(()=>saved=true,()=>saved=false)};
let saved=null;
async function pull(){const r=await Net.all(),mine=r.me,up=[];for(const k in r){const d=+k.slice(3);if(!/^day\d+$/.test(k)||!Array.isArray(r[k].rounds)||!Array.isArray(r[k].res))continue;if(run?.mode=='daily'&&run.day==d)continue;const l=save.days[d];if(!l||r[k].res.length>=l.res.length)save.days[d]=r[k]}
  for(const d in save.days)if(save.days[d].res.length>(r['day'+d]?.res?.length??-1))up.push(+d);
  if(mine){save.wins=Math.max(save.wins,+mine.wins||0);if((mine.inf?.p||0)>save.inf.p)save.inf=mine.inf;if(save.hat=='none'&&HATS[mine.hat])save.hat=Scene.hat=mine.hat}
  recount();store();for(const d of up)await push(d);if(!up.length)await push();if(saved===false)throw Error('not saved');saved=true;if(phase=='home')home()}
// This device's copy of an account's dives. Another person signing in here mustn't inherit them
function wipe(){for(const d in save.days)delete save.days[d];Object.assign(save,{inf:{p:0,n:0},wins:0,hat:'none',signed:false,uid:null,name:''});Scene.hat='none';for(const d in posts)delete posts[d];recount();store();label();home()}
async function signed(v){const id=v.user().id;if(save.uid&&save.uid!=id)wipe();save.signed=true;save.uid=id;store();label();try{await pull()}catch{saved=false}}
async function serverAccount(v,box,stats){const u=v.user(),again=()=>serverAccount(v,box,stats);if(!u)return Login.form(v,box,async()=>{await signed(v);again()});
  const st=el('p','',saved===false?'Your saves can’t be reached right now. This device still has them.':'Your dives are saved to your account.'),row=el('div','row'),o=el('button','','Log out'),x=el('button','','Delete account'),h=el('div','whoami');st.setAttribute('role','status');h.append(el('b','',u.name));row.append(o,x);
  let sure=false;o.onclick=async()=>{o.disabled=true;try{if(!sure)await pull();await v.logout();wipe();again()}catch{o.disabled=false;if(saved===false||!sure){sure=true;st.textContent='Your latest dives couldn’t be saved to your account, so logging out now would lose them.';o.textContent='Log out anyway'}}};
  x.onclick=()=>Login.remove(v,box,()=>{wipe();again()},again);box.replaceChildren(h,st,stats(),row)}
async function account(){const box=$('#acctbody'),row=el('div','row');box.replaceChildren();const st=el('p');st.setAttribute('role','status');
  const stats=()=>{const n=Object.keys(save.days).filter(done).length,dl=el('dl');[['Dives finished',n],['Best dive',m(save.best)],['Streak',save.streak+(save.streak==1?' day':' days')],['Deepest infinite run',m(save.inf.p)],['Zugzwang wins',save.wins],['Total daily depth',save.metres.toLocaleString('en-US')+' m']].forEach(([a,b])=>dl.append(el('dt','',a),el('dd','',b+'')));return dl};
  const v=await Net.server();if(v)return serverAccount(v,box,stats);
  if(save.signed){const u=await Net.within(Net.me(),8000),h=el('div','whoami');if(u){const i=el('img');i.src=u.avatarUrl;i.alt='';h.append(i)}h.append(el('b','',u?.name||'Signed in'));st.textContent=!u||saved===false?'Your saves can’t be reached right now. This device still has them.':'Your dives are saved to your account.';
    const o=el('button','','Sign out');o.onclick=()=>{save.signed=false;store();account();label()};row.append(o);box.replaceChildren(h,st,stats(),row)}
  else{st.textContent='Sign in with the Claude account you’re using here to keep your dives, hats and records on every device. Only you can see them.';const b=el('button','big','Sign in');
    b.onclick=async()=>{b.disabled=true;st.textContent='Signing in…';const c=await Net.within(Net.cloud(),12000);if(!c?.id){b.disabled=false;st.textContent='Sign-in only works when you open Brillion on claude.ai while signed in there. This device keeps your dives either way.';return}
      save.signed=true;store();try{await pull()}catch{saved=false}account();label()};row.append(b);box.replaceChildren(st,row,stats())}}
let word='Sign in';const label=()=>$('#acct').textContent=save.signed?'Account':word;label();
Net.server().then(v=>{if(v){word='Log in';label();$('#privacy').textContent='The game counts visits and which modes are played, and only its owner sees the totals. Your address is never stored: a scrambled version is kept for up to two days to count each person once. An account holds your username, your dives and your scores, and you can delete it whenever you like. The lettering loads from Google Fonts.';
  if(save.signed&&!v.user()){save.signed=false;store();label()}else if(v.user()&&!save.signed)return signed(v)}if(save.signed)return pull()}).catch(()=>{saved=false});
const avatar=k=>{const h=HATS[k]||HATS.none,c=document.createElement('canvas');c.width=2*DIVER.uw+4;c.height=2*DIVER.uh+16;const x=c.getContext('2d');x.scale(2,2);put(x,DIVER,1,7);if(h.d.length)put(x,sprite(h.d,h.c),7,9-h.d.length);return c};
const mute=()=>{$('#mute').textContent=save.mute?'Sound off':'Sound on';$('#mute').setAttribute('aria-pressed',!save.mute)};$('#mute').onclick=()=>{save.mute=!save.mute;store();mute()};mute();
const tl=$('#tierlist');for(const t of'pcsrdg'){const li=el('li'),b=el('b','',TIERS[t].n);b.style.color=TIERS[t].c;li.append(b,el('span','',TIERS[t].v+''));tl.append(li)}
$('#start').onclick=()=>begin('daily');$('#form').onsubmit=e=>{e.preventDefault();submit()};$('#next').onclick=next;$('#again').onclick=()=>dlg('#free',true);$('#tohome').onclick=home;
const stop=()=>{if(run&&run.mode!='daily'&&run.res.length){clearInterval(timer);clearTimeout(wt);$('#flash').className='';return end()}home()};
$('#quit').onclick=stop;$('#stop').onclick=stop;$('#inf').onclick=()=>begin('inf');$('#arch').onclick=()=>{archive();dlg('#archive',true)};$('#acct').onclick=()=>{account();dlg('#account',true)};
Scene.hat=save.hat;Scene.init($('#sea'));home();
Traffic.visit(dayNo);
window.G={$,el,dlg,dateOf,dayNo,save,store,push,show,home,avatar,SFX,tone,phase:p=>{phase=p}};
window.__b={pull,recount,get save(){return save},archive,get run(){return run},board,play,moves,submit,begin,dailyRounds,deal,NID,BID,P,FORMATS,byType,get memo(){return memo},pick,share,skip:()=>{ends=0}};
}
