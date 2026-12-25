import {createB2Store} from '../../b2.mjs';
import {handler,bad} from '../../engine/site.mjs';
import {repository,canUpload} from '../../storage.mjs';
import {gate,slowDown,safeResponse,safeJSON} from '../../engine/security.mjs';
import {vercelOwner} from '../../auth.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';
async function route(req){
 const key=process.env.VARAHACRAFT_ADMIN_KEY;
 const path=new URL(req.url).pathname.replace(/\/+$/,'');
 const store=createB2Store(process.env);
 const configured=!!store;
 let owner=false;
 if(path==='/admin'||path==='/admin.html'||path.startsWith('/admin/')||path.startsWith('/api/cms/')){
  if(!configured)return bad('Owner access is not configured.',503);
  const origin=process.env.VARAHACRAFT_ADMIN_ORIGIN||(process.env.VERCEL_ENV==='production'?'https://www.varahacraft.in':'');
  const result=await vercelOwner(req,store,key,origin,process.env.VC_OWNER_EPOCH);
  if(result instanceof Response)return result;
  owner=result===true;
 }
 if(path==='/api/migrate-blob'){
  if(!configured||!process.env.MIGRATE_TOKEN||(req.headers.get('x-migrate-token')||new URL(req.url).searchParams.get('token'))!==process.env.MIGRATE_TOKEN||!process.env.BLOB_READ_WRITE_TOKEN)return bad('Not available.',404);
  const auth={authorization:'Bearer '+process.env.BLOB_READ_WRITE_TOKEN,'x-api-version':'13'};
  const blobs=[];let cursor='';
  do{
   const res=await fetch('https://blob.vercel-storage.com/?limit=1000'+(cursor?'&cursor='+encodeURIComponent(cursor):''),{headers:auth});
   if(!res.ok)return Response.json({error:'list failed',status:res.status,body:(await res.text()).slice(0,300)},{status:502});
   const data=await res.json();blobs.push(...(data.blobs||[]));cursor=data.hasMore?data.cursor:'';
  }while(cursor);
  let copied=0,skipped=0;const failed=[];
  for(const blob of blobs){
   if(blob.pathname.includes('/attempts-')){skipped++;continue}
   try{
    const res=await fetch(blob.url,{headers:auth});
    if(!res.ok)throw new Error('get '+res.status);
    const buf=Buffer.from(await res.arrayBuffer());
    await store.put(blob.pathname,buf,{access:'private',contentType:blob.contentType||res.headers.get('content-type')||'application/octet-stream',addRandomSuffix:false,allowOverwrite:true});
    copied++;
   }catch(error){failed.push(blob.pathname+': '+String(error?.message||error).slice(0,120))}
  }
  return Response.json({total:blobs.length,copied,skipped,failed},{headers:{'Cache-Control':'private,no-store'}});
 }
 if(path==='/api/cms/client-upload'){
  if(!owner||req.method!=='POST'||req.headers.get('x-studio-editor')!=='1'||['cross-site','same-site'].includes(req.headers.get('sec-fetch-site')))return bad('Please sign in again.',403);
  try{
   const body=await safeJSON(req,24000);
   let pathname=String(body.pathname??'');
   try{pathname=decodeURIComponent(pathname)}catch{}
   pathname=pathname.replace(/^\/+/, '');
   const rules=await canUpload(pathname,body.clientPayload);
   const size=Number(body.size);
   if(!rules.allowedContentTypes.includes(body.contentType)||!Number.isSafeInteger(size)||size<1||size>rules.maximumSizeInBytes)return bad('Choose a supported file up to 100 MB.');
   if(body.clientPayload!=='replace-existing'&&await store.head(pathname))return bad('That media file already exists.',409);
   const url=store.presignPut(pathname,{contentType:body.contentType,size});
   return Response.json({url,pathname},{headers:{'Cache-Control':'private,no-store'}});
  }catch(error){console.error('B2 upload URL generation failed',error?.name||'Error',String(error?.message||'').slice(0,240));return bad('Upload could not be started. Check the admin session and storage configuration.',503)}
 }
 if(!configured&&(path==='/api/visit'||path.startsWith('/api/enquiries/')))return bad('Website submissions need storage. Please use WhatsApp or email.',503);
 const repo=repository(store,()=>owner);repo.platform='vercel';repo.review=process.env.VERCEL_ENV==='preview';repo.hostedDomain='https://www.varahacraft.in';
 if(!configured)repo.latest=async()=>null;
 if(path==='/api/media-share'&&req.method==='GET'){
  const token=new URL(req.url).searchParams.get('token')||'';
  const file=new URL(req.url).searchParams.get('file');
  try{
   const share=await repo.sharedAssets(token);
   if(!share)return bad('This temporary media link has expired or is invalid.',410);
   if(file){
    if(!share.files.some(item=>item.key===file))return bad('Media file not found.',404);
    return repo.file(file,req);
   }
   const files=share.files.map(item=>({...item,preview:'/api/media-share?token='+token+'&file='+encodeURIComponent(item.key)}));
   if(new URL(req.url).searchParams.get('contact')==='1'){
    const images=files.filter(item=>item.mime.startsWith('image/'));
    const width=960,cellW=240,cellH=220,rows=Math.ceil(images.length/4),height=Math.max(1,rows)*cellH;
    const xml=value=>String(value).replace(/[&<>\"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[ch]));
    const tiles=images.map((item,i)=>{const x=(i%4)*cellW,y=Math.floor(i/4)*cellH;const src=new URL('/api/media-share?token='+token+'&file='+encodeURIComponent(item.key),new URL(req.url).origin).href;return '<rect x="'+x+'" y="'+y+'" width="'+cellW+'" height="'+cellH+'" fill="#171717"/><image href="'+xml(src)+'" x="'+(x+8)+'" y="'+(y+8)+'" width="'+(cellW-16)+'" height="174" preserveAspectRatio="xMidYMid meet"/><text x="'+(x+8)+'" y="'+(y+202)+'" fill="#fff" font-size="11">'+xml(item.label)+'</text>'}).join('');
    return new Response('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'">'+tiles+'</svg>',{headers:{'Content-Type':'image/svg+xml; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'}});
   }
   return Response.json({expires:share.expires,files},{headers:{'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'}});
  }catch(error){console.error('Temporary media share read failed',error?.name||'Error');return bad('Temporary media access is unavailable.',503)}
 }
 try{return await handler(req,repo)}
 catch(error){console.error('Website error',error.name);return bad('Storage unavailable. Check your private storage connection.',503)}
}
async function serve(req){
 try{
  const denied=gate(req)||await slowDown(req,'vercel');
  return denied||safeResponse(req,await route(req),true);
 }catch(error){console.error('Request failed',error?.name||'Error',String(error?.message||'').slice(0,240));return bad('The service could not process this request. Try again shortly.',503)}
}
export {serve as GET,serve as HEAD,serve as POST,serve as PUT};
