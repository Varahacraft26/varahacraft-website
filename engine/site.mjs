import {ideas} from './ideas.mjs';
import {answerBot,refuse,crawlRules,safeJSON} from './security.mjs';
import {visitor,office} from './visitors.mjs';
import {initial,validate,upgrade,removeProject} from './model.mjs';
import {render} from './render.mjs';
import {sitemap} from './editorial.mjs';
const shell=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#101113"><title>Website editor | VarahaCraft</title><link rel="icon" href="/assets/logo.png"><link rel="stylesheet" href="/admin.css?v=studio21"><script defer src="/admin.js?v=studio21"></script></head><body><div id="app"><p class="loading">Opening the studio…</p></div><dialog id="dialog"></dialog><div id="toast" role="status" hidden></div></body></html>`;
const filetypes={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/avif":"avif","image/gif":"gif","video/mp4":"mp4","video/webm":"webm"};
const locked={"X-Robots-Tag":"noindex, nofollow","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const json=(data,status=200)=>Response.json(data,{status,headers:locked});
const bad=(error,status=400)=>json({error},status);
const reply=(txt,type,status=200,priv=false)=>new Response(txt,{status,headers:{"Content-Type":type+"; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"strict-origin-when-cross-origin","Content-Security-Policy":"object-src 'none'; base-uri 'self'; script-src 'self'; form-action 'self'; frame-src 'self' blob:",...(priv?locked:{})}});
const latest=async(repo,live)=>{
 const row=await repo.latest(live);
 const data=row?{revision:row.revision,status:row.status,state:upgrade(JSON.parse(row.document))}:{revision:0,status:"published",state:initial()};
 if(repo.hostedDomain&&!data.state.studio.manualDomain)data.state.studio.domain=repo.hostedDomain;
 return data;
};
async function publicContent(repo){
 try{return await latest(repo,true)}
 catch(error){
  console.error('Public content is using the repository fallback because storage is unavailable.',error?.name||'Error');
  const state=upgrade(initial());
  if(repo.hostedDomain&&!state.studio.manualDomain)state.studio.domain=repo.hostedDomain;
  return {revision:0,status:'published',state};
 }
}
async function saveVersion(repo,data){
 const revision=data.revision+1;
 const status=data.status;
 const pages=render(data.state,'-').pages;
 const record={revision,status,written_at:new Date().toISOString(),document:JSON.stringify(data.state)};
 try{
  if(!await repo.save(record))return bad("A newer version was saved in another window. Download your edits and refresh before publishing.",409);
 }catch{
  return bad('Could not confirm storage. Check the latest revision before retrying.',503);
 }
 // A secondary history failure must not report a committed save as a failed write.
 let history;
 try{history=await repo.history()}catch{history=[{revision,status,written_at:record.written_at}]}
 return json({revision,status,state:data.state,pages,history});
}
async function handler(req,repo){
 const url=new URL(req.url);
 const path=url.pathname.replace(/\/+$/,'')||'/';
 const read=["GET","HEAD"].includes(req.method);
 if(path==='/api/design-ideas'){
  if(req.method!=='POST'||req.headers.get('x-vc-form')!=='1'||req.headers.get('sec-fetch-site')!=='same-origin'||!req.headers.get('origin')||new URL(req.headers.get('origin')).host!==(req.headers.get('host')||url.host))return bad('Use the website assistant.',403);
  const data=await safeJSON(req,2048).catch(()=>null);
  if(!data||data.consent!==true)return bad('Choose AI assistance first.');
  const {state}=await publicContent(repo);
  return json({answer:await ideas(data.question,state,process.env.VERCEL_OIDC_TOKEN)});
 }
 if(read&&path==='/api/phone-preview'){
  const size=['360','390','430'].includes(url.searchParams.get('width'))?url.searchParams.get('width'):'390';
  const target={__proto__:null,home:'/',planner:'/exhibitions/#planner',work:'/work/#stall-concept',quote:'/contact/',venue:'/exhibitions/biec/'}[url.searchParams.get('page')]||'/';
  return reply(`<!doctype html><html lang="en"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width"><title>VarahaCraft mobile preview</title><style>body{margin:0;background:#171719;color:white;text-align:center;font:14px system-ui}nav{padding:10px}a{color:#ffc168;margin:5px;display:inline-block}iframe{background:#060607;border:1px solid #444;border-radius:18px;display:block;margin:auto}</style><nav>Phone preview · ${size}px ${['home','planner','work','quote','venue'].map(k=>'<a href="?page='+k+'&width='+size+'">'+k+'</a>').join('')}${['360','390','430'].map(w=>'<a href="?width='+w+'">'+w+'px</a>').join('')}</nav><iframe width="${size}" height="800" title="Phone layout" src="${target}"></iframe></html>`,'text/html',200,true);
 }
 if(path.startsWith("/api/enquiries/")||path==="/api/visit")return visitor(req,repo,path);
 if(read&&path.startsWith("/media/")){
  const key=path.slice(7);
  if(!/^[a-z0-9][a-z0-9.-]{10,109}\.(?:jpg|png|webp|avif|gif|mp4|webm)$/i.test(key))return bad("File not found.",404);
  return repo.file(key,req);
 }
 if(path==="/admin"||path==="/admin.html"||path.startsWith("/api/cms/")){
  const auth=await repo.authorize(req);
  if(auth instanceof Response)return auth;
  if(!auth)return bad("Sign in as the site owner to edit this site.",403);
  if(!read&&(req.headers.get("x-studio-editor")!=="1"||["cross-site","same-site"].includes(req.headers.get("sec-fetch-site"))))return bad("Reopen the editor on this site.",403);
  if(read&&(path==="/admin"||path==="/admin.html"))return reply(shell,"text/html",200,true);
  const op=path.split("/").pop();
  if(read&&["stats","inbox","attachment"].includes(op))return office(req,repo,op);
  if(read&&op==="state"){
   const [current,history,files]=await Promise.all([latest(repo,false),repo.history(),repo.assets()]);
   return json({...current,history,files,review:!!repo.review,pages:render(current.state,"-").pages,logout:repo.logout||""});
  }
  if(read&&op==="revision"){
   const id=Number(url.searchParams.get("id"));
   if(!id)return json(initial());
   const row=await repo.version(id);
   return row?json(upgrade(JSON.parse(row.document))):bad("Version not found.",404);
  }
  if(op==="upload"&&req.method==="PUT"){
   const mime=req.headers.get("content-type")?.split(";")[0],ext=filetypes[mime];
   if(!Object.hasOwn(filetypes,mime)||!ext)return bad("Upload JPG, PNG, WebP, AVIF, GIF, MP4 or WebM.");
   const size=Number(req.headers.get("content-length"));
   if(!size||size>repo.limit||!req.body)return bad(`Choose a file up to ${Math.floor(repo.limit/1048576)} MB.`,413);
   const label=(url.searchParams.get("name")||"Media").trim().slice(0,160);
   const key=crypto.randomUUID()+"."+ext;
   const info={key,label,mime,bytes:size,written_at:new Date().toISOString()};
   try{await repo.upload(info,req.body)}catch(e){
    if(e.message==="Media type mismatch.")return bad("The file does not match its media type. Please export it again.");
    throw e;
   }
   return json(info,201);
  }
  if(req.method==="PUT"&&op==="replace-media"){
   const key=url.searchParams.get("key"),mime=req.headers.get("content-type")?.split(";")[0],ext=filetypes[mime];
   if(typeof key!=="string"||!/^[a-zA-Z0-9.-]{12,110}\.(?:jpg|png|webp|avif|gif)$/.test(key)||!ext||key.split(".").pop()!==ext)return bad("Invalid image replacement.");
   const size=Number(req.headers.get("content-length"));
   if(!req.body||size>100*1024*1024)return bad("Choose an image up to 100 MB.",413);
   try{await repo.replaceMedia(key,req.body,mime)}catch(error){console.error("Media replacement failed",error?.name||"Error");return bad("The original image could not be replaced.",503)}
   return json({key,mime});
  }
  if(req.method==="POST"&&op==="delete-media"){
   let data;try{data=await safeJSON(req,16000)}catch{return bad("Invalid media delete request.")}
   const valid=key=>typeof key==="string"&&/^[a-zA-Z0-9.-]{12,110}\.(?:mp4|webm|png|jpg|webp|gif|avif)$/.test(key);
   if(!data||!Array.isArray(data.keys)||!data.keys.length||data.keys.length>100||data.keys.some(key=>!valid(key)))return bad("Select up to 100 uploaded media files.");
   const keys=[...new Set(data.keys)];
   try{for(const key of keys)await repo.removeMedia(key)}catch(error){console.error("Media delete failed",error?.name||"Error");return bad("One or more media files could not be deleted.",503)}
   return json({deleted:keys});
  }
  if(req.method==="POST"&&op==="share-media"){
   const expires=Date.now()+10*60*1000;
   const token=crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','');
   try{await repo.createMediaShare(token,expires)}catch(error){console.error('Temporary media share failed',error?.name||'Error');return bad('Temporary media access could not be created.',503)}
   return json({url:url.origin+'/api/media-share?token='+token,expires});
  }
  if(req.method==="POST"&&op==="remove-project"){
   let data;
   try{data=await safeJSON(req,4096)}catch{return bad('Invalid project request.')}
   if(!data||!Number.isSafeInteger(data.revision)||typeof data.id!=='string'||!['draft','published'].includes(data.status))return bad('Check the selected project.');
   const current=await latest(repo,false);
   if(data.revision!==current.revision)return bad('The portfolio changed in another tab. Refresh before removing a project.',409);
   if(current.status==='draft'&&data.status==='published')return bad('Save the removal to your draft, then review and publish all changes together.',409);
   if(!removeProject(current.state,data.id))return bad('This project is no longer listed. Refresh the editor.',409);
   try{validate(current.state);render(current.state,'/work/')}catch(e){return bad(e.message||'Check the project details.')}
   return saveVersion(repo,{state:current.state,status:data.status,revision:data.revision});
  }
  if(req.method==="POST"&&["save","preview"].includes(op)){
   if(Number(req.headers.get("content-length"))>930000)return bad("The document is too large.",413);
   let data,page;
   try{
    data=await safeJSON(req,930000);
    upgrade(data.state);validate(data.state);
    page=render(data.state,op==="preview"?data.path||"/":"-",op==="preview");
   }catch(e){return bad(e.message||"Check the content you entered.")}
   if(op==="preview")return json(page);
   if(!["draft","published"].includes(data.status)||!Number.isSafeInteger(data.revision)||data.revision<0)return bad("Invalid version.");
   return saveVersion(repo,data);
  }
  return bad("Unknown editor action.",404);
 }
 if(!read)return bad("Method not allowed.",405);
 const {state}=await publicContent(repo);
 const canonical=path==="/"?"/":path+"/";
 const domain=state.studio.domain;
 const searchable=!repo.review&&state.studio.aiSearch!==false;
 if(path==="/robots.txt"){
  const hidden=render(state,"-").pages.filter(p=>p.noindex).map(p=>p.path);
  return reply(crawlRules(domain,!repo.review&&state.studio.geminiServices!==false,searchable,hidden),"text/plain");
 }
 if(answerBot(req)&&(!searchable||state.seo[canonical]?.noindex))return refuse();
 if(path==="/sitemap.xml")return reply(sitemap(domain,render(state,"-").pages),"application/xml");
 if(path==="/llms.txt"){const svc=state.services.map(v=>`- [${v.name}](${domain}/services/): ${v.summary||v.description||''}`).join("\n");return reply(`# VarahaCraft\n\n> VarahaCraft is a New Delhi creative studio for digital marketing, website design with customised admin panel, branding and logo design, AI video ads, UGC ads, social media management, graphic design, 3D CGI and exhibition stall design. Serving Delhi NCR, Mumbai, Hyderabad and Bengaluru.\n\n## Services\n${svc}\n\n## Key pages\n- [Home](${domain}/)\n- [Services](${domain}/services/)\n- [Work](${domain}/work/)\n- [About](${domain}/about-us/)\n- [Contact](${domain}/contact/)\n\n## Contact\n- Phone/WhatsApp: +91 99111 39009\n- Email: info@varahacraft.in\n- Hours: Mon to Sat, 10 am to 7 pm IST\n`,"text/plain")}
 const page=render(state,canonical);
 if(repo.review)page.html=page.html.replace(/<meta name="robots" content="[^"]*">/,'<meta name="robots" content="noindex, follow">');
 return reply(page.html,"text/html",page.found?200:404);
}
export {handler,bad,reply};
