// Turns what the player typed into an answer from the prompt's list.
const TIERS={p:{n:'Plankton',v:10,c:'#a9bcc0',e:'⬜'},c:{n:'Too Clever',v:15,c:'#3ff0df',e:'🩵'},s:{n:'Schooler',v:30,c:'#6fc3ff',e:'🟦'},r:{n:'Rare',v:60,c:'#8ee07a',e:'🟩'},d:{n:'Deep Cut',v:85,c:'#d79bff',e:'🟪'},g:{n:'One in a Brillion',v:100,c:'#3ff0df',e:'💎'},x:{n:'No answer',v:0,c:'#ff7d73',e:'⬛'}};
const norm=s=>s.replace(/[øØ]/g,'o').replace(/ß/g,'ss').normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[-–/]/g,' ').replace(/&/g,' and ').replace(/[^a-z0-9 ]/g,'').replace(/\bdefence\b/g,'defense').replace(/\bmanoeuvre\b/g,'maneuver').replace(/\bsaint\b/g,'st').replace(/\s+/g,' ').trim();
const NOISE=new Set(['the','a','an','of','in']);
function parsePrompt(p){if(p.list)return p;const strip=new Set(p.strip.split(' ').filter(Boolean));p.stripSet=strip;p.list=[];p.keys=new Map();p.soft=new Map();
  const add=(m,k,a)=>{if(!k)return;const o=m.get(k);if(!o||TIERS[a.t].v<TIERS[o.t].v)m.set(k,a)};
  for(const t in p.t)for(const it of p.t[t].split('; ')){const al=it.split('='),a={n:al[0],t};p.list.push(a);
    for(const s of al){const w=norm(s).split(' ');add(p.keys,w.join(''),a);const c=w.filter(x=>!strip.has(x)&&!NOISE.has(x)).join('');add(p.soft,c,a);
      // people can be named by surname alone
      if((p.people||/^(champ|wchamp|gm|loser|hall)$/.test(p.id))&&w.length>1)add(p.soft,w.slice(1).join(''),a),add(p.soft,w.at(-1),a)}}
  return p}
function lev(a,b,max){if(Math.abs(a.length-b.length)>max)return 99;let v=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const n=[i];let lo=i;for(let j=1;j<=b.length;j++){n[j]=Math.min(v[j]+1,n[j-1]+1,v[j-1]+(a[i-1]!=b[j-1]));if(n[j]<lo)lo=n[j]}if(lo>max)return 99;v=n}return v[b.length]}
const budget=n=>n<5?0:n<8?1:n<12?2:3;
function match(p,text){parsePrompt(p);const w=norm(text).split(' ').filter(Boolean);if(!w.length)return null;
  const full=w.join(''),soft=w.filter(x=>!p.stripSet.has(x)&&!NOISE.has(x)).join(''),de=s=>s.length>4?s.replace(/s$/,''):s;
  let a=p.keys.get(full)||p.soft.get(soft)||(soft&&p.keys.get(soft));if(a)return{a,exact:true};
  let best=null;const go=(m,k)=>{if(!k)return;const b=budget(k.length);for(const[key,x]of m){const d=de(key)==de(k)?0:b?lev(k,key,b):99;if(d>b)continue;if(!best||d<best.d||d==best.d&&TIERS[x.t].v<TIERS[best.a.t].v)best={a:x,d}}};
  go(p.keys,full);go(p.soft,soft);return best&&{a:best.a,exact:best.d==0}}
