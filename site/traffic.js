// Counts visits and which modes are played.
const Traffic=(()=>{
  const KEEP=120,SEEN='brillion-seen';
  let day=0,want={},timer=0,busy=false;
  const num=x=>Math.max(0,Math.min(9999,Math.floor(+x)||0));
  // Add up what happened, then write once
  const hit=k=>{want[k]=(want[k]||0)+1;clearTimeout(timer);timer=setTimeout(flush,1500)};
  async function flush(){if(busy)return;busy=true;const add=want;want={};
    try{const v=await Net.server();if(v){await v.call('hit',{day,add});return}
      const c=await Net.cloud();if(!c?.id)return;const ref=c.db.doc('traffic/'+c.id);let s=await ref.get();if(s.metadata.fromCache){await new Promise(r=>setTimeout(r,1500));s=await ref.get();if(s.metadata.fromCache)return}
      const d=s.exists?JSON.parse(JSON.stringify(s.data())):{first:day},k='d'+day,t=d[k]||={};for(const x in add)t[x]=num(t[x])+add[x];
      for(const x in d)if(/^d\d+$/.test(x)&&+x.slice(1)<=day-KEEP)delete d[x];await ref.set(d)}
    catch{}finally{busy=false;if(Object.keys(want).length)hit.again=setTimeout(flush,1500)}}
  // A visit is opening the page after at least 30 minutes away
  function visit(d){day=d;let last=0;try{last=+localStorage.getItem(SEEN)||0;localStorage.setItem(SEEN,Date.now())}catch{}if(Date.now()-last>18e5)hit('v');
    addEventListener('visibilitychange',()=>{try{localStorage.setItem(SEEN,Date.now())}catch{}})}
  // On a Brillion server everyone is counted, so an open page also says it's still here every two minutes
  Net.server().then(s=>s&&setInterval(()=>{if(!document.hidden)s.call('hit',{day,add:{}}).catch(()=>{})},12e4));
  return{hit,visit}
})();
