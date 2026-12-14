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
 const key=crypto.randomUUID()+'-Example.mp4';
 await assert.rejects(canUpload('site/manifest-v1.json'));
 assert((await canUpload('media/'+key)).allowedContentTypes.includes('video/mp4'));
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
