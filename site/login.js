// Sign-in forms for a Brillion server: log in, create an account, or use a recovery code
window.Login=(()=>{
const el=window.G.el;
const field=(label,o)=>{const i=el('input'),l=el('label','',label);i.id='lg'+o.name;l.htmlFor=i.id;Object.assign(i,{autocapitalize:'none',spellcheck:false,required:true},o);return[l,i]};
const showCode=(box,code,done)=>{const c=el('p','code',code),cp=el('button','','Copy code'),ok=el('button','big','I’ve saved it'),r=el('div','row');cp.onclick=async()=>{try{await navigator.clipboard.writeText(code);cp.textContent='Copied'}catch{cp.textContent='Select it to copy'}};ok.onclick=done;r.append(ok,cp);
  box.replaceChildren(el('h3','','Save your recovery code'),el('p','','This code is the only way back in if you forget your password. It won’t be shown again.'),c,r)};
// box is where the form goes; done() runs once someone is signed in
function form(srv,box,done,mode='login'){
  const T={login:['Log in','Log in to keep your dives, hats and records on every device.'],signup:['Create account','Pick a username and password. There’s no email to give.'],reset:['Set new password','Enter your recovery code and a new password. This signs out your other devices.']}[mode];
  const f=el('form','login'),name=field('Username',{name:'username',autocomplete:'username',maxLength:16,minLength:3,pattern:'[A-Za-z0-9_]+',title:'Letters, numbers and underscores'}),code=field('Recovery code',{name:'code',autocomplete:'off'}),
    pass=field(mode=='reset'?'New password':'Password',{name:'password',type:'password',autocomplete:mode=='login'?'current-password':'new-password',minLength:mode=='login'?1:8,maxLength:200}),msg=el('p'),go=el('button','big',T[0]),row=el('div','row'),alt=el('div','row');msg.setAttribute('role','status');
  f.append(el('p','',T[1]),...name,...(mode=='reset'?code:[]),...pass);if(mode!='login')f.append(el('p','small','At least 8 characters.'));f.append(msg,row);row.append(go);
  const sw=(t,m)=>{const b=el('button','',t);b.type='button';b.onclick=()=>form(srv,box,done,m);alt.append(b)};if(mode!='signup')sw('Create account','signup');if(mode!='login')sw('Log in instead','login');if(mode!='reset')sw('Forgot password','reset');f.append(alt);
  f.onsubmit=async e=>{e.preventDefault();if(go.disabled)return;go.disabled=true;msg.textContent='One moment…';try{const n=name[1].value,p=pass[1].value,r=await(mode=='login'?srv.login(n,p):mode=='signup'?srv.signup(n,p):srv.reset(n,p,code[1].value));if(r.code)showCode(box,r.code,done);else done()}catch(x){msg.textContent=x.say||'Something went wrong. Try again.';go.disabled=false}};
  box.replaceChildren(f);name[1].focus()}
// Deleting an account asks for the password again
function remove(srv,box,done,back){const f=el('form','login'),pass=field('Password',{name:'password',type:'password',autocomplete:'current-password'}),msg=el('p'),row=el('div','row'),go=el('button','big','Delete account'),no=el('button','','Keep it');msg.setAttribute('role','status');no.type='button';no.onclick=back;row.append(go,no);
  f.append(el('h3','','Delete your account?'),el('p','','This removes your account, your saved dives and your scores on the graph for good. This device’s copy goes too.'),...pass,msg,row);
  f.onsubmit=async e=>{e.preventDefault();go.disabled=true;msg.textContent='One moment…';try{await srv.remove(pass[1].value);done()}catch(x){msg.textContent=x.say||'Something went wrong. Try again.';go.disabled=false}};box.replaceChildren(f);pass[1].focus()}
return{form,remove}
})();
