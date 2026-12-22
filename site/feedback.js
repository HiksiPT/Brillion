// The feedback form. If a message can't be saved, the form keeps the text and points to GitHub.
{
const{$}=window.G,KINDS={idea:'Idea',bug:'Something’s broken',wrong:'Wrong question or answer',other:'Other'},MAX=1000,KEEP=30;
const stop=t=>{throw Object.assign(Error(t),{say:t})};
async function own(c){const ref=c.db.doc('feedback/'+c.id);let s=await ref.get();if(s.metadata.fromCache){await new Promise(r=>setTimeout(r,1500));s=await ref.get();if(s.metadata.fromCache)throw Error('unconfirmed')}
  const items=s.exists&&Array.isArray(s.data().items)?JSON.parse(JSON.stringify(s.data().items)):[];return{ref,items}}
async function send(k,t){const s=await Net.server();if(s)return s.call('feedback',{k,t});const c=await Net.within(Net.cloud(),12000);if(!c?.id)throw Error('signed out');const{ref,items}=await own(c);if(items.length>=KEEP)stop('You have 30 messages waiting to be read. Please use GitHub for more.');
  items.push({k,t,at:Date.now()});await ref.set({items})}
const dlg=$('#feedback'),txt=$('#fbtext'),msg=$('#fbmsg');let busy=false;
const count=()=>$('#fbleft').textContent=`${txt.value.length} / ${MAX}`;
txt.maxLength=MAX;txt.oninput=()=>{count();msg.textContent='';$('#fbgit').hidden=true};
document.querySelectorAll('.fbopen').forEach(b=>b.onclick=()=>{msg.textContent='';$('#fbgit').hidden=true;count();dlg.showModal();txt.focus()});
$('#fbform').onsubmit=async e=>{e.preventDefault();if(busy)return;const t=txt.value.trim();if(!t){msg.textContent='Write something first.';return txt.focus()}
  busy=$('#fbsend').disabled=true;msg.textContent='Sending…';
  try{await send($('#fbkind').value,t);txt.value='';count();msg.textContent='Sent. Thank you!'}
  catch(x){msg.textContent=x.say&&x.status!=500?x.say:'Your message couldn’t be sent from here. You can post it on GitHub instead, where it will be public.';$('#fbgit').hidden=false}
  busy=$('#fbsend').disabled=false};
}
