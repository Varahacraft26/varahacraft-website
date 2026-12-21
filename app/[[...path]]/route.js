import * as store from '@vercel/blob';
import {handleUpload} from '@vercel/blob/client';
import {handler,bad} from '../../engine/site.mjs';
import {repository,canUpload} from '../../storage.mjs';
import {gate,slowDown,safeResponse,safeJSON} from '../../engine/security.mjs';
import {vercelOwner} from '../../auth.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';
async function route(req){
 const key=process.env.VARAHACRAFT_ADMIN_KEY;
 const path=new URL(req.url).pathname.replace(/\/+$/,'');
 const configured=!!process.env.BLOB_READ_WRITE_TOKEN;
 let owner=false;
 if(path==='/admin'||path==='/admin.html'||path.startsWith('/admin/')||path.startsWith('/api/cms/')){
  if(!configured)return bad('Owner access is not configured.',503);
  const origin=process.env.VARAHACRAFT_ADMIN_ORIGIN||(process.env.VERCEL_ENV==='production'?'https://www.varahacraft.in':'');
  const result=await vercelOwner(req,store,key,origin,process.env.VC_OWNER_EPOCH);
  if(result instanceof Response)return result;
  owner=result===true;
 }
 if(path==='/api/cms/client-upload'){
  if(!owner||req.method!=='POST'||req.headers.get('x-studio-editor')!=='1'||['cross-site','same-site'].includes(req.headers.get('sec-fetch-site')))return bad('Please sign in again.',403);
  try{
   const body=await safeJSON(req,24000);
   if(body.type!=='blob.generate-client-token')return bad('Invalid request.');
   return Response.json(await handleUpload({request:req,body,onBeforeGenerateToken:canUpload,token:process.env.BLOB_READ_WRITE_TOKEN}),{headers:{'Cache-Control':'private,no-store'}});
  }catch(error){console.error('Blob client token generation failed',error?.name||'Error',String(error?.message||'').slice(0,240));return bad('Upload token could not be created. Check the admin session and Blob configuration.',503)}
 }
 if(!configured&&(path==='/api/visit'||path.startsWith('/api/enquiries/')))return bad('Website submissions need storage. Please use WhatsApp or email.',503);
 const repo=repository(store,()=>owner);repo.platform='vercel';repo.review=process.env.VERCEL_ENV==='preview';repo.hostedDomain='https://www.varahacraft.in';
 if(!configured)repo.latest=async()=>null;
 try{return await handler(req,repo)}
 catch(error){console.error('Website error',error.name);return bad('Storage unavailable. Check your private Blob connection.',503)}
}
async function serve(req){
 try{
  const denied=gate(req)||await slowDown(req,'vercel');
  return denied||safeResponse(req,await route(req),true);
 }catch{return bad('The service could not process this request. Try again shortly.',503)}
}
export {serve as GET,serve as HEAD,serve as POST,serve as PUT};
