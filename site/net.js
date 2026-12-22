// Everything that leaves the page: who is signed in, cloud saves, and live rooms for Zugzwang.
// On claude.ai these use the page's own services, and on a Brillion server they use that (server.js).
// Anywhere else, sign-in is unavailable and rooms only link tabs of one browser.
const Net=(()=>{
  const memo={},use=n=>memo[n]??=(async()=>window.claude?.use?await claude.use(n):null)().catch(()=>null);
  const within=(p,ms,or=null)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(or),ms))]);
  let who=null;
  const cloud=()=>who??=(async()=>{const[db,user]=await Promise.all([use('db'),use('user')]);return db&&{db,id:user?await user.id():null}})();
  const me=async()=>{const s=await Server.start();if(s){const u=s.user();return u&&{id:u.id,name:u.name}}const u=await use('user');return u?await u.me():null};
  // ----- private saves: data/users/<id>/<doc>, readable only by that person
  const chain={};
  const put=async(name,data)=>{const s=await Server.start();if(s)return chain[name]=(chain[name]||Promise.resolve()).catch(()=>{}).then(()=>s.call('save',{name,data}));const c=await cloud();if(!c?.id)throw Error('signed out');return chain[name]=(chain[name]||Promise.resolve()).catch(()=>{}).then(()=>c.db.doc(`data/users/${c.id}/${name}`).set(data))};
  const all=async()=>{const v=await Server.start();if(v)return v.call('saves');const c=await cloud();if(!c?.id)throw Error('signed out');const q=c.db.collection('data/users/'+c.id).limit(1000);let s=await q.get();
    if(s.metadata?.fromCache){await new Promise(r=>setTimeout(r,1500));s=await q.get();if(s.metadata?.fromCache)throw Error('unconfirmed')}
    return Object.fromEntries(s.docs.map(d=>[d.id,JSON.parse(JSON.stringify(d.data()))]))};
  // ----- rooms. Both kinds offer me(), all(), set(patch) and leave(). all() lists {peer, presence}
  const wrap=r=>({me:()=>r.peers().find(p=>p.sameTab)?.peer,all:()=>r.peers().filter(p=>p.kind!='agent'),set:p=>r.presence(p).catch(()=>{}),leave:()=>r.leave?.().catch(()=>{})});
  const local=name=>{const id='t'+Math.random().toString(36).slice(2,12),seen=new Map(),ch=new BroadcastChannel('brillion-'+name);let mine={},off=false;
    const say=()=>off||ch.postMessage({peer:id,presence:mine});ch.onmessage=e=>{const m=e.data;if(m.bye)return seen.delete(m.peer);const fresh=!seen.has(m.peer);seen.set(m.peer,{peer:m.peer,presence:m.presence||{},at:Date.now()});if(fresh)say()};
    const beat=setInterval(()=>{say();for(const[k,v]of seen)if(Date.now()-v.at>4500)seen.delete(k)},1000);say();
    const leave=()=>{if(off)return;ch.postMessage({peer:id,bye:1});off=true;clearInterval(beat);ch.close()};addEventListener('pagehide',leave);
    return{me:()=>id,all:()=>[{peer:id,presence:mine},...seen.values()],set:async p=>{mine={...mine,...p};for(const k in mine)if(mine[k]===null)delete mine[k];say()},leave}};
  let mode=null;
  const live=()=>mode??=(async()=>{const s=await Server.start();if(s)return{online:true,lobby:()=>s.room('lobby'),join:async n=>s.room(n)};
    const r=await within(use('room'),8000);
    if(r)try{const t=await r.join('hello');t.leave();return{online:true,lobby:()=>wrap(r),join:async n=>wrap(await r.join(n))}}catch{}
    return{online:false,lobby:()=>local('lobby'),join:async n=>local(n)}})();
  return{cloud,server:Server.start,me,put,all,live,within}
})();
