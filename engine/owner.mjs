
import {reply,bad} from './site.mjs';

const life=1800;
const cookieName='__Host-vc-login';
const nonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
export async function digest(value){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
 return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
}
function cookie(value,seconds){
 return cookieName+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+seconds;
}
const input=new TextEncoder();
const noAuth=()=>bad('Please sign in again.',403);
const redirect=(value,seconds,to='/admin/')=>new Response(null,{status:303,headers:{'Cache-Control':'private, no-store','Set-Cookie':cookie(value,seconds),Location:to}});
function page(mode,hosted,status=200,error=''){
 const setup=mode==='setup'||mode==='reset',login=mode==='login';
 const headline={login:'Sign in',setup:'Create admin login',reset:'Reset admin login',owner:'Verify ownership',other:'Switch account'}[mode];
 const hint={login:'Use your VarahaCraft login ID and password.',setup:'Choose your private login ID and a password of 15 to 128 characters.',reset:'Choose a new login ID and password. All previous sessions will end.',owner:'Verify the registered studio owner to set up or reset your login.',other:'Use the ChatGPT account registered to this studio.'}[mode];
 const ownerLink=mode==='other'?'/signout-with-chatgpt?return_to=%2Fadmin%2Fsetup%2F':'/signin-with-chatgpt?return_to=%2Fadmin%2Fsetup%2F';
 const content=setup||login?`<form method="post" action="/admin/${login?'login':'setup'}/" autocomplete="on">
 ${setup&&!hosted?'<label class="field">Private recovery key<input type="password" name="key" autocomplete="off" required maxlength="128"></label>':''}
 <label class="field">Login ID<input name="username" required autocomplete="username" autocapitalize="none" spellcheck="false" minlength="4" maxlength="80" placeholder="Your login ID"></label>
 <label class="field">${login?'Password':'New password'}<input type="password" name="password" required autocomplete="${login?'current-password':'new-password'}" maxlength="128" ${login?'':'minlength="15"'}></label>
 ${setup?'<label class="field">Confirm password<input type="password" name="confirm" minlength="15" maxlength="128" autocomplete="new-password" required></label>':''}
 <button class="primary" type="submit">${login?'Sign in':mode==='reset'?'Save new login':'Create login'}</button></form>`:
 `<a class="button primary" target="_top" href="${ownerLink}">${mode==='other'?'Switch ChatGPT account':'Continue with ChatGPT'}</a>`;
 return reply(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${headline} | VarahaCraft</title><link rel="stylesheet" href="/admin.css"><link rel="stylesheet" href="/owner.css?v=8"></head>
 <body class="owner"><main><a href="/" class="logo"><img src="/assets/logo.png" alt="VarahaCraft"></a>
 <div class="lock"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/></svg>Website editor</div>
 <h1>${headline}</h1><p id="intro">${hint}</p>${error?'<p role="alert" class="error">'+error+'</p>':''}${content}
 ${login?'<a class="leave" href="/admin/setup/">First login or forgot password?</a>':'<a class="leave" href="/admin/">Back to sign in</a>'}</main></body></html>`,'text/html',status,true);
}
async function derive(password,salt,rounds){
 let material=input.encode(password);
 for(let i=0;i<rounds;i++){
  const key=await crypto.subtle.importKey('raw',material,'PBKDF2',false,['deriveBits']);
  material=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000/rounds,salt:input.encode(salt+'-'+i)},key,256);
 }
 return crypto.subtle.importKey('raw',material,{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
async function makeRecord(id,password){
 const salt=nonce();
 let key,rounds=1;
 try{key=await derive(password,salt,rounds)}
 catch(error){
  // Some Worker runtimes cap each PBKDF2 call at 100,000 iterations.
  if(!/iteration|100000|100,000/i.test(error.message))throw error;
  rounds=6;key=await derive(password,salt,rounds);
 }
 const tag=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,input.encode('studio:'+id))));
 return {tag,salt,rounds,revision:nonce()};
}
async function matches(record,id,password){
 const key=await derive(password,record.salt,record.rounds);
 return crypto.subtle.verify('HMAC',key,Uint8Array.from(record.tag),input.encode('studio:'+id));
}
async function fields(req){
 if(req.headers.get('content-type')?.split(';')[0]!=='application/x-www-form-urlencoded'||!req.body)return null;
 const reader=req.body.getReader(),decoder=new TextDecoder();let total=0,body='';
 try{
  for(;;){
   const {value,done}=await reader.read();if(done)break;
   if((total+=value.length)>4096){await reader.cancel();return null}
   body+=decoder.decode(value,{stream:true});
  }
  return new URLSearchParams(body+decoder.decode());
 }finally{reader.releaseLock()}
}
export async function ownerAccess(req,{store,origin,identity,verifyKey,epoch='initial',limit}){
 const url=new URL(req.url),path=url.pathname.replace(/\/+$/,'');
 const home=['/admin','/admin.html'].includes(path);
 const isGET=req.method==='GET'||req.method==='HEAD';
 const hosted=!verifyKey,setup=path==='/admin/setup';
 if(!origin||!origin.startsWith('https://')||new URL(origin).origin!==origin||
   (req.headers.get('host')||url.host)!==new URL(origin).host)return bad('Open the editor on the configured domain.',403);
 if(!isGET&&(req.headers.get('origin')!==origin||!['same-origin',null].includes(req.headers.get('sec-fetch-site'))))return noAuth();
 const token=req.headers.get('cookie')?.split(/;\s*/).find(v=>v.startsWith(cookieName+'='))?.slice(cookieName.length+1);
 const ref=token&&/^[a-f0-9]{64}$/.test(token)?'login-'+await digest(token):null;
 if(path==='/admin/logout'&&req.method==='POST'){
  if(ref)await store.remove(ref);
  return redirect('',0,hosted&&identity?'/signout-with-chatgpt?return_to=%2Fadmin%2F':'/admin/');
 }
 if(setup&&hosted&&!identity)return isGET?page(identity===false?'other':'owner',true,identity===false?403:200):noAuth();
 if(home&&isGET&&!ref)return page('login',hosted);
 const signing=path==='/admin/login';
 if(!setup&&!signing&&!ref)return noAuth();
 const recordKey='password-'+await digest(origin);
 const record=await store.get(recordKey);
 const scope=async revision=>digest(JSON.stringify([origin,hosted?'hosted':identity,epoch,revision]));
 if(!signing&&!setup){
  if(record&&ref&&(await store.get(ref))?.scope===await scope(record.revision))return true;
  return home&&isGET?page('login',hosted):noAuth();
 }
 const mode=setup?(record?'reset':'setup'):'login';
 if(isGET)return page(mode,hosted);
 if(req.method!=='POST')return noAuth();
 const form=await fields(req);
 if(!form)return noAuth();
 if(!await limit(setup?'recovery':'login'))return page(mode,hosted,429,'Too many attempts. Please wait 15 minutes.');
 const id=(form.get('username')||'').trim().toLowerCase();
 const password=(form.get('password')||'').normalize('NFC');
 let active=record;
 if(setup){
  if(!hosted&&!await verifyKey(form.get('key')))return page(mode,hosted,403,'Recovery key not accepted.');
  if(!/^[a-z0-9._@+-]{4,80}$/.test(id))return page(mode,hosted,400,'Use 4 to 80 letters, numbers or . _ @ + - in your login ID.');
  if([...password].length<15||password.length>128||new Set(password).size<5||password.toLowerCase()===id)return page(mode,hosted,400,'Choose a unique password of 15 to 128 characters.');
  if(password!==form.get('confirm')?.normalize('NFC'))return page(mode,hosted,400,'The passwords do not match.');
  active=await makeRecord(id,password);
  const saved=record?await store.replace(recordKey,record,active):await store.create(recordKey,active,0);
  if(!saved)return page(mode,hosted,409,'The login changed. Reload and try again.');
 }else if(!record||password.length>128||!await matches(record,id,password)){
  return page('login',hosted,401,'Login ID or password not accepted. For first use, choose the setup link below.');
 }
 if(ref)await store.remove(ref);
 const fresh=nonce();
 if(!await store.create('login-'+await digest(fresh),{scope:await scope(active.revision)},Date.now()+life*1000))return noAuth();
 return redirect(fresh,life);
}
