import {handler} from './engine/site.mjs';
import {repository,canUpload} from './storage.mjs';
import {vercelOwner} from './auth.mjs';
import {exercise} from './test-owner.mjs';
import assert from 'node:assert/strict';
async function verify(){
 const secret=crypto.randomUUID()+crypto.randomUUID();
 const req=(path,opts={})=>new Request('https://www.varahacraft.in/'+path,opts);
 const blobs=new Map();
 const store={
  del:async key=>blobs.delete(key),
  get:async key=>{const b=blobs.get(key);return b?{blob:b,stream:new Response(b.body).body,headers:new Headers()}:null},
  put:async(key,body,opt)=>{
   const previous=blobs.get(key);
   if(previous&&(!opt.allowOverwrite||opt.ifMatch!==previous.etag))throw new Error('precondition failed');
   if(opt.access!=='private')throw new Error('Not private');
   const b={body,etag:crypto.randomUUID(),size:body.length,pathname:key,uploadedAt:new Date()};
   blobs.set(key,b);return b;
  },
  list:async({prefix})=>({blobs:[...blobs.values()].filter(b=>b.pathname.startsWith(prefix))})
 };
 const origin='https://www.varahacraft.in';
 const auth=(r,key=secret)=>vercelOwner(r,store,key,origin);
 assert.equal((await auth(req('admin/'),'short')).status,503);
 await exercise(auth,secret);
 {
 // Exercise authenticated portfolio changes through the real owner and CMS handlers.
 const pass=crypto.randomUUID();
 const setup=await auth(req('admin/setup/',{method:'POST',headers:{origin},body:new URLSearchParams({username:'cms.test',password:pass,confirm:pass,key:secret})}));
 assert.equal(setup.status,303);
 const session=setup.headers.get('set-cookie').split(';')[0];
 const cms=async(action,input)=>{
  const r=req('api/cms/'+action+'/',{headers:{cookie:session,origin,'sec-fetch-site':'same-origin','x-studio-editor':'1','content-type':'application/json'},...(input?{method:'POST',body:JSON.stringify(input)}:{})});
  const access=await auth(r);
  assert.equal(access,true);
  const res=await handler(r,repository(store,()=>access));
  assert.equal(res.status,200);
  return res.json();
 };
 const old=await cms('state');
 const id=old.state.projects[1].id;
 await cms('remove-project',{id,status:'draft',revision:old.revision});
 const reloaded=await cms('state');
 assert(!reloaded.state.projects.some(p=>p.id===id));
 assert.equal((await handler(req('work/'+id+'/'),repository(store,()=>false))).status,200);
 await cms('save',{state:reloaded.state,revision:reloaded.revision,status:'published'});
 assert.equal((await handler(req('work/'+id+'/'),repository(store,()=>false))).status,404);
 const now=await cms('state');
 await cms('remove-project',{id:now.state.projects[0].id,status:'published',revision:now.revision});
 assert.equal((await cms('state')).state.projects.length,old.state.projects.length-2);
 console.log('Signed-in Vercel editor saved, reloaded and published changes on simulated private Blob storage.');
 blobs.clear();
 }
 const storage=()=>repository(store,()=>true);
 const first=storage(),stale=storage();
 assert.equal(await first.latest(true),null);assert.equal(await stale.latest(false),null);
 const v={revision:1,status:'draft',written_at:new Date().toISOString(),document:'one'};
 assert(await first.save(v));assert(!(await stale.save(v)));
 assert.equal(await storage().latest(true),null);
 assert.equal((await storage().latest(false)).document,'one');
 assert(await storage().save({...v,revision:2,status:'published',document:'two'}));
 assert(await storage().save({...v,revision:3,document:'draft three'}));
 assert.equal((await storage().latest(true)).document,'two');
 assert.equal((await storage().latest(false)).document,'draft three');
 assert.equal((await storage().version(1)).document,'one');
 assert.equal((await storage().history()).length,3);
 blobs.clear();
 const legacy='site/history/legacy.json';
 const live={...v,status:'published'};
 await store.put(legacy,JSON.stringify(live),{access:'private'});
 const original=JSON.stringify({head:live,live,history:[{revision:1,path:legacy}]});
 await store.put('site/manifest-v1.json',original,{access:'private'});
 delete blobs.get('site/manifest-v1.json').etag;
 const a=storage(),b=storage();
 await Promise.all([a.latest(false),b.latest(false)]);
 const results=await Promise.all([a.save({...v,revision:2}),b.save({...v,revision:2,document:'other'})]);
 assert.equal(results.filter(Boolean).length,1);
 assert.deepEqual(await storage().version(1),live);
 assert.deepEqual(await storage().latest(true),live);
 assert.equal((await storage().latest(false)).revision,2);
 const broken=repository({...store,put:async()=>{throw Error('precondition failed')}},()=>true);
 await assert.rejects(broken.save({...v,revision:3}),/precondition/);
 assert(await storage().save({...live,revision:3,document:'published changes'}));
 assert.equal((await storage().latest(true)).document,'published changes');
 assert.equal(blobs.get('site/manifest-v1.json').body,original);
 console.log('Legacy migration, simultaneous saves, storage failure and publication passed.');
 const key=crypto.randomUUID()+'-Example.mp4';
 await assert.rejects(canUpload('site/manifest-v1.json'));
 assert((await canUpload('media/'+key)).allowedContentTypes.includes('video/mp4'));
 const legacyKey='media/'+crypto.randomUUID()+'_old_media.filename.jpg';
 assert((await canUpload(legacyKey)).allowedContentTypes.includes('image/jpeg'));
 assert((await canUpload('/'+legacyKey)).allowedContentTypes.includes('image/jpeg'));
 assert((await canUpload(legacyKey.replace('/','%2F'))).allowedContentTypes.includes('image/jpeg'));
 await assert.rejects(canUpload('media/../private.jpg'));
 await storage().upload({key,mime:'video/mp4'},'video');
 assert.equal((await storage().assets())[0].key,key);
 const media=await storage().file(key,req('media/'+key));assert.equal(await media.text(),'video');
const form=async(path,body,token='',method='POST',auth=true)=>handler(req('api/'+path,{method,body,headers:{'x-vc-form':'1','x-vc-upload':token,'content-length':String(body?.length||0)}}),repository(store,()=>auth));
 const body={name:'Example',company:'Sample',reply:'test@example.com',phone:'+91 0000000000',summary:'Bengaluru 6x5',service:'Exhibition',share:false,journey:['/studio/'],files:[{name:'image.png',size:8},{name:'plan.pdf',size:5*1024*1024+4}]};
 const request=await form('enquiries/start/',JSON.stringify(body));
 assert.equal(request.status,200);
 const {id,token,chunk}=await request.json();
 const parts=[Buffer.from([137,80,78,71,13,10,26,10]),Buffer.alloc(body.files[1].size)];
 parts[1].write('%PDF-1.7');
 assert.equal((await form('enquiries/finish/?id='+id,'',token)).status,409);
 for(let i=0;i<parts.length;i++){
  for(let j=0;j<parts[i].length;j+=chunk){
   const uploaded=await form(`enquiries/part/?id=${id}&file=${i}&part=${j/chunk}`,parts[i].subarray(j,j+chunk),token,'PUT');
   assert.equal(uploaded.status,200);
  }
 }
 const ack=await form('enquiries/finish/?id='+id,'',token);
 assert.equal((await ack.json()).done,true);
 const list=await (await form('cms/inbox/',undefined,'','GET')).json();
 assert.equal(list[0].phone,body.phone);assert.equal(list[0].reply,body.reply);
 assert.equal(list.length,1);assert(!list[0].token);assert.deepEqual(list[0].journey,[]);
 for(const name of ['inbox','stats','attachment'])assert.equal((await form('cms/'+name+'/',undefined,'','GET',false)).status,403);
 const file=await form('cms/attachment/?id='+id+'&file=1',undefined,'','GET');
 assert(Buffer.from(await file.arrayBuffer()).equals(parts[1]));
 for(const type of ['view','whatsapp'])await form('visit/',JSON.stringify({path:'/exhibitions/bengaluru/',type,entry:true,source:'Google'}));
 const stats=await (await form('cms/stats/',undefined,'','GET')).json();
 assert.equal(stats.events.length,4);
 assert.equal((await form('enquiries/start/',JSON.stringify({...body,files:Array(9).fill(body.files[0])}))).status,400);
 assert.equal((await form('enquiries/start/',JSON.stringify({...body,files:Array(6).fill(body.files[1])}))).status,413);
 console.log('Inbox access, consent, size limits, aggregate counts and private multi-part attachment downloads passed.');
 console.log("Owner sign-in, sign-out, session validation, version conflicts, private storage adapter and media paths passed using a simulated store.");
}
await verify();
