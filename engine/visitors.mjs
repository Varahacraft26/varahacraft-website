import {safeJSON,clientKey} from './security.mjs';
const MB=1024**2,chunk=3*MB;
const responseHeaders={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'};
const json=(v,status=200)=>Response.json(v,{status,headers:responseHeaders});
const fail=(error,status=400)=>json({error},status);
const dateKey=(t=Date.now())=>new Date(t+19800000).toISOString().slice(0,10);
const validPath=p=>typeof p==='string'&&/^\/(?:[a-z0-9-]+\/){0,2}$/.test(p)&&!/^\/(?:api|admin|media)\//.test(p)&&p.length<=140;
const validId=s=>/^\d{13}-[0-9a-f-]{36}$/.test(s);
const sources=['Direct','Google','Google Business Profile','Gemini','ChatGPT','Perplexity','Claude','Copilot','Instagram','Facebook','LinkedIn','WhatsApp','Bing','Other'];
const ext=name=>name.split('.').pop().toLowerCase();

const keyFor=(id,index,part)=>`${id}/${index}-${part}`;
const clean=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
function checkFile(name,bytes){
 const begin=(...b)=>b.every((v,i)=>bytes[i]===v);
 const ascii=(i,n)=>String.fromCharCode(...bytes.subarray(i,i+n));
 switch(ext(name)){
  case 'pdf':return ascii(0,5)==='%PDF-';
  case 'jpg':case 'jpeg':return begin(255,216,255);
  case 'png':return begin(137,80,78,71,13,10,26,10);
  case 'gif':return ['GIF87a','GIF89a'].includes(ascii(0,6));
  case 'webp':return ascii(0,4)==='RIFF'&&ascii(8,4)==='WEBP';
  case 'avif':case 'heic':case 'heif':case 'mp4':case 'mov':return ascii(4,4)==='ftyp';
  case 'webm':return begin(26,69,223,163);
  case 'docx':case 'xlsx':case 'pptx':return begin(80,75,3,4);
  case 'txt':case 'csv':return !bytes.slice(0,4096).includes(0)&&!/<(?:html|script|svg)\b/i.test(ascii(0,300));
  default:return false;
 }
}
async function visitor(req,repo,path){
 if(!['POST','PUT'].includes(req.method)||req.headers.get('x-vc-form')!=='1'||['cross-site','same-site'].includes(req.headers.get('sec-fetch-site')))return fail('Open the form on the website.',403);
 const url=new URL(req.url);
 if(req.method==='POST'&&Number(req.headers.get('content-length')||0)>24000)return fail('Request too large.',413);
 if(path==='/api/visit'&&req.method==='POST'){
  if(/bot\b|crawler|spider|headless/i.test(req.headers.get('user-agent')||''))return json({});
  const v=await safeJSON(req,2048).catch(()=>null);
  if(v?.type==='timings'&&validPath(v.path)&&typeof v.mobile==='boolean'){
   const rows=[];
   for(const [metric,limit] of [['lcp',2500],['cls',.1],['latency',200]]){
    const value=v.vitals?.[metric];
    if(Number.isFinite(value)&&value>=0)rows.push(['timing', (v.mobile?'Mobile':'Desktop')+' · '+metric.toUpperCase()+' · '+(value<=limit?'within target':'slow')]);
   }
   if(!rows.length)return fail('Missing timings.');
   await repo.countVisits(dateKey(),rows);return json({ok:true});
  }
  if(!validPath(v?.path)||!['view','whatsapp','optin'].includes(v.type))return fail('Invalid event.');
  const rows=[[v.type,v.type==='optin'?'browser':v.path]];
  if(v.type==='view'&&v.entry===true)rows.push(['entry',sources.includes(v.source)?v.source:'Other']);
  if(v.type==='view'&&v.first===true)rows.push(['optin','browser']);
  await repo.countVisits(dateKey(),rows);
  return json({ok:true});
 }
 const action=path.split('/').pop(),now=Date.now();
 if(action==='start'&&req.method==='POST'){
  const v=await safeJSON(req,24000).catch(()=>null);
  if(!v||v.website||!Array.isArray(v.files)||v.files.length>8)return fail('Choose up to 8 files.');
  if(v.files.some(f=>typeof f?.name!=='string'||f.name.length>180||/[\u0000-\u001f\u007f\u202a-\u202e/\\]/.test(f.name)))return fail('Please use a shorter, plain file name.');
  const name=clean(v.name,65),reply=clean(v.reply,120),summary=clean(v.summary,4000);
  if(!name||!summary||!(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reply)||/^\+?[\d ()-]+$/.test(reply)&&/^\d{7,15}$/.test(reply.replace(/\D/g,''))))return fail('Add your name and a valid email or phone number.');
  const phone=clean(v.phone,28);
  if(phone&&(!/^\+?[\d ()-]+$/.test(phone)||!/^\d{7,15}$/.test(phone.replace(/\D/g,''))))return fail('Check your phone number.');
  const files=v.files.map(f=>({name:clean(f?.name,180).replace(/[\u0000-\u001f\u007f/\\:"<>|?*\u202a-\u202e]/g,'_'),size:f?.size}));
  if(files.some(f=>!Number.isInteger(f.size)||f.size<1||f.size>10*MB||!/\.(pdf|png|jpe?g|webp|gif|heic|heif|avif|mp4|mov|docx|pptx|xlsx|txt|csv)$/i.test(f.name)))return fail('Check the file types and the 10 MB limit per file.');
  if(files.reduce((sum,f)=>sum+f.size,0)>25*MB)return fail('The total attachment limit is 25 MB.',413);
  const visitor=await clientKey(req,900000,now,repo.platform)||'shared-'+Math.floor(now/900000);
  const id=(9999999999999-now)+'-'+crypto.randomUUID(),token=crypto.randomUUID();
  const record={id,token,created:now,name,reply,phone,source:v.share===true&&sources.includes(v.source)?v.source:'',company:clean(v.company,90),summary,service:clean(v.service,200),files,ref:'VC-'+id.slice(14,22).toUpperCase(),journey:v.share===true&&Array.isArray(v.journey)?v.journey.filter(validPath).slice(-20):[]};
  if(!await repo.openBrief(record,visitor))return fail('Too many attempts. Please try again in 15 minutes.',429);
  return json({id,token,chunk});
 }
 const id=url.searchParams.get('id');
 if(!validId(id))return fail('Invalid request.');
 const record=await repo.brief(id);
 if(!record||record.token!==req.headers.get('x-vc-upload'))return fail('Please restart the upload.',403);
 if(record.sent)return json({ref:record.ref,done:true});
 if(now-record.created>3600000)return fail('The upload expired. Please send again.',410);
 if(action==='part'&&req.method==='PUT'){
  const index=Number(url.searchParams.get('file')),part=Number(url.searchParams.get('part'));
  const file=record.files[index];
  if(!Number.isInteger(index)||!file||!Number.isInteger(part)||part<0||part>=Math.ceil(file.size/chunk))return fail('Invalid file part.');
  const expected=Math.min(chunk,file.size-part*chunk);
  if(Number(req.headers.get('content-length'))!==expected)return fail('File size changed. Please reselect it.');
  const buffer=new Uint8Array(await req.arrayBuffer());
  if(buffer.length!==expected||(!part&&!checkFile(file.name,buffer)))return fail('The contents of '+file.name+' do not match its file type.');
  await repo.putPart(keyFor(id,index,part),buffer);
  return json({saved:true});
 }
 if(action==='finish'&&req.method==='POST'){
  const keys=record.files.flatMap((f,i)=>Array.from({length:Math.ceil(f.size/chunk)},(_,n)=>keyFor(record.id,i,n)));
  const uploaded=keys.length?await repo.parts(id):[];
  if(keys.some(key=>!uploaded.includes(key)))return fail('Some uploads did not finish. Please retry.',409);
  record.sent=now;
  await repo.finishBrief(record);
  return json({done:true,ref:record.ref});
 }
 return fail('Unknown action.',404);
}
async function office(req,repo,op){
 const q=new URL(req.url).searchParams;
 if(op==='stats'){
  const days=Array.from({length:30},(_,i)=>dateKey(Date.now()-i*86400000));
  return json({days,events:await repo.traffic(days)});
 }
 if(op==='inbox'){
  const before=q.get('before')||'';
  if(before&&!validId(before))return fail('Invalid cursor.');
  const records=await repo.inbox(before);
  return json(records.filter(r=>r.sent).map(({token,...publicFields})=>publicFields));
 }
 const id=q.get('id'),i=Number(q.get('file'));
 if(!validId(id)||!Number.isInteger(i))return fail('Invalid attachment.');
 const record=await repo.brief(id);
 const f=record?.files[i];
 if(!record?.sent||!f)return fail('Attachment unavailable.',404);
 let part=0;
 const body=new ReadableStream({async pull(controller){
  if(part*chunk>=f.size)return controller.close();
  const bytes=await repo.readPart(keyFor(id,i,part++));
  if(!bytes)throw Error('File unavailable');
  controller.enqueue(new Uint8Array(bytes));
 }});
 return new Response(body,{headers:{...responseHeaders,'Content-Type':'application/octet-stream','Content-Disposition':`attachment; filename="attachment.${ext(f.name)}"; filename*=UTF-8''${encodeURIComponent(f.name).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16))}`,'Content-Security-Policy':"default-src 'none'; sandbox",'Content-Length':String(f.size)}});
}
export {visitor,office,dateKey,checkFile};
