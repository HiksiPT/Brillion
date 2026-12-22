// The game's side of its own server (see server/). Server.start() gives null when the page isn't being served by one.
const Server=(()=>{
  let user=null,on=null;
  async function call(path,data){let r;try{r=await fetch('/api/'+path,data===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)})}catch{throw Object.assign(Error('offline'),{say:'The server can’t be reached. Check your connection and try again.'})}
    let j=null;try{j=await r.json()}catch{}if(!r.ok||!j){if(r.status==401)user=null;throw Object.assign(Error('refused '+r.status),{status:r.status,say:j?.say||'Something went wrong. Try again.'})}return j}
  const start=()=>on??=(async()=>{if(window.claude?.use||!/^https?:$/.test(location.protocol))return null;try{const r=await call('me');if(r.brillion!=1)return null;
    // Logging in needs a secure page
    if(!isSecureContext){location.replace(location.href.replace(/^http:/,'https:'));return null}user=r.user;return api}catch{return null}})();
  // The password never leaves this page. A slow one-way function turns it into a key, and only the key is sent
  async function key(name,pass){const e=new TextEncoder(),k=await crypto.subtle.importKey('raw',e.encode(pass.normalize('NFKC')),'PBKDF2',false,['deriveBits']);
    return Array.from(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:e.encode('brillion|'+name.toLowerCase())},k,256)),b=>b.toString(16).padStart(2,'0')).join('')}
  const enter=async(path,name,pass,more={})=>{const r=await call(path,{name,key:await key(name,pass),...more});user=r.user;return r};
  // A live room: the same me(), all(), set() and leave() as the other kinds in net.js. It reconnects by itself and keeps its seat
  function room(name){const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''),them=new Map();let ws=null,me=null,mine={},off=false,wait=500,heard=0;
    const send=set=>{if(ws?.readyState==1&&me)ws.send(JSON.stringify({set}))},merge=(p,set)=>{const o={...them.get(p),...set};for(const k in o)if(o[k]===null)delete o[k];them.set(p,o)};
    function dial(){if(off)return;const w=ws=new WebSocket(`${location.origin.replace('http','ws')}/api/room/${name}?key=${id}`);heard=Date.now();
      w.onmessage=e=>{if(w!=ws)return;heard=Date.now();if(e.data=='pong')return;const m=JSON.parse(e.data);
        if(m.me){me=m.me;wait=500;them.clear();for(const[p,o]of m.all)them.set(p,o);send(mine)}else if(m.again)send(mine);else if(m.bye)them.delete(m.peer);else if(m.peer)merge(m.peer,m.set)};
      w.onclose=()=>{if(w!=ws||off)return;setTimeout(dial,wait);wait=Math.min(8000,wait*2)}}
    const beat=setInterval(()=>{if(ws?.readyState==1)ws.send('ping');if(Date.now()-heard>45000){const w=ws;ws=null;w?.close();dial()}},20000);dial();
    return{me:()=>me,all:()=>me?[{peer:me,presence:mine},...[...them].map(([peer,presence])=>({peer,presence}))]:[],set:async p=>{mine={...mine,...p};for(const k in mine)if(mine[k]===null)delete mine[k];send(p)},leave(){off=true;clearInterval(beat);ws?.close(1000)}}}
  const api={call,enter,room,user:()=>user,
    signup:(n,p)=>enter('signup',n,p),login:(n,p)=>enter('login',n,p),reset:(n,p,code)=>enter('reset',n,p,{code}),
    logout:async()=>{await call('logout',{});user=null},remove:async p=>{await call('delete',{key:await key(user.name,p)});user=null}};
  return{start}
})();
