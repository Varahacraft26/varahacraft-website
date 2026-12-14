import {dateKey} from './engine/visitors.mjs';
const mediaTypes={mp4:'video/mp4',webm:'video/webm',png:'image/png',jpg:'image/jpeg',webp:'image/webp',gif:'image/gif',avif:'image/avif'};
const mediaPath=/^media\/[a-zA-Z0-9-]{12,110}\.(?:mp4|webm|png|jpg|webp|gif|avif)$/;
const storeOpts={access:'private',useCache:false};
const canUpload=async path=>{
 if(!mediaPath.test(path))throw Error('Choose a supported file.');
 return {addRandomSuffix:false,allowOverwrite:false,maximumSizeInBytes:64*1024*1024,allowedContentTypes:[mediaTypes[path.split('.').pop()]]};
};
function repository(store,auth){
 const manifest="site/manifest-v1.json";
 const privateJSON={access:'private',contentType:'application/json',addRandomSuffix:false};
 async function getJSON(path){
  const result=await store.get(path,storeOpts);
  if(!result)return null;
  return {value:await new Response(result.stream).json(),tag:result.blob.etag};
 }
async function listAll(prefix){
 let cursor;const names=[];
 do{const page=await store.list({prefix,limit:1000,cursor});
 names.push(...page.blobs.map(v=>v.pathname));cursor=page.hasMore?page.cursor:undefined;
 }while(cursor);
 return names.sort();
}
async function saveOnce(path,data,opts={}){
 try{await store.put(path,data,{access:'private',addRandomSuffix:false,allowOverwrite:false,...opts});return true}
 catch(e){if(/already exists|precondition/i.test(e.message))return false;throw e}
}
const readOne=async path=>(await getJSON(path))?.value;
const pending=id=>'brief-pending/'+id+'.json',complete=id=>'brief-inbox/'+id+'.json';
const intake={
 async openBrief(record,visitor){
  const prefix='limits/'+visitor+'/';
  if((await store.list({prefix,limit:12})).blobs.length>=12)return false;
  await saveOnce(prefix+record.id,'1',{ttlDays:1});
  return saveOnce(pending(record.id),JSON.stringify(record),{...privateJSON,ttlDays:1});
 },
 async brief(id){return (await readOne(complete(id)))||(await readOne(pending(id)))},
 async putPart(key,bytes){await saveOnce('brief-staging/'+key,bytes,{contentType:'application/octet-stream',ttlDays:1})},
 async parts(id){return (await listAll('brief-staging/'+id+'/')).map(k=>k.slice('brief-staging/'.length))},
 async finishBrief(record){
  const names=await intake.parts(record.id);
  for(const name of names){
   const staged=await store.get('brief-staging/'+name,storeOpts);
   if(!staged)throw Error('Missing staged part');
   await saveOnce('brief-files/'+name,await new Response(staged.stream).arrayBuffer(),{contentType:'application/octet-stream'});
  }
  if(await saveOnce(complete(record.id),JSON.stringify(record),privateJSON)){
   await intake.countVisits(dateKey(record.sent),[['enquiries','form']]).catch(()=>{});
  }
 },
 async readPart(key){
  const file=await store.get('brief-files/'+key,storeOpts);
  if(!file)return null;
  return new Response(file.stream).arrayBuffer();
 },
 async inbox(before){
  const keys=(await listAll('brief-inbox/')).filter(k=>!before||k>complete(before)).slice(0,25);
  return (await Promise.all(keys.map(readOne))).filter(Boolean);
 },
 async countVisits(day,rows){
  const path='traffic/'+day+'.json';
  for(let attempt=0;attempt<6;attempt++){
   const prior=await getJSON(path);
   const data=prior?.value||{};
   for(const [metric,category] of rows){
    const k=metric+'|'+category;
    data[k]=(data[k]||0)+1;
   }
   try{
    await store.put(path,JSON.stringify(data),{...privateJSON,...(prior?{ifMatch:prior.tag,allowOverwrite:true}:{allowOverwrite:false})});return;
   }catch(e){
    if(e.name!=='BlobPreconditionFailedError'&&!/precondition|already exists/i.test(e.message))throw e;
    await new Promise(r=>setTimeout(r,20+Math.random()*80));
   }
  }
  throw Error('Concurrent traffic change.');
 },
 async traffic(days){
  const files=(await listAll('traffic/')).filter(k=>days.includes(k.slice(8,18)));
  return (await Promise.all(files.map(async path=>Object.entries(await readOne(path)||{}).map(([key,count])=>{
   const [metric,category]=key.split('|');return {day:path.slice(8,18),metric,category,count};
  })))).flat();
 }
};
 let cached;
 const current=async()=>{
  if(!cached)cached=getJSON(manifest).then(x=>x||{value:{history:[],live:null,head:null},tag:null});
  return cached;
 };
 return {
  ...intake,
  authorize:auth,limit:4*1024*1024,
  latest:async published=>(await current()).value[published?'live':'head'],
  history:async()=>(await current()).value.history,
  version:async revision=>{
   const item=(await current()).value.history.find(x=>x.revision===revision);
   return item?(await getJSON(item.path))?.value:null;
  },
  async save(v){
   const {value,tag}=await current();
   if((value.head?.revision||0)+1!==v.revision)return false;
   const path=`site/history/${v.revision}-${crypto.randomUUID()}.json`;
   await store.put(path,JSON.stringify(v),privateJSON);
   const {revision,status,written_at}=v;
   const history=[{revision,status,written_at,path},...value.history].slice(0,80);
   const next={history,head:v,live:v.status==='published'?v:value.live};
   try{
    const saved=await store.put(manifest,JSON.stringify(next),{...privateJSON,allowOverwrite:!!tag,...(tag?{ifMatch:tag}:{})});
    cached=Promise.resolve({value:next,tag:saved.etag});
    return true;
   }catch(error){
    if(error.name==='BlobPreconditionFailedError'||/already exists|precondition/i.test(error.message))return false;
    throw error;
   }
  },
  async assets(){
   const files=[];let cursor;
   do{
    const result=await store.list({prefix:'media/',limit:1000,cursor});
    for(const v of result.blobs){
     if(!mediaPath.test(v.pathname))continue;
     const key=v.pathname.slice(6);
     files.push({key,label:key.slice(37)||key,mime:mediaTypes[key.split('.').pop()],bytes:v.size,written_at:v.uploadedAt});
    }
    cursor=result.hasMore?result.cursor:undefined;
   }while(cursor);
   return files.sort((a,b)=>new Date(b.written_at)-new Date(a.written_at));
  },
  upload:async(info,body)=>store.put('media/'+info.key,body,{access:'private',contentType:info.mime}),
  async file(key,req){
   const path='media/'+key;
   if(!mediaPath.test(path))return new Response(null,{status:404});
   const range=req.headers.get('range');
   const data=await store.get(path,{access:'private',...(range&&/^bytes=\d*-\d*$/.test(range)?{headers:{Range:range}}:{})});
   if(!data)return new Response(null,{status:404});
   const headers=new Headers({'Content-Type':mediaTypes[key.split('.').pop()],'X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=31536000, immutable','Accept-Ranges':'bytes'});
   for(const name of ['content-length','content-range','etag'])if(data.headers.has(name))headers.set(name,data.headers.get(name));
   return new Response(req.method==='HEAD'?null:data.stream,{headers,status:headers.has('content-range')?206:200});
  }
 };
}
export {repository,canUpload};
