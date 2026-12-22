// Pixel art and the ocean scene. Everything is drawn from the strings below; no image files.
const HALF={
p:`................
........
......##
.....#oo
....#ooo
....#ooo
.....#oo
....####
.....#oo
.....#oo
....#ooo
....#ooo
...#oooo
..######
..#ooooo
..######`,
r:`........
.###..##
.#o#..#o
.#o####o
.#oooooo
..######
...#oooo
...#oooo
...#oooo
...#oooo
...#oooo
..#ooooo
.#######
.#oooooo
.#oooooo
.#######`,
b:`.......#
......#o
.......#
......#o
.....#oo
....#ooo
....#ooo
....#ooo
.....#oo
....####
.....#oo
....#ooo
...#oooo
.#######
.#oooooo
.#######`,
q:`.......#
.#....#o
#o#...##
.##...#o
.#o#..#o
.#oo#.#o
.#ooo#oo
..#ooooo
..#ooooo
...#oooo
...#####
...#oooo
..#ooooo
.#######
.#oooooo
.#######`,
k:`......#o
....###o
....#ooo
....###o
.####.#o
#oooo#oo
#ooooo#o
#ooooooo
.#oooooo
..#ooooo
...#####
...#oooo
..#ooooo
.#######
.#oooooo
.#######`};
const SPR={};
for(const k in HALF)SPR[k]=HALF[k].split('\n').map(r=>{r=r.slice(0,8);return r+[...r].reverse().join('')});
SPR.b[5]='....#ooo#ooo#...';SPR.b[6]='....#oo#oooo#...';
SPR.n=`................
.....#.#........
.....####.......
....#oooo##.....
...#oooooo+#....
..#oo#oooo++#...
.#oooooooooo+#..
#ooooooooooo+#..
#oo#oooo#ooo+#..
.##.####oooo+#..
......#ooooo+#..
.....#oooooo+#..
....#ooooooo+#..
..############..
..#oooooooooo#..
..############..`.split('\n');
SPR.diver=`........#.#.........
........###.........
.......#oo###.......
......#oooooof......
.....#oowwooof#.....
....#ooowkooooff....
...#oooooooooof#....
...#oo#ooooooooff...
....##.###oooof#....
.........#oooooff...
........#yooooof#...
.......#yyoooooff...
.......#yyyoooof#...
.......#yyyoooo#....
.......#yyyoooo#....
........#yyooo#.....
........#yyooo#.....
.........#yoo#......
.........#yoo#......
....###...#oo#......
...#ooo#..#oo#......
...#o#o#.#oo#.......
...#oo#o#ooo#.......
....#ooooo##........
.....#####..........`.split('\n');
SPR.jelly=`....####....
..##oooo##..
.#oooooooo#.
.#ow#oo#wo#.
.#oooooooo#.
..########..
...#oooo#...
..#oooooo#..
..########..
..o.o..o.o..
..o..o.o..o.
...o.o..o.o.
..o..o..o...`.split('\n');
SPR.fish=`...........#....
.....####.#o#...
...##oooo##oo#..
..#ooooooo#oo#..
.#ow#oooooooo#..
#ooooo#oooo#oo#.
.#oooo#ooo##oo#.
..##ooooo#.#o#..
....#####...#...`.split('\n');
SPR.crab=`.#.#......#.#.
#o#o#....#o#o#
#ooo#.##.#ooo#
.###.#oo#.###.
..#.######.#..
..##oo##oo##..
.#ooow#w#ooo#.
.#oooooooooo#.
..##########..
.#.#.#..#.#.#.`.split('\n');
SPR.gem=`...######...
..#+oooo-#..
.#++oooo--#.
#++oooooo--#
############
.#+ooo+oo-#.
..#+oo+o-#..
...#+oo-#...
....#oo#....
.....##.....`.split('\n');
const HATS={
none:{n:'No hat',at:0,d:[]},
crown:{n:'Crown',at:3000,c:{'#':'#5a3b06',o:'#ffd257','+':'#ff6b6b'},d:['#..#..#','#o#o#o#','#oo+oo#','#######']},
party:{n:'Party hat',at:8000,c:{'#':'#3a1440',o:'#ff7ab8','+':'#fff'},d:['...+...','...#...','..#o#..','..#+#..','.#oo+#.','.#####.']},
santa:{n:'Santa hat',at:15000,c:{'#':'#4a0d14',o:'#e23b45','+':'#fff'},d:['....##..','..##oo#.','.#oooo#+','.#oooo#+','++++++..']},
top:{n:'Top hat',at:30000,c:{'#':'#0b0b10',o:'#33343f','+':'#e23b45'},d:['.#####.','.#ooo#.','.#ooo#.','.#+++#.','#########']},
queen:{n:"Queen's crown",at:60000,c:{'#':'#0b4a4a',o:'#4df0df','+':'#fff'},d:['+..+..+','#..#..#','#o#o#o#','#ooooo#','#######']}};
const grow=g=>{const o=[];g.forEach((r,y)=>{const a=[],b=[];r.forEach((p,x)=>{const u=g[y-1]?.[x],d=g[y+1]?.[x],l=r[x-1],q=r[x+1];
  a.push(u&&l==u&&l!=d&&u!=q?u:p,u&&u==q&&u!=l&&q!=d?q:p);b.push(d&&d==l&&d!=q&&l!=u?l:p,d&&q==d&&q!=u&&d!=l?d:p)});o.push(a,b)});return o};
function sprite(name,pal,times=1){ // -> canvas with automatic light and shade, then Scale2x
  const s=typeof name=='string'?SPR[name]:name,w=Math.max(...s.map(r=>r.length)),c=document.createElement('canvas');
  let g=s.map(()=>Array(w).fill(undefined));
  s.forEach((r,y)=>[...r].forEach((ch,i)=>{
    if(ch=='.'||ch==' ')return;
    let col=pal[ch]||pal.o;
    if(ch=='o'){if(r[i-1]=='#'&&pal.hi)col=pal.hi;else if((r[i+1]=='#'||s[y+1]?.[i]=='#')&&pal.lo)col=pal.lo}
    if(ch=='+'&&!pal['+'])col=pal.lo;
    g[y][i]=col}));
  for(let i=0;i<times;i++)g=grow(g);
  c.width=g[0].length;c.height=g.length;c.uw=w;c.uh=s.length;const x=c.getContext('2d');g.forEach((r,y)=>r.forEach((p,i)=>{if(p){x.fillStyle=p;x.fillRect(i,y,1,1)}}));return c}
const put=(x,c,a,b,k=1)=>x.drawImage(c,Math.round(a*2)/2,Math.round(b*2)/2,c.uw*k,c.uh*k);
const WHITE={'#':'#23323f',o:'#fbf6e6',hi:'#ffffff',lo:'#cfc6ab','+':'#cfc6ab'},
BLACK={'#':'#0c1218',o:'#3d4a59',hi:'#6d7e90',lo:'#283340','+':'#283340'};
const PIECE={};for(const k of'pnbrqk'){PIECE[k.toUpperCase()]=sprite(k,WHITE);PIECE[k]=sprite(k,BLACK)}
const DIVER=sprite('diver',{'#':'#0d3a40',o:'#2fd0bd',hi:'#8ff5e4',lo:'#1e9e98',f:'#ff7a6b',y:'#fbf0c9',w:'#ffffff',k:'#081c22'});
const JELLY=['#f7e9c8','#f3a6b8','#a8e6da'].map(o=>sprite('jelly',{'#':'#12363f',o,w:'#fff'}));
const FISH=['#ff9d5c','#f2d06b','#8fd6ee'].map(o=>sprite('fish',{'#':'#10313a',o,w:'#fff'}));
const CRAB=sprite('crab',{'#':'#3c1118',o:'#e8574f',hi:'#ff8d7a',lo:'#b93b3b',w:'#fff'});
const GEM=sprite('gem',{'#':'#0a4a52',o:'#35d9cf','+':'#b9fff6','-':'#1b9aa0'});
const flip=c=>{const d=document.createElement('canvas');d.width=c.width;d.height=c.height;d.uw=c.uw;d.uh=c.uh;const x=d.getContext('2d');x.translate(c.width,0);x.scale(-1,1);x.drawImage(c,0,0);return d};
const FISHR=FISH.map(flip);
const shade=(k,col)=>{return sprite(k,{'#':col,o:col,'+':col},1)};
const mix=(a,b,t)=>{const h=v=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)),p=h(a),q=h(b);return'#'+p.map((v,i)=>Math.round(v+(q[i]-v)*Math.max(0,Math.min(1,t))).toString(16).padStart(2,'0')).join('')};
const SEA=[[0,'#2aa7a5'],[130,'#16808a'],[520,'#0d5668'],[1250,'#0a3448'],[2050,'#0a1e33'],[2900,'#070d1c']];
const seaAt=y=>{for(let i=1;i<SEA.length;i++)if(y<SEA[i][0])return mix(SEA[i-1][1],SEA[i][1],(y-SEA[i-1][0])/(SEA[i][0]-SEA[i-1][0]));return SEA.at(-1)[1]};
const rnd=n=>{const v=Math.sin(n*127.1+11.7)*43758.5453;return v-Math.floor(v)};
const YP=4,yOf=p=>9+Math.min(p,10)*1.7+p*YP,FLOOR=26+700*YP+34;

const Scene={pts:0,y:9,vy:0,cam:0,hat:'none',mode:'home',bub:[],spark:[],t:0,still:matchMedia('(prefers-reduced-motion: reduce)').matches,
init(cv){this.cv=cv;this.x=cv.getContext('2d');this.size();addEventListener('resize',()=>this.size());let last=0;
  const f=n=>{const dt=Math.min(.05,(n-last)/1000||0);last=n;this.step(dt);this.draw();requestAnimationFrame(f)};requestAnimationFrame(f)},
size(){const s=innerWidth<620?3:4;this.S=s;this.W=Math.ceil(innerWidth/s);this.H=Math.ceil(innerHeight/s);this.cv.width=this.W*2;this.cv.height=this.H*2;this.x.setTransform(2,0,0,2,0,0);this.x.imageSmoothingEnabled=false},
// Charge up in the answer's colour, then drop. Too Clever and One in a Brillion share the colour, the charge and the first stretch.
sink(p0,p1,col,done,onPts){const now=performance.now(),d=p1-p0,charge=this.still?0:850,dur=this.still?1:d?650+d*24:0;this.pts=p0;this.lines=d?p0:null;this.fall={p0,d,col,charge,dur,t0:now,done,onPts};},
menuTop(){return(this.dock??=document.querySelector('.dock')).getBoundingClientRect().top+scrollY},
skip(){if(this.fall)this.fall.t0=-1e9},
fallStep(){const f=this.fall;if(!f)return;const e=performance.now()-f.t0;f.c=Math.min(1,e/(f.charge||1));let k=Math.max(0,Math.min(1,(e-f.charge)/(f.dur||1)));f.k=k;
  const a=Math.min(.45,220/(f.dur||1)),b=.35,v=1/(1-a/2-b/2),q=k<a?v*k*k/(2*a):k<1-b?v*(k-a/2):1-v*(1-k)*(1-k)/(2*b); // ramp up, cruise, brake
  this.pts=f.p0+f.d*q;this.y=yOf(this.pts);f.onPts(this.pts,k>0);if(e>=f.charge+f.dur){this.fall=null;f.done()}},
to(p){this.fall=null;this.pts=p;if(this.still)this.y=yOf(p)},
burst(n,cols){for(let i=0;i<n;i++){const a=Math.random()*6.28,v=20+Math.random()*70;this.spark.push({x:0,y:0,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:.7+Math.random()*.7,c:cols[i%cols.length]})}},
step(dt){this.t+=this.still?0:dt;this.fallStep();const F=this.fall,going=F&&F.k>0;const ty=yOf(this.pts);const d=ty-this.y;this.y+=d*Math.min(1,dt*1.9);
  this.fast=going||Math.abs(d)>8;
  const side=Math.round((this.W/2-72)/2),wide=innerWidth>900,play=this.mode=='play';
  const tx=play&&wide?side:this.mode=='home'?Math.round(this.W*(wide?.66:.4)):this.mode=='end'&&wide?side:Math.round(this.W/2);
  this.dx=this.dx==null||this.still?tx:this.dx+(tx-this.dx)*Math.min(1,dt*7);
  const at=this.mode=='home'?Math.max(this.H*.25,Math.min(this.H*.66-9,this.menuTop()/this.S-17)):this.mode=='reveal'?this.H*.40:play&&!wide?this.H*.2:this.H*.45;
  const c=this.y-at;this.cam+=(c-this.cam)*(this.still||!this.booted?1:Math.min(1,dt*4));this.booted=1;const lim=going?this.H*.12:this.H*.22;this.cam=Math.max(c-lim,Math.min(c+lim,this.cam));
  if(!this.still&&Math.random()<dt*(this.fast?45:2))this.bub.push({x:this.dx-9+Math.random()*16,y:this.y-8,r:Math.random()<.3?2:1,l:2.4,s:Math.random()*6});
  this.bub=this.bub.filter(b=>(b.l-=dt)>0&&b.y>2);this.bub.forEach(b=>{b.y-=dt*(16+b.r*7);b.x+=Math.sin(this.t*4+b.s)*dt*6});
  this.spark=this.spark.filter(s=>(s.l-=dt)>0);this.spark.forEach(s=>{s.x+=s.vx*dt;s.y+=s.vy*dt;s.vx*=.97;s.vy*=.97})},
draw(){const x=this.x,W=this.W,H=this.H,cam=Math.round(this.cam*2)/2,t=this.t,R=(c,a,b,w,h)=>{x.fillStyle=c;x.fillRect(Math.round(a*2)/2,Math.round(b*2)/2,w,h)};
  // sky
  const wl=-cam; // screen y of the waterline
  if(wl>0){const cs=['#3f9fc4','#62b7d0','#8bcdd8','#b6dfda','#dcebd4','#f7efcf'],bh=Math.max(6,Math.ceil(wl/cs.length));
    cs.forEach((c,i)=>{R(c,0,i*bh,W,bh+1);if(i)for(let k=0;k<W;k++){R(cs[i-1],k,i*bh,.5,.5);R(cs[i-1],k+.5,i*bh+1,.5,.5);R(cs[i-1],k,i*bh+2,.5,.5);if(k%2==0){R(cs[i-1],k+.5,i*bh+3,.5,.5);R(cs[i-1],k,i*bh+4.5,.5,.5)}}});
    const sx=Math.round(W*.16),sy=Math.round(wl*.33);x.globalAlpha=.25;this.disc('#fffbe0',sx,sy,19);x.globalAlpha=1;this.disc('#fff3b8',sx,sy,14);
    for(let i=0;i<5;i++){const cx=((i*W/4.2+t*(1.2+i*.3)+i*37)%(W+90))-50,cy=wl*(.1+.13*((i*2)%5));this.cloud(cx,cy,i)}
    // islands: a skyline of giant pieces
    [['r',.0,2],['b',.13,2],['q',.25,3],['k',.40,3],['n',.57,2],['p',.70,2],['r',.93,2]].forEach(([k,p,s],i)=>{const c=this.sh(k,i%2?'#7fb9bf':'#94c6c6');const w=16*s;put(x,c,W*p,wl-w+s*2,s)});
    R('#5d9ea8',0,wl-3,W,3)}
  // sea
  const y0=Math.max(0,wl);for(let y=y0-(((y0+cam)%6+6)%6);y<H;y+=6){const wy=y+cam;R(seaAt(wy),0,Math.max(y,y0),W,6);
    if((Math.floor(wy/6))%4==0)for(let k=(wy/6)%2?0:1;k<W;k+=2)if(y>=y0)R(seaAt(wy-14),k,y,.5,.5)}
  // light rays
  if(cam<700){x.globalAlpha=.07*Math.max(0,1-cam/700);x.fillStyle='#e9fff2';for(let i=0;i<6;i++){const a=W*(i/5)+Math.sin(t*.3+i)*8,w=10+i%3*9;x.beginPath();x.moveTo(a,Math.max(0,wl));x.lineTo(a+w,Math.max(0,wl));x.lineTo(a+w*2.2-70,Math.max(0,wl)+260);x.lineTo(a-90,Math.max(0,wl)+260);x.fill()}x.globalAlpha=1}
  // sunken giants, slower than the camera
  for(let i=Math.max(0,Math.floor((cam*.8-210)/150));i<(cam*.8+H)/150&&(this.endless||i<18);i++){const wy=60+i*150,sy=Math.round(wy-cam*.8);if(sy>H||sy<-150||wl>sy-10)continue;const s=6+Math.floor(rnd(i)*4),left=i%2,k='kqrbnp'[Math.floor(rnd(i+9)*6)];
    const deep=cam+sy,c=this.sh(k,mix(seaAt(deep),'#02060d',.22));put(x,c,left?-s*5:W-s*11,sy,s)}
  // checkered ledges
  for(let i=Math.max(0,Math.floor((cam-180)/190));i<(cam+H)/190&&(this.endless||i<14);i++){const sy=150+i*190-cam;if(sy<-20||sy>H||wl>sy)continue;const l=i%2,n=4+Math.floor(rnd(i+30)*4),base=seaAt(sy+cam);for(let k=0;k<n;k++)for(let j=0;j<2;j++){const c=(k+j)%2?mix(base,'#f3ead0',.28):mix(base,'#02060d',.35);R(c,l?k*9:W-9-k*9,sy+j*5,9,5)}
    R(mix(base,'#f3ead0',.45),l?0:W-n*9,sy-1,n*9,1);x.globalAlpha=.8;for(let k=0;k<3;k++){const wx=(l?6:W-n*9+8)+k*11,h=8+rnd(i*7+k)*9;for(let q=0;q<h;q++)R(mix(base,'#7fd6a0',.45),wx+Math.sin(t*1.6+q*.5+k)*1.5,sy-1-q,2,1)}x.globalAlpha=1}
  // creatures
  for(let i=Math.max(0,Math.floor((cam-90)/66));i<(cam+H)/66&&(this.endless||i<42);i++){const wy=34+i*66+rnd(i)*20,sy=wy-cam;if(sy<-20||sy>H||sy<wl+8)continue;const v=5+rnd(i+3)*9,dir=i%2;
    if(i%3==1){const c=JELLY[i%JELLY.length];const jx=rnd(i+5)*W;x.globalAlpha=.85;put(x,c,jx+Math.sin(t*.4+i)*9,sy+Math.sin(t*1.3+i)*5);x.globalAlpha=1}
    else{const c=(dir?FISH:FISHR)[i%3],span=W+60;let fx=(rnd(i+8)*span+t*v)%span;fx=dir?W+20-fx:fx-30;x.globalAlpha=.9;put(x,c,fx,sy+Math.sin(t*2+i)*2);x.globalAlpha=1}}
  // sea floor: a board in perspective
  const fy=FLOOR-cam;if(fy<H&&!this.endless){for(let y=Math.max(0,-fy);y<H-fy;y+=.5){const w=(y+16)*1.25,row=Math.floor(190/(y+16));for(let k=-Math.ceil(W/2/w)-1;k<W/2/w+1;k++){const a=Math.round((W/2+k*w)*2)/2;R((k+row)&1?'#d9cfae':'#1f6f74',a,fy+y,Math.round((W/2+(k+1)*w)*2)/2-a,.5)}}
    R('#fdf6dc',0,fy-1,W,1);[['R',-92,3],['q',62,4],['P',-46,2],['N',112,3]].forEach(([k,o,s])=>put(x,PIECE[k],W/2+o,fy-16*s+4,s));
    put(x,CRAB,W/2-24+Math.sin(t*.5)*26,fy+3);
    const g=.35+.15*Math.sin(t*2);x.globalAlpha=g*.5;this.disc('#7ffcf0',W/2+36,fy-9,15);x.globalAlpha=1;put(x,GEM,W/2+30,fy-14)}
  // depth marks
  if(this.mode!='home')for(let d=Math.max(0,Math.floor(cam/YP/50)*50);d<=cam/YP+H/YP&&(this.endless||d<=700);d+=50){const sy=yOf(d)-cam;if(sy<2||sy>H-2)continue;const w=d%100?3:7;R('rgba(255,255,255,.55)',W-w,sy,w,1)}
  // while diving: a line at the depth each tier would reach. All six always show, so they don't reveal whether this prompt has a Too Clever
  if(this.lines!=null&&this.mode=='reveal'){x.textBaseline='bottom';x.font='8px VT323, monospace';for(const k of'pcsrdg'){const T=TIERS[k],d=this.lines+T.v,sy=Math.round((yOf(d)-cam)*2)/2;if(sy<-2||sy>H+10)continue;
    x.globalAlpha=.85;for(let i=0;i<W;i+=6)R(T.c,i,sy,4,1);x.globalAlpha=1;const say=(s,a)=>{x.textAlign=a;const px=a=='left'?4:W-4;x.fillStyle='#041c23';x.fillText(s,px+.5,sy+.5);x.fillStyle=T.c;x.fillText(s,px,sy)};say(T.n,'left');say((d*10).toLocaleString('en-US')+' m','right')}}
  // waterline and ship
  if(wl>-6&&wl<H+40){for(let i=0;i<W;i++){const h=Math.sin(i*.09+t*1.5)*1.6+Math.sin(i*.23-t)*.8;R('#e9fbf2',i,wl+h-1,1,1);R('#58c9c0',i,wl+h,1,3)}
    this.ship(Math.round(W*(innerWidth>900?.86:.78)),wl+Math.round(Math.sin(t*1.2)*1.4))}
  // bubbles, diver
  this.bub.forEach(b=>{const c='rgba(220,255,248,.75)';if(b.r==1)R(c,b.x,b.y-cam,1,1);else{R(c,b.x,b.y-cam,2,1);R(c,b.x-1,b.y-cam+1,1,1);R(c,b.x+2,b.y-cam+1,1,1);R(c,b.x,b.y-cam+2,2,1)}});
  const F=this.fall;let shake=0;
  if(F){const g=F.k>0?1:F.c,cx=this.dx,cy=this.y-cam;if(!F.k){shake=Math.sin(t*70)*F.c*1.2;x.globalAlpha=.9;for(let i=0;i<14;i++){const a=i*2.4,q=((i*.37+t*1.6)%1),rr=34*(1-q);R(F.col,cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,q>.5?1.5:1,q>.5?1.5:1)}}
    x.globalAlpha=.28*g;this.disc(F.col,cx,cy,24+Math.sin(t*9)*2);x.globalAlpha=.4*g;this.disc(F.col,cx,cy,17);x.globalAlpha=1;
    if(F.k>0&&F.k<.93)for(let i=0;i<26;i++){const lx=rnd(i+60)*W,ly=H-((rnd(i+90)*H+t*(260+rnd(i)*220))%(H+30)),l=8+rnd(i+20)*18;x.globalAlpha=.5*rnd(i+4);R(i%3?'#e9fbf2':F.col,lx,ly,.5,l)}
    x.globalAlpha=.34*g;for(let i=0;i<6;i++){R(F.col,i*2,0,2,H);R(F.col,W-2-i*2,0,2,H);x.globalAlpha*=.72}x.globalAlpha=1}
  const bob=F?0:this.pts?Math.sin(t*2.2)*2:Math.sin(t*1.2)*1.4,dx=this.dx-10+shake,dy=this.y-cam+bob-12;
  put(x,DIVER,dx,dy);const h=HATS[this.hat];if(h&&h.d.length){const c=this.hc?.[this.hat]||((this.hc??={})[this.hat]=sprite(h.d,h.c));put(x,c,dx+6,dy-h.d.length+2)}
  this.spark.forEach(s=>R(s.c,this.dx+s.x,dy+10+s.y,s.l>.6?2:1,s.l>.6?2:1))},
sh(k,c){this.shc??={};return this.shc[k+c]??=shade(k,c)},
disc(c,cx,cy,r){this.x.fillStyle=c;for(let y=-r;y<=r;y+=.5){const w=Math.round(Math.sqrt(r*r-y*y)*2)/2;this.x.fillRect(Math.round((cx-w)*2)/2,Math.round((cy+y)*2)/2,w*2,.5)}},
cloud(cx,cy,i){const x=this.x,b=[[14,7,8],[26,6,11],[38,9,7],[4,11,5]];for(const[c,o]of[['#cfe6e2',1.5],['#ffffff',0]])for(let y=-6;y<13;y+=.5)for(const[a,h,q]of b){const v=y-h,rr=q*(1-(i%3)*.12);if(Math.abs(v)<rr&&y<12-o*0){const w=Math.round(Math.sqrt(rr*rr-v*v)*2)/2;x.fillStyle=c;if(!o&&y>10)continue;x.fillRect(Math.round((cx+a-w)*2)/2,Math.round((cy+y+o)*2)/2,w*2,.5)}}},
ship(sx,wy){const R=(c,a,b,w,h)=>{this.x.fillStyle=c;this.x.fillRect(sx+a,wy+b,w,h)};
  R('#4a2b1d',-24,-8,48,3);R('#7a4a2c',-22,-5,44,3);R('#5f3822',-19,-2,38,3);R('#4a2b1d',-15,1,30,2);R('#c98d4f',-24,-9,48,1);
  R('#23323f',-9,-31,18,23);R('#efe6cb',-8,-26,16,17);R('#cfc6ab',4,-26,4,17);[-9,-3,3].forEach(a=>{R('#23323f',a,-35,6,6);R('#efe6cb',a+1,-34,4,7)});R('#23323f',-2,-19,4,7);R('#23323f',-5,-23,2,2);R('#23323f',4,-23,2,2);
  R('#23323f',0,-54,1,20);const f=Math.round(Math.sin(this.t*4));for(let i=0;i<4;i++)for(let j=0;j<3;j++)R((i+j)%2?'#fbf6e6':'#ff6b5c',1+i*4,-54+j*3+(i>1?f:0),4,3)}
};

// Chess board on a small canvas, scaled up by CSS
const LIGHT='#efe6cb',DARK='#4c9a98';
class Board{
 constructor(cv){this.cv=cv;cv.width=cv.height=256;this.x=cv.getContext('2d');this.x.setTransform(2,0,0,2,0,0);this.x.imageSmoothingEnabled=false}
 set(fen,last){const[p,turn]=fen.split(' ');this.turn=turn;this.flip=turn=='b';this.sq={};p.split('/').forEach((r,y)=>{let f=0;for(const c of r)if(+c)f+=+c;else this.sq['abcdefgh'[f++]+(8-y)]=c});
  this.last=last?[last.slice(0,2),last.slice(2,4)]:[];this.sel=null;this.dots=[];this.arrows=[];this.heat=null;this.draw();return this}
 xy(s){let f=s.charCodeAt(0)-97,r=8-+s[1];if(this.flip){f=7-f;r=7-r}return[f*16,r*16]}
 at(px,py){let f=Math.floor(px*8),r=Math.floor(py*8);if(f<0||r<0||f>7||r>7)return null;if(this.flip){f=7-f;r=7-r}return'abcdefgh'[f]+(8-r)}
 push(u){const a=u.slice(0,2),b=u.slice(2,4),p=this.sq[a],q=this.sq;delete q[a];
  if(/p/i.test(p)&&a[0]!=b[0]&&!q[b])delete q[b[0]+a[1]];
  if(/k/i.test(p)&&Math.abs(a.charCodeAt(0)-b.charCodeAt(0))==2){const k=b[0]=='g';q[(k?'f':'d')+a[1]]=q[(k?'h':'a')+a[1]];delete q[(k?'h':'a')+a[1]]}
  q[b]=u[4]?(p=='P'?u[4].toUpperCase():u[4]):p;this.last=[a,b]}
 anim(u,done){const a=u.slice(0,2),b=u.slice(2,4),p=this.sq[a],[x0,y0]=this.xy(a),[x1,y1]=this.xy(b),t0=performance.now();this.busy=1;
  const f=n=>{const k=Math.min(1,(n-t0)/200);this.hide=a;this.draw();put(this.x,PIECE[p],x0+(x1-x0)*k,y0+(y1-y0)*k);if(k<1)requestAnimationFrame(f);else{this.hide=null;this.busy=0;this.push(u);this.draw();done&&done()}};requestAnimationFrame(f)}
 draw(){const x=this.x;for(let r=0;r<8;r++)for(let f=0;f<8;f++){x.fillStyle=(r+f)%2?DARK:LIGHT;x.fillRect(f*16,r*16,16,16)}
  const hl=(s,c)=>{const[a,b]=this.xy(s);x.fillStyle=c;x.fillRect(a,b,16,16)};
  if(this.heat)[...this.heat].forEach((t,i)=>{const s='abcdefgh'[i%8]+(Math.floor(i/8)+1);if(TIERS[t]&&t!='p')hl(s,TIERS[t=='c'?'x':t].c+(t=='g'?'ff':'b0'))});
  this.last.forEach(s=>hl(s,'rgba(255,205,80,.5)'));if(this.sel)hl(this.sel,'rgba(255,107,92,.6)');
  for(const s in this.sq)if(s!=this.hide){const[a,b]=this.xy(s);put(x,PIECE[this.sq[s]],a,b)}
  this.dots.forEach(s=>{const[a,b]=this.xy(s);x.fillStyle='#ff6b5c';if(this.sq[s]){for(const[i,j]of[[0,0],[12,0],[0,12],[12,12]])x.fillRect(a+i,b+j,4,4)}else{x.fillRect(a+6,b+6,4,4)}});
  this.arrows.forEach(([u,c])=>{const[a,b]=this.xy(u.slice(0,2)),[d,e]=this.xy(u.slice(2,4)),X=a+8,Y=b+8,U=d+8,V=e+8,n=Math.max(Math.abs(U-X),Math.abs(V-Y));for(const o of[1,0]){x.fillStyle=o?'#062a30':c;for(let i=0;i<=n;i+=1){const q=i/n;x.fillRect(Math.round(X+(U-X)*q)-1-o,Math.round(Y+(V-Y)*q)-1-o,3+2*o,3+2*o)}x.fillRect(U-4-o,V-4-o,8+2*o,8+2*o)}})}
}
