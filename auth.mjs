import {createHash,timingSafeEqual} from 'node:crypto';
import {ownerAccess,digest} from './engine/owner.mjs';
import {bad} from './engine/site.mjs';
import {clientKey} from './engine/security.mjs';
const sha=x=>createHash('sha256').update(x).digest();
const options={access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'};
const path=k=>'owner-v2/'+k+'.json';
const conflict=e=>e.name==='BlobPreconditionFailedError'||/precondition|already exists/i.test(e.message);
export async function vercelOwner(req,blob,secret,origin,epoch){
 if(!secret||!/^[-_A-Za-z0-9]{43,128}$/.test(secret)||!origin)return bad('Owner access is not configured.',503);
 async function fetchRecord(k){
  const result=await blob.get(path(k),{access:'private',useCache:false});
  if(!result)return null;
  const record=await new Response(result.stream).json();
  if(record.expires&&record.expires<=Date.now())return null;
  return {...record,tag:result.blob.etag};
 }
 const store={
  async get(k){return (await fetchRecord(k))?.value},
  async create(k,value,expires){
   try{await blob.put(path(k),JSON.stringify({value,expires}),{...options,...(expires?{ttlDays:1}:{})});return true}
   catch(e){if(conflict(e))return false;throw e}
  },
  async remove(k){await blob.del(path(k))},
  async replace(k,old,value){
   const prior=await fetchRecord(k);
   if(!prior?.tag||JSON.stringify(prior.value)!==JSON.stringify(old))return false;
   try{await blob.put(path(k),JSON.stringify({value,expires:0}),{...options,allowOverwrite:true,ifMatch:prior.tag});return true}
   catch(e){if(conflict(e))return false;throw e}
  }
 };
 async function limit(group){
  const now=Date.now();
  const key=await clientKey(req,900000,now,'vercel')||String(Math.floor(now/900000));
  const prefix='attempts-'+group+'-'+key+'-';
  const hits=await blob.list({prefix:'owner-v2/'+prefix,limit:10});
  for(let i=hits.blobs.length;i<10;i++){
   if(await store.create(prefix+i,true,now+900000))return true;
  }
  return false;
 }
 function verifyKey(input){
  return typeof input==='string'&&timingSafeEqual(sha(input),sha(secret));
 }
 return ownerAccess(req,{store,origin,epoch,identity:await digest(secret),limit,verifyKey});
}
