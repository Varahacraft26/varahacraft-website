'use strict';
const $=q=>document.querySelector(q);
const app=$('#app'),dialog=$('#dialog');
let doc,db,tab='Dashboard',dirty=false,busy=false,page='/',focusIndex={},counter=0,timer,renderToken=0;
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const attr=esc;
const fmt=d=>new Date(d).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'});
const events=new Map();
const bind=(fn,type='click')=>{const id=++counter;events.set(String(id),fn);return ` data-${type}="${id}"`};
for(const k of ['click','input','change','submit']){
 document.addEventListener(k,e=>{
  const hit=e.target.closest('[data-'+k+']');
  const fn=hit&&events.get(hit.dataset[k]);
  if(!fn)return;
  if(k==='submit'||k==='click')e.preventDefault();
  Promise.resolve().then(()=>fn(hit,e)).catch(err=>notify(err.message,true));
 });
}
const button=(label,fn,cls='',more='')=>`<button type="button" class="${cls}" ${bind(fn)} ${more}>${esc(label)}</button>`;
const icon=shape=>`<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${shape}"/></svg>`;
function bars(title,values){
 const rows=Object.entries(values).sort((a,b)=>b[1]-a[1]).slice(0,6);
 return `<section class="panel ranking"><h2>${esc(title)}</h2>${rows.length?rows.map(([k,v])=>`<div class="rank"><div class="row"><span>${esc(k)}</span><strong>${v}</strong></div><div><i style="width:${100*v/rows[0][1]}%"></i></div></div>`).join(''):'<p>Waiting for visits.</p>'}</section>`;
}
let range=7;
async function traffic(token){
 const el=$('#traffic');
 try{
  const result=await call('stats');
  if(renderToken!==token)return;
  const days=result.days.slice(0,range).reverse(),rows=result.events.filter(e=>days.includes(e.day));
  const count=(metric,day)=>rows.reduce((n,e)=>n+(e.metric===metric&&(!day||day===e.day)?Number(e.count):0),0);
  const group=metric=>{const data=Object.create(null);for(const v of rows)if(v.metric===metric)data[v.category]=(data[v.category]||0)+Number(v.count);return data};
  const max=Math.max(1,...days.map(d=>count('view',d)));
  const chart=days.map((d,i)=>{
   const v=count('view',d),entries=count('entry',d);
   return `<div class="bar" title="${d} · ${v} views · ${entries} estimated visits"><b>${range<=7?v:''}</b><div><i style="height:${100*v/max}%"></i></div><small>${range===1?'Today':range===7||i%6===0||i===29?d.slice(8):''}</small></div>`;
  }).join('');
  el.innerHTML=`<div class="row"><h2>Website activity</h2><a href="/api/phone-preview/" target="_blank" rel="noopener">Phone preview ↗</a><div class="actions">${select({1:'Today',7:'Last 7 days',30:'Last 30 days'},range,v=>{range=+v;traffic(token)},'Date range')}${button('Refresh',()=>traffic(token),'mini')}</div></div>
   <div class="stats">${[['Est. visits','entry'],['Page views','view'],['WhatsApp clicks','whatsapp'],['Enquiries','enquiries']].map(([name,k])=>`<div><span>${name}</span><strong>${count(k)}</strong></div>`).join('')}</div>
   <div class="panel"><div class="row"><h2>Page views</h2><small>India time</small></div><div class="chart">${chart}</div>
   <p><strong>${count('optin',result.days[0])}</strong> consenting browsers counted today. Visits estimate arrivals from outside the site or without a referrer. A visitor may return more than once.</p></div>
   <div class="grid">${bars('Popular pages',group('view'))}${bars('Arrival sources',group('entry'))}</div>
   <div class="grid">${bars('WhatsApp clicks by page',group('whatsapp'))}${bars('Page performance',group('timing'))}</div>
   <p>Opted-in page samples only. Targets are LCP ≤ 2.5 s, CLS ≤ 0.1 and longest observed interaction ≤ 200 ms. The interaction sample is a diagnostic, not the official INP percentile.</p>
   <div class="row open-inbox"><span>Only submitted enquiries include contact details.</span>${button('Open enquiries',()=>go('Enquiries'),'primary')}</div>`;
 }catch(e){el.innerHTML=`<p>${esc(e.message)}</p>`}
}
let inboxData=[];
function renderInbox(q=''){
 const items=inboxData.filter(r=>[r.name,r.reply,r.phone,r.company,r.service,r.ref,r.summary,r.source].join(' ').toLowerCase().includes(q.toLowerCase()));
 const holder=$('#leads');
 const tally=key=>{const counts=Object.create(null);for(const item of items){const k=item[key]||'Unattributed';counts[k]=(counts[k]||0)+1}return counts};
 $('#lead-counts').innerHTML=items.length?'<p>Based on '+items.length+' loaded enquiries matching your search. Sources are optional and may be unavailable.</p><div class="grid">'+bars('Enquiries by source',tally('source'))+bars('Requested services',tally('service'))+'</div>':'';
 holder.innerHTML=items.length?items.map(r=>{
  const contact=r.reply.includes('@')?'mailto:'+encodeURIComponent(r.reply).replace('%40','@'):'tel:'+r.reply.replace(/[^\d+]/g,'');
  const digits=(r.phone||contact.startsWith('tel:')&&r.reply||'').replace(/\D/g,'');
  const chat=digits.length>=10&&digits.length<=15?'https://wa.me/'+(digits.length===10?'91':'')+digits:'';
  return `<section class="panel lead"><div class="row"><div><h2>${esc(r.name)}</h2><p>${esc(r.company)}</p><small>Source · ${esc(r.source||"Unattributed")}</small></div><small>${esc(r.ref)} · ${esc(fmt(r.sent))}</small></div>
  <div class="row"><a href="${attr(contact)}">${esc(r.reply)}</a>${r.phone&&r.phone!==r.reply?'<a href="tel:'+r.phone.replace(/[^\d+]/g,'')+'">'+esc(r.phone)+'</a>':''}<span>${esc(r.service)}</span>${chat?`<a href="${chat}" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>`:''}</div><details><summary>Read enquiry${r.files.length?' · '+r.files.length+' attachment'+(r.files.length===1?'':'s'):''}</summary>
   <p class="summary-text">${esc(r.summary)}</p>
   ${r.journey.length?`<div class="journey"><strong>Pages shared by this client</strong><p>${r.journey.map(esc).join(' · ')}</p></div>`:''}
   ${r.files.map((f,i)=>`<a class="file-download" download="${attr(f.name)}" href="/api/cms/attachment/?id=${encodeURIComponent(r.id)}&amp;file=${i}"><span>${esc(f.name)}</span><small>Download · ${Math.ceil(f.size/1024)} KB</small></a>`).join('')}</details></section>`;
 }).join(''):`<section class="panel"><h2>${q?'No matching enquiries':'No enquiries yet'}</h2><p>New project briefs and their private attachments will appear here.</p></section>`;
}
async function loadInbox(token,more=false){
 try{
  const records=await call('inbox'+(more?'?before='+inboxData.at(-1).id:''));
  if(renderToken!==token)return;
  inboxData=more?[...inboxData,...records]:records;
  renderInbox($('#inbox-search').value);
  $('#more-leads').innerHTML=records.length===25?button('Load older enquiries',()=>loadInbox(token,true)):'';
 }catch(e){if(token===renderToken)$('#leads').textContent=e.message}
}
function downloadContacts(){
 const csv=v=>'"'+(/^\s*[=+\-@]/.test(v)?"'":"")+String(v).replaceAll('"','""')+'"';
 const rows=[['Reference','Date','Name','Company','Email','Phone','Services','Source'],...inboxData.map(r=>[r.ref,new Date(r.sent).toISOString(),r.name,r.company,r.reply.includes("@")?r.reply:"",r.phone||(!r.reply.includes("@")?r.reply:""),r.service,r.source||"Unattributed"])];
 const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(csv).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='VarahaCraft-enquiries.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
function enquiries(){
 inboxData=[];
 return `<div class="row top"><h2>Client enquiries</h2><div class="actions">${button('Refresh',()=>loadInbox(renderToken))}${button('Export loaded contacts',downloadContacts)}</div></div>
 <input type="search" id="inbox-search" placeholder="Find a name, contact, project or reference" aria-label="Search enquiries" ${bind(el=>renderInbox(el.value),'input')}>
 <div id="lead-counts"></div><div id="leads"><p>Checking the inbox…</p></div><div id="more-leads"></div>`;
}
const icons={
 Assistant:'M12 3v4 M10 3h4 M4 11a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z M9 12v2 M15 12v2 M2 12v3 M22 12v3',
 Enquiries:"M3 5h18v14H3zM3 6l9 7 9-7",
 Dashboard:'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z',
 'Keyword plan':'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3',
 'Pages & SEO':'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h4',
 'Site settings':'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 4h4v4H7zM13 10h4v4h-4zM7 16h4v4H7z',
 'Home & menu':'M3 10l9-7 9 7v10H3zM9 20v-7h6v7',
 'Motion & style':'M20 10a8 8 0 1 0-2 8M12 9l5 3-5 3zM17 5h4v4',
 'Projects':'M3 7h18v13H3zM8 7V4h8v3M3 12h18m-10 0v2h2v-2',
 'Services':'M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4',
 'Exhibitions':'M3 3h18v5H3zM5 8v12M19 8v12M2 20h20M8 20v-6h8v6',
 'Media':'M3 4h18v16H3zM3 17l6-6 5 5 3-4 4 4M15 8h.1',
 'History':'M4 5v6h5M4 11a8.6 8.6 0 1 1 1 6M12 7v5l3 2'
};
function notify(message,error=false){
 const el=$('#toast');clearTimeout(timer);el.hidden=false;el.textContent=message;el.classList.toggle('error',error);
 if(dialog.open)dialog.append(el);else document.body.append(el);
 timer=setTimeout(()=>el.hidden=true,error?7000:3200);
}
dialog.addEventListener('close',()=>{if(dialog.open)return;const toast=$('#toast');document.body.append(toast);dialog.replaceChildren()});
function modal(content,cls=''){
 if(dialog.contains($('#toast')))document.body.append($('#toast'));
 dialog.className=cls;dialog.innerHTML=content;dialog.showModal();
}
function closeBtn(){return button('Close',()=>dialog.close(),'quiet')}
function title(s,t=''){return `<div class="title"><div><h2>${esc(s)}</h2>${t?`<p>${esc(t)}</p>`:''}</div></div>`}
function panel(name,inside,note=''){return `<section class="panel">${title(name,note)}${inside}</section>`}
function grid(...items){return `<div class="grid">${items.join('')}</div>`}
function syncStatus(){
 const el=$('#status');if(!el)return;
 el.textContent=busy?'Saving…':dirty?'Unsaved changes':db.status==='draft'?'Saved draft':'Published version';
 el.classList.toggle('dirty',dirty);
 document.querySelectorAll('.save').forEach(b=>b.disabled=busy);
}
function mark(){dirty=true;syncStatus()}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}});
async function call(name,opts={}){
 const r=await fetch('/api/cms/'+name.replace(/^([^?]+)(\?.*)?$/,'$1/$2'),{...opts,headers:{'X-Studio-Editor':'1',...opts.headers}});
 const data=await r.json().catch(()=>null);
 if(!r.ok||!data){
  const help={401:'Your login expired. Sign in in another tab, then retry.',403:'Check your login and the admin domain.',409:'Another version exists. Download your edits before refreshing.',413:'File or content is too large.',429:'Too many requests. Wait one minute before retrying.',503:'The storage service is unavailable. Check the private storage connection.'};
  const message=data?.error||help[r.status]||'The editor could not reach its API. Check the site deployment.';
  throw Object.assign(Error(message+' ('+r.status+')'),{status:r.status});
 }
 return data;
}
const post=(name,data)=>call(name,{method:'POST',body:JSON.stringify(data),headers:{'Content-Type':'application/json'}});
function confirmAction(head,info,action,label){
 modal(title(head,info)+`<div class="actions">${button('Cancel',()=>dialog.close())}${button(label,()=>{dialog.close();return action()},'primary')}</div>`,'confirm');
}
async function save(state){
 if(busy)return;
 busy=true;syncStatus();
 const snapshot=JSON.stringify(doc);
 try{
  Object.assign(db,await post('save',{status:state,state:doc,revision:db.revision,path:page}));
  dirty=snapshot!==JSON.stringify(doc);
  if(!dirty){doc=db.state;draw()}
  else if($('#save-error'))$('#save-error').hidden=true;
  notify(state==='published'?'Published to this site.':'Draft saved. The visitor view is unchanged.');
 }catch(e){reportSaveError(e)}finally{busy=false;syncStatus()}
}
async function preview(path=page){
 const data=await post('preview',{state:doc,path});
 if(!data.found)throw Error('That page is no longer available.');
 modal(`<div class="row"><strong>Draft preview</strong><div class="actions">${button('Mobile',()=>$('#stage').classList.toggle('phone'))}${closeBtn()}</div></div><iframe id="stage" title="Draft preview" sandbox="allow-scripts allow-same-origin"></iframe>`,'view');
 // Preview only the rendered public template. No network actions, forms, or embedded pages.
 const nonce=Array.from(crypto.getRandomValues(new Uint8Array(18)),b=>b.toString(16).padStart(2,'0')).join('');
 const policy=`<meta http-equiv="Content-Security-Policy" content="script-src 'nonce-${nonce}'; connect-src 'none'; frame-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'">`;
 $('#stage').srcdoc=data.html.replace('<head>','<head>'+policy).replace('<body ','<body data-draft="true" ').replace(/<script src="\/(studio|brief|effects|pavilion|orbit|planet)\.js" defer>/g,tag=>tag.replace('<script ',`<script nonce="${nonce}" `));
}
function select(options,val,change,name='Select'){
 const pairs=Array.isArray(options)?options.map(k=>[k,k]):Object.entries(options);
 return `<select aria-label="${attr(name)}" ${bind(el=>change(el.value),'change')}>${pairs.map(([v,t])=>`<option value="${attr(v)}" ${String(v)===String(val)?'selected':''}>${esc(t)}</option>`).join('')}</select>`;
}
function field(obj,key,label,type='',opt={}){
 const value=obj[key]??'',id='f'+(++counter);
 const set=val=>{obj[key]=val;mark();if(opt.after)opt.after(val)};
 if(type==='check')return `<label class="check"><input type="checkbox" ${value?'checked':''} ${bind(el=>set(el.checked),'change')}>${esc(label)}</label>`;
 const control=type==='select'?select(opt.items,value,set,label):
 type==='long'?`<textarea id="${id}" rows="${opt.rows||3}" ${bind(el=>set(el.value),'input')}>${esc(value)}</textarea>`:
 type==='range'?`<div class="slider"><input id="${id}" type="range" min="${opt.min}" max="${opt.max}" step="${opt.step||1}" value="${attr(value)}" ${bind(el=>{el.nextElementSibling.textContent=el.value;set(+el.value)},'input')}><output>${esc(value)}</output></div>`:
 `<input id="${id}" type="${type||'text'}" value="${attr(value)}" placeholder="${attr(opt.placeholder||'')}" ${bind(el=>set(el.value),'input')}>`;
 return `<label class="field"><span>${esc(label)}</span>${control}${opt.help?`<small>${esc(opt.help)}</small>`:''}</label>`;
}
const photo=(src,video=false)=>src?video?`<video muted playsinline preload="metadata" src="${attr(src)}"></video>`:`<img src="${attr(src)}" loading="lazy" alt="">`:'<div class="empty-media">No file</div>';
const builtins=["logo.png","brand-identity.webp","cgi-perfume.webp","geology.webp","golden-glow.webp","hero-poster.webp","motion-3d.webp","orbit.webp","rings.webp","site-bollywoodfarms.webp","site-greenzone.webp","site-luxotic.webp","site-skyline.webp","stall-corner.webp","stall-detail.webp","stall-front.webp","work-graphics.webp","work-install.webp","work-ooh.webp","work-packaging.webp","work-ugc-poster.webp","work-ugc.mp4","showreel.mp4"].map(label=>({label,src:'/assets/'+label,mime:label.endsWith('mp4')?'video/mp4':'image/webp'}));
function media(obj,k,label,video=false){
 const src=obj[k];
 return `<div class="media-field"><div class="thumb">${photo(src,video)}</div><div class="media-input">${field(obj,k,label,'',{placeholder:video?'MP4 or WebM link':'Image URL'})}<div class="actions">${button('Choose or upload',()=>picker(obj,k,video),'mini')}${src?button('Clear',()=>{obj[k]='';mark();draw()},'mini quiet'):''}</div></div></div>`;
}
async function optimiseImage(file){
 if(!file.type.startsWith('image/')||file.type==='image/gif'||!('createImageBitmap'in window))return file;
 let bitmap;
 try{
  bitmap=await createImageBitmap(file);
  const scale=Math.min(1,2560/Math.max(bitmap.width,bitmap.height));
  const width=Math.max(1,Math.round(bitmap.width*scale)),height=Math.max(1,Math.round(bitmap.height*scale));
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d',{alpha:true});ctx.drawImage(bitmap,0,0,width,height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.92));
  if(!blob||blob.size>=file.size*.98)return file;
  const name=file.name.replace(/\.[^.]*$/,'')+'.webp';
  return new File([blob],name,{type:'image/webp',lastModified:file.lastModified});
 }catch{return file}
 finally{bitmap?.close?.()}
}
async function optimiseVideo(file){
 if(file.type!=='video/mp4'||!window.MediaRecorder||!HTMLVideoElement.prototype.captureStream||!HTMLCanvasElement.prototype.captureStream)return file;
 const video=document.createElement('video'),url=URL.createObjectURL(file);
 video.playsInline=true;video.preload='auto';video.src=url;video.muted=false;video.volume=1;
 try{
  await new Promise((resolve,reject)=>{video.onloadedmetadata=resolve;video.onerror=()=>reject(Error('Video could not be decoded.'));});
  const scale=Math.min(1,1920/Math.max(video.videoWidth,video.videoHeight));
  const canvas=document.createElement('canvas');canvas.width=Math.max(2,Math.round(video.videoWidth*scale/2)*2);canvas.height=Math.max(2,Math.round(video.videoHeight*scale/2)*2);
  const ctx=canvas.getContext('2d');
  const stream=canvas.captureStream(30),source=video.captureStream();
  for(const track of source.getAudioTracks())stream.addTrack(track);
  const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
  if(!mime)return file;
  const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:Math.max(1400000,Math.min(4200000,canvas.width*canvas.height*2.2))});
  const chunks=[];
  recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
  const stopped=new Promise(resolve=>recorder.onstop=resolve);
  recorder.start(1000);
  let frame;
  const paint=()=>{if(video.readyState>=2){ctx.drawImage(video,0,0,canvas.width,canvas.height)}if(!video.ended)frame=requestAnimationFrame(paint)};
  frame=requestAnimationFrame(paint);
  await video.play();
  await new Promise(resolve=>video.onended=resolve);
  cancelAnimationFrame(frame);recorder.stop();await stopped;
  const blob=new Blob(chunks,{type:mime});
  if(!blob.size||blob.size>=file.size*.97)return file;
  return new File([blob],file.name.replace(/\.[^.]*$/,'')+'.webm',{type:'video/webm',lastModified:file.lastModified});
 }catch{return file}
 finally{video.pause();video.src='';URL.revokeObjectURL(url)}
}
function uploader(video,done,multiple=false){
 const accept=video===true?'video/mp4,video/webm':video===false?'image/jpeg,image/png,image/webp,image/avif,image/gif':'image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,video/webm';
 return `<label class="upload">Upload ${video===true?'video':video===false?'image':'media'}<input type="file" accept="${accept}" ${multiple?'multiple':''} ${bind(async el=>{
  const originals=[...el.files];if(!originals.length)return;
  const host=el.parentElement,initialLabel=host.firstChild.textContent;
  const uploaded=[],failed=[];
  el.disabled=true;
  try{
   const extensions={'image/jpeg':'jpg','image/png':'png','image/avif':'avif','image/webp':'webp','image/gif':'gif','video/mp4':'mp4','video/webm':'webm'};
   for(let index=0;index<originals.length;index++){
    const original=originals[index];
    try{
     if(original.size>100*1024*1024)throw Error('File is larger than 100 MB.');
     host.firstChild.textContent=originals.length>1?'Optimising '+(index+1)+' of '+originals.length+'…':'Optimising…';
     let file=original;
     if(file.type.startsWith('image/'))file=await optimiseImage(file);
     else if(file.type==='video/mp4')file=await optimiseVideo(file);
     if(file.size>100*1024*1024)throw Error('Optimised file is still over 100 MB.');
     const ext=extensions[file.type];
     if(!ext)throw Error('Unsupported file type.');
     const key=crypto.randomUUID()+'-'+(file.name.replace(/\\.[^.]*$/,'').replace(/[^a-zA-Z0-9-]/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'').slice(0,62)||'file')+'.'+ext;
     host.firstChild.textContent=originals.length>1?'Uploading '+(index+1)+' of '+originals.length+'…':'Uploading…';
     const response=await fetch('/api/cms/upload/?name='+encodeURIComponent(original.name),{method:'PUT',headers:{'X-Studio-Editor':'1','Content-Type':file.type},body:file});const result=await response.json().catch(()=>null);if(!response.ok||!result)throw Error(result?.error||'Upload failed ('+response.status+').');
     const item={key,label:original.name,mime:file.type,bytes:file.size,written_at:new Date().toISOString()};
     db.files.unshift(item);uploaded.push(item);
    }catch(error){failed.push(original.name+': '+error.message)}
   }
   if(uploaded.length)done('/media/'+uploaded[uploaded.length-1].key);
   if(!uploaded.length&&failed.length)throw Error(failed.join(' · '));
   const summary='Uploaded '+uploaded.length+' of '+originals.length+' file'+(originals.length===1?'':'s')+'.';
   notify(failed.length?summary+' Failed: '+failed.join(' · '):summary,failed.length>0);
  }finally{el.disabled=false;el.value='';host.firstChild.textContent=initialLabel}
 },'change')}></label>`;
}
function files(video,done){
 const entries=[...db.files.map(f=>({...f,src:'/media/'+f.key})),...builtins];
 return `<div class="media-grid">${entries.filter(f=>video==null||video===f.mime.startsWith('video')).map(f=>`<button class="media-card" type="button" ${bind(()=>done(f.src,f))}><div>${photo(f.src,f.mime.startsWith('video'))}</div><span>${esc(f.label)}</span><small>${f.bytes?Math.ceil(f.bytes/1024)+' KB':'Original'} · ${esc(f.mime.split('/')[0])}</small></button>`).join('')}</div>`;
}
function picker(obj,k,video){
 const use=src=>{obj[k]=src;mark();dialog.close();draw()};
 modal(`<div class="row"><h2>Choose ${video?'a video':'an image'}</h2><div class="actions">${uploader(video,use)}${closeBtn()}</div></div>${files(video,use)}`,'picker');
}
let mediaSelection=new Set();
async function rotateMedia(f,angle){
 if(f.mime.startsWith('video'))throw Error('Rotation is available for images, not videos.');
 if(f.mime==='image/gif')throw Error('GIF rotation is not supported because it could remove animation.');
 const src=f.src||('/media/'+f.key);
 const response=await fetch(src,{headers:{'X-Studio-Editor':'1', 'Cache-Control':'no-cache'}});
 if(!response.ok)throw Error('Could not read this image ('+response.status+').');
 const bitmap=await createImageBitmap(await response.blob());
 const swap=Math.abs(angle)%180===90;
 const canvas=document.createElement('canvas');
 canvas.width=swap?bitmap.height:bitmap.width;canvas.height=swap?bitmap.width:bitmap.height;
 const ctx=canvas.getContext('2d');
 ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(angle*Math.PI/180);
 ctx.drawImage(bitmap,-bitmap.width/2,-bitmap.height/2);bitmap.close?.();
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,f.mime,.94));
 if(!blob||blob.type!==f.mime)throw Error('This image format cannot be safely rotated in place. Export it as JPG, PNG or WebP first.');
 const replacement=new File([blob],f.label||('image.'+f.key.split('.').pop()),{type:f.mime});
 const uploadResponse=await fetch('/api/cms/replace-media/?key='+encodeURIComponent(f.key),{method:'PUT',headers:{'X-Studio-Editor':'1','Content-Type':f.mime},body:replacement});const result=await uploadResponse.json().catch(()=>null);if(!uploadResponse.ok||!result)throw Error(result?.error||'Image replacement failed ('+uploadResponse.status+').');
 const item=db.files.find(v=>v.key===f.key);
 if(item){item.bytes=blob.size;item.written_at=new Date().toISOString();}
 return item||{...f,bytes:blob.size,written_at:new Date().toISOString()};
}
function mediaPage(){
 const entries=[...db.files.map(f=>({...f,src:'/media/'+f.key})),...builtins];
 const selected=entries.filter((f,i)=>mediaSelection.has(String(i)));
 const uploaded=f=>!!f.key&&db.files.some(v=>v.key===f.key);
 const deleteMedia=items=>{
  const removable=items.filter(uploaded);
  if(!removable.length){notify('Built-in website assets cannot be deleted here.',true);return}
  confirmAction('Delete '+removable.length+' media file'+(removable.length===1?'?':'s?'),'This permanently deletes selected uploads from Blob storage. Any website section using these files may show a missing image or video.',async()=>{
   const main=$('main');main.inert=true;
   try{const result=await post('delete-media',{keys:removable.map(f=>f.key)});const gone=new Set(result.deleted||[]);db.files=db.files.filter(f=>!gone.has(f.key));mediaSelection.clear();draw();notify('Deleted '+gone.size+' media file'+(gone.size===1?'':'s')+'.')}
   catch(error){notify(error.message,true)}finally{main.inert=false}
  },'Delete permanently');
 };
 const shareMedia=async()=>{
  try{
   const result=await post('share-media',{});
   const link=result.url;
   modal(title('Temporary media access','Read-only access to uploaded media and previews. This link expires automatically in 10 minutes. Original files cannot be changed or deleted through this link.')+
    '<label class="field"><span>Temporary share link</span><input readonly value="'+attr(link)+'"></label>'+ 
    '<div class="actions">'+button('Copy link',async()=>{try{await navigator.clipboard.writeText(link);notify('Temporary link copied. Paste it into this chat.')}catch{notify('Copy failed. Select and copy the link manually.',true)}},'primary')+closeBtn()+'</div>','confirm');
  }catch(error){notify(error.message,true)}
 };
 const rotateSelected=async angle=>{
  const targets=selected.filter(f=>uploaded(f)&&!f.mime.startsWith('video'));
  if(!targets.length){notify('Select uploaded images to rotate.',true);return}
  const main=$('main');main.inert=true;
  try{let done=0;for(const f of targets){await rotateMedia(f,angle);done++}mediaSelection.clear();notify('Rotated and replaced '+done+' original image'+(done===1?'':'s')+'.');draw()}
  catch(error){notify(error.message,true)}finally{main.inert=false}
 };
 return `<div class="row top"><p>Select uploaded files to rotate or delete. Built-in website assets are protected.</p><div class="actions">${button("Create 10-minute share link",shareMedia,"mini primary")}${uploader(null,()=>draw(),true)}</div></div>
 <div class="actions"><button type="button" class="mini" ${bind(()=>{mediaSelection=new Set(entries.map((_,i)=>String(i)));draw()})}>Select all</button><button type="button" class="mini" ${bind(()=>{mediaSelection.clear();draw()})}>Clear selection</button><button type="button" class="mini primary" ${bind(()=>rotateSelected(90))} ${selected.some(f=>uploaded(f)&&!f.mime.startsWith('video'))?'':'disabled'}>↻ Rotate right 90° (clockwise)</button><button type="button" class="mini" ${bind(()=>rotateSelected(-90))} ${selected.some(f=>uploaded(f)&&!f.mime.startsWith('video'))?'':'disabled'}>↺ Rotate left 90° (counter-clockwise)</button><button type="button" class="mini danger" ${bind(()=>deleteMedia(selected))} ${selected.some(uploaded)?'':'disabled'}>Delete selected (${selected.filter(uploaded).length})</button></div>
 <div class="media-grid">${entries.map((f,i)=>`<div class="media-card"><label class="check"><input type="checkbox" ${mediaSelection.has(String(i))?'checked':''} ${bind(el=>{if(el.checked)mediaSelection.add(String(i));else mediaSelection.delete(String(i));draw()},'change')}>Select</label><button type="button" class="media-open" ${bind(()=>modal(`<div class="row"><strong>${esc(f.label)}</strong>${closeBtn()}</div><div class="fullmedia">${f.mime.startsWith('video')?`<video controls playsinline src="${attr(f.src)}"></video>`:photo(f.src)}</div><div class="actions"><a class="button" download="${attr(f.label)}" href="${attr(f.src)}">Download</a>${uploaded(f)?button('Delete file',()=>deleteMedia([f]),'mini danger'):''}${!f.mime.startsWith('video')&&uploaded(f)?button('↻ Rotate right 90° (clockwise)',async()=>{try{const item=await rotateMedia(f,90);dialog.close();notify('Image rotated and replaced.');draw()}catch(error){notify(error.message,true)}},'primary')+button('↺ Rotate left 90° (counter-clockwise)',async()=>{try{const item=await rotateMedia(f,-90);dialog.close();notify('Image rotated left and original replaced.');draw()}catch(error){notify(error.message,true)}}):''}${button('Copy path',async()=>{await navigator.clipboard.writeText(f.src);notify('Path copied')},'mini')}</div>`,'media-detail'))}><div>${photo(f.src,f.mime.startsWith('video'))}</div><span>${esc(f.label)}</span><small>${f.bytes?Math.ceil(f.bytes/1024)+' KB':'Original'} · ${esc(f.mime.split('/')[0])}</small></button></div>`).join('')}</div>`;
}
const slug=prefix=>prefix+'-'+Math.random().toString(36).slice(2,8);
const options=(list,k='name')=>Object.fromEntries(list.map(v=>[v.id,v[k]]));
function list(name,key,blank,body,{min=0,orderOnly=false,intro='',hideAdd=false,afterDelete,options:cfg={}}={}){
 const arr=doc[key],ix=Math.max(0,Math.min(focusIndex[key]||0,arr.length-1)),item=arr[ix];
 const move=by=>{const i=ix+by;arr.splice(ix,1);arr.splice(i,0,item);focusIndex[key]=i;mark();draw()};
 const add=()=>{arr.push(blank());focusIndex[key]=arr.length-1;mark();draw()};
 const remove=()=>key==='projects'?removeWork(item):confirmAction('Remove this item?','Save the draft to keep this edit or publish it when ready.',()=>{
  if(afterDelete)afterDelete(item);
  arr.splice(ix,1);focusIndex[key]=Math.max(0,ix-1);mark();draw()
 },'Remove item');
 const titles=arr.map((v,i)=>[String(i),v.title||v.name||v.label||v.question||v.id||'Untitled']);
 const row=`<div class="row">${title(name,intro)}${!orderOnly&&!hideAdd?button('Add item',add,'primary'):''}</div>`;
 if(!item)return `<section class="panel">${row}<p>No items yet.</p></section>`;
 const controls=`<div class="controls">${select(Object.fromEntries(titles),String(ix),v=>{focusIndex[key]=+v;draw()},name)}
 <div class="actions">${button('Up',()=>move(-1),'mini',ix?'':'disabled')}${button('Down',()=>move(1),'mini',ix<arr.length-1?'':'disabled')}${!orderOnly&&arr.length>min&&!(key==='services'&&item.id==='exhibition')?button('Remove',remove,'mini danger'):''}</div></div>`;
 return `<section class="panel">${row}${controls}${body(item,ix,cfg)}</section>`;
}
const projOptions=()=>options(doc.projects,'title');
function workControls(){
 if(page!=='/work/'&&!page.startsWith('/work/'))return '';
 const rows=doc.projects.map((p,i)=>[p,i]).filter(([p])=>page==='/work/'||page==='/work/'+p.id+'/');
 const cards=rows.map(([p,i])=>`<div class="project-edit">
 <img loading="lazy" alt="" src="${attr(p.asset)}">
 <div><strong>${esc(p.title||'Untitled project')}</strong><small>${esc(p.type)}</small></div>
 <div class="actions">${button('Edit',()=>{focusIndex.projects=i;go('Projects')},'mini')}${button('Remove',()=>removeWork(p),'mini danger save')}</div></div>`);
 return panel('Work projects',cards.join('')||'<p>No projects here.</p>','Edit the project itself here. Page text overrides below only change individual labels.');
}
function removeWork(p){
 if(busy)return;
 const id=p.id;
 const draft=db.status==='draft';
 if(dirty){
  return confirmAction('Remove '+p.title+' from your edits?', 'You have unsaved changes. This removes the item locally. Save the draft or publish to keep these edits.',()=>{
   const i=doc.projects.indexOf(p);
   if(i<0)return;
   doc.projects.splice(i,1);
   if(id&&!doc.projects.some(other=>other.id===id)){
    const removed='/work/'+id+'/';
    for(const s of doc.services)if(s.ref===id)s.ref=doc.projects.find(other=>other.service===s.id)?.id||'';
    delete doc.seo[removed];delete doc.keywordPlan[removed];
    doc.blocks=doc.blocks.filter(b=>b.page!==removed);
    doc.menu=doc.menu.filter(m=>m.href!==removed);
    for(const key of Object.keys(doc.copy))if(JSON.parse(key)[0]===removed)delete doc.copy[key];
   }
   focusIndex.projects=Math.max(0,i-1);page='/work/';mark();draw();notify('Removed locally. Save a draft or publish to keep it.');
  },'Remove item');
 }
 const run=async statusName=>{
  if(busy)return;
  busy=true;syncStatus();
  const main=$('main');main.inert=true;
  try{
   const old=doc.projects.indexOf(p);
   const result=await post('remove-project',{id,revision:db.revision,status:statusName});
   if(result.state.projects.some(v=>v.id===id))throw Error('Removal could not be verified. Refresh your project list.');
   Object.assign(db,result);doc=db.state;dirty=false;page='/work/';focusIndex.projects=Math.max(0,old-1);
   draw();
   notify(statusName==='draft'?'Removed from the saved draft. Publish when ready.':'Removed from the website. The previous version is in History.');
  }catch(e){reportSaveError(e)}finally{main.inert=false;busy=false;syncStatus()}
 };
 modal(title('Remove '+p.title+'?',draft?'Your draft already has changes. Review the draft before publishing.':'This removes the project page and its listings. Media files stay available.')+
  '<div class="actions">'+button('Cancel',()=>dialog.close())+button('Remove from draft',()=>{dialog.close();return run('draft')},draft?'primary':'quiet')+
  (draft?'':button('Remove from website',()=>{dialog.close();return run('published')},'primary'))+'</div>','confirm');
}
function reportSaveError(e){
 const area=$('#save-error');if(!area)return notify(e.message,true);
 area.hidden=false;
 area.innerHTML='<strong>Save not confirmed</strong><p>'+esc(e.message)+'</p><div class="actions">'+button('Download edits',backup,'mini')+
  (e.status===403||e.status===401?'<a class="button mini" target="_blank" rel="noopener" href="/admin/">Sign in again</a>':'')+
  button('Dismiss',()=>area.hidden=true,'mini')+'</div>';
 area.scrollIntoView?.({block:'nearest'});
}

function projects(){
 const categories={...doc.groups};delete categories.all;
 return list('Portfolio','projects',()=>({id:slug('project'),title:'New project',category:Object.keys(categories)[0],service:doc.services[0].id,asset:'/assets/hero-poster.webp',position:'center',alt:'',video:'',type:'',craft:'',format:'',detail:'',link:''}),p=>{
  return grid(field(p,'title','Project name'),field(p,'id','URL name under /work/'),field(p,'type','Project type'),field(p,'category','Portfolio filter','select',{items:categories}),field(p,'service','Enquiry service','select',{items:options(doc.services)}),field(p,'link','Client website (optional)'))+
  field(p,'detail','Project story','long')+field(p,'challenge','Client challenge (optional)','long')+field(p,'approach','Our approach (optional)','long')+field(p,'outcome','Verified outcome (optional)','long')+grid(field(p,'craft','Scope of work'),field(p,'format','Format'))+
  grid(media(p,'builtPhoto','Finished photo for comparison (use the design as cover)'),media(p,'clientLogo','Approved client logo (optional)'))+grid(media(p,'asset','Cover image'),media(p,'video','Project video (optional)',true))+
  grid(field(p,'alt','Image description'),field(p,'position','Focal point','',{help:'Use center or percentages such as 50% 30%.'}))
 },{intro:'Choose a project below. Remove lets you save a draft or update the website. The first four projects appear on Home.'})+panel('Filter labels',grid(...Object.keys(doc.groups).map(k=>field(doc.groups,k,k))));
}
function services(){
 return list('Services','services',()=>({id:slug('service'),name:'New service',short:'New service',photo:'/assets/hero-poster.webp',focus:'center',alt:'',ref:'',summary:'',output:'',ask:'',goal:'Discuss a new service'}),s=>
  grid(field(s,'name','Service name'),field(s,'short','Short name for enquiries'))+
  field(s,'ribbon','Ribbon label')+field(s,'skills','Specialties (comma separated)','long')+field(s,'summary','Description','long')+field(s,'output','Deliverables','long')+
  grid(media(s,'photo','Service image'),`<div>${field(s,'alt','Image description')}${field(s,'focus','Focal point')}</div>`)+
  (s.id==='exhibition'?'<p>Linked to the exhibition planner.</p>':field(s,'ref','Portfolio example','select',{items:{'':'No example',...projOptions()}}))+
  field(s,'goal','Goal in enquiry form')+field(s,'ask','Project details prompt','long'),
  {min:1,afterDelete:s=>{if(doc.projects.some(p=>p.service===s.id))throw Error('Assign this service’s projects to a different service first.')}});
}
function exhibitions(){
 return list('Stall gallery','gallery',()=>({name:'New view',photo:'/assets/stall-corner.webp',alt:'',video:''}),v=>grid(field(v,'name','View title'),field(v,'alt','Description'),media(v,'photo','Image or poster'),media(v,'video','Video (optional)',true)),{min:1,intro:'The first image also appears on the home page.'})+
 list('Service areas','locations',()=>({id:slug('city'),name:'New city',area:'',photo:'/assets/stall-detail.webp',venue:'',link:'',tip:'',example:'',layout:'',request:''}),v=>
 grid(field(v,'name','City'),field(v,'id','URL name under /exhibitions/'),field(v,'area','Service area'),field(v,'venue','Venue name'))+media(v,'photo','Concept image')+field(v,'link','Official venue link')+field(v,'tip','Planning advice','long')+field(v,'example','Example layout title')+field(v,'layout','Example layout','long')+field(v,'request','What the client should send','long'),{min:1})+
 list('Common questions','questions',()=>({question:'New question',answer:''}),v=>field(v,'question','Question')+field(v,'answer','Answer','long'));
}
function motion(){
 const t=doc.theme;
 return panel('Home visual',field(t,'mode','Visual type','select',{items:['3D planet','Image','Video']})+
  grid(media(t,'heroImage','Cover image or 3D poster'),media(t,'heroVideo','Background video',true))+
  grid(field(t,'autoplay','Start motion automatically','check'),field(t,'parallax','Follow pointer in 3D','check'))+
  grid(field(t,'speed','Rotation or video speed','range',{min:.25,max:3,step:.05}),field(t,'particles','Orbit particles','range',{min:0,max:2500,step:10}),field(t,'initialAngle','Starting angle in degrees','range',{min:0,max:359}),field(t,'contrast','Planet brightness (%)','range',{min:10,max:180})),
 'The studio page keeps its 3D comparison. Reduced motion preferences take priority.')+
 panel('Homepage exhibition stall',grid(field(t,'stallReveal','Blueprint reveal on scroll','check'),field(t,'planner3D','Interactive 3D stall planner','check'),field(t,'stall360','Show the interactive 360° model','check'),field(t,'stallAutoplay','Rotate automatically','check'))+field(t,'stallSeconds','Seconds per full turn','range',{min:10,max:90,step:1}),'Turn off the model to use the first image in the stall gallery instead.')+
 panel('Page effects',field(t,'pageMotion','Use individual page effects','check'),'Use Pages & SEO to change the animation on any page. Page transitions must be enabled.')+
 panel('Service ribbon',grid(field(t,'ribbonMotion','Scroll automatically','check'),field(t,'ribbonSeconds','Seconds per rotation','range',{min:12,max:90,step:1})),'Edit labels and order under Services. Turn the section on or off in Home & menu.')+
 panel('3D layers',grid(media(t,'texture','Surface texture'),media(t,'rings','Transparent rings')),'Use a 2:1 texture and a transparent overlay in the same proportions as the originals.')+
 panel('Scroll and depth',grid(field(t,'reveals','Animate sections on scroll','check'),field(t,'cardDepth','Tilt portfolio images on hover','check')),'Reduced motion and data saving preferences take priority.')+
 panel('Interface',grid(field(t,'hover','Animate on hover','check'),field(t,'transitions','Page transitions and scrolling','check'))+field(t,'fade','Transition time (ms)','range',{min:0,max:1200,step:10})+grid(...['accent','background','text','body'].map((k,i)=>field(t,k,['Accent','Background','Headings','Paragraphs'][i],'color'))));
}
function guideSettings(){
 const s=doc.studio;
 return panel('Visitor assistant',field(s,'aiGuide','Vercel AI advice (enable after Gateway activation)','check')+field(s,'guideEnabled','Show the floating robot','check')+field(s,'guideName','Assistant name')+field(s,'guideGreet','Welcome visitors once per tab','check')+field(s,'guideIntro','Welcome heading')+field(s,'guideWelcome','First chat message','long')+field(doc.theme,'guideMotion','Animate the robot','check')+field(doc.theme,'guideRoam','Let the robot fly around the page','check'),'Visitors can drag the robot, ask questions or say “Open our work” to go straight to a page. The robot uses published service details, locations and FAQs. Messages stay in the browser until a visitor chooses to share a brief.')+
 list('Custom answers','guideAnswers',()=>({question:'New question',keywords:'',answer:'Add an answer before publishing.'}),v=>field(v,'question','Question')+field(v,'keywords','Alternative phrases, separated by commas')+field(v,'answer','Answer','long',{rows:5}),{intro:'These answers take priority. Use short, specific phrases such as “payment terms” or “advance payment”. The first three appear as quick questions.'});
}
function settings(){
 const s=doc.studio;
 return panel('Floating WhatsApp button',field(s,'floatingWhatsApp','Show on all pages','check'),'Uses the number and greeting below.')+panel('Business information',grid(field(s,'name','Business name'),field(s,'email','Enquiry email','email'),field(s,'phone','Phone label'),field(s,'number','Call and WhatsApp number','',{help:'Country code and digits only.'}),field(s,'address','Location'),field(s,'hours','Business hours'),field(s,'showConcept','Show LUMORA concept on Work','check'),field(s,'showEvents','Show upcoming exhibition dates','check'),field(s,'instagram','Instagram link'),field(s,'linkedin','LinkedIn company link','url',{help:'Leave blank to hide LinkedIn.'}),field(s,'greeting','WhatsApp greeting')))+
 panel('Brand and showreel',grid(media(s,'logo','Logo on dark backgrounds'),media(s,'favicon','Browser icon'),media(s,'poster','Showreel poster'),media(s,'movie','Studio showreel',true)))+
 panel('Content protection',field(s,'markPreviews','Show the VarahaCraft mark on portfolio and stall previews','check')+field(s,'aiSearch','Allow ChatGPT, Perplexity and Claude search crawlers on public business pages','check')+'<p>Production only. Includes Home, About us, Contact, Services and Exhibitions. These crawlers cannot access the portfolio, media or admin routes.</p>'+field(s,'geminiServices','Allow Google-Extended for service and exhibition pages','check')+'<p>Google-Extended covers Gemini answers and model training outside Google Search. Portfolio and media URLs stay excluded. Turning this off excludes all pages from Google-Extended.</p>','Known automated AI crawlers are restricted. Public previews can still be saved. Keep original artwork and confidential files outside the public media gallery.')+
 panel('Google Business Profile',grid(field(s,'mapsUrl','Google Maps share link','url'),field(s,'reviewUrl','Google review link','url')),'Use the link for the existing listing. The optional review link appears on the contact page. Leave it empty until you have the Ask for reviews link from Google.')+
 panel('Search identity',grid(field(s,'domain','Canonical domain','',{after:()=>{s.manualDomain=true}}),field(s,'verification','Google Search Console token (optional)')),'Use the primary HTTPS address. This controls canonical links, structured data and the sitemap.');
}
function home(){
 return list('Home sections','home',null,v=>field(v,'visible','Display this section','check',{after:val=>{if(!val&&!doc.home.some(v=>v.visible)){v.visible=true;draw();throw Error('Keep one section visible.')}}}),{orderOnly:true,intro:'Choose a section to move, show or hide it.'})+
 list('Navigation','menu',()=>({label:'New link',href:'/'}),v=>grid(field(v,'label','Link label'),field(v,'href','Destination')),{min:1,intro:'Used in the desktop menu, mobile menu and footer.'})+
 panel('Shared text and links','<div id="shared"></div>','Includes buttons, contact links, navigation and footer text. Use Site settings for business details.');
}
const pageChoices=()=>Object.fromEntries(db.pages.map(v=>[v.path,v.path==='/'?'Home':v.path]));
function additional(v){
 return field(v,'eyebrow','Small heading')+field(v,'text','Body','long',{rows:5})+grid(media(v,'photo','Image or video poster'),media(v,'video','Video',true))+field(v,'alt','Media description')+grid(field(v,'button','Button label'),field(v,'href','Button destination (optional)'));
}
function pages(){
 const choices=pageChoices();if(!choices[page])page='/';
 const make=()=>({eyebrow:'',title:'New section',text:'',photo:'',video:'',alt:'',button:'Get in touch',href:'/contact/'});
 return panel('Page editor',`<div class="controls">${select(choices,page,v=>{page=v;draw()},'Choose a page')}${button('Preview page',()=>preview(page))}</div><div id="pagecontent"><p>Loading fields…</p></div>`,'Select a page to edit text, search results and links. Save new pages as drafts to refresh this list.')+
 workControls()+list('Extra content sections','blocks',()=>({...make(),page,visible:true,top:false}),v=>grid(field(v,'page','Page','select',{items:choices}),field(v,'title','Heading'),field(v,'visible','Visible','check'),field(v,'top','Place above default content','check'))+additional(v),{intro:'Add text, images, film or a call to action to any page.'})+
 list('Custom pages','pages',()=>({...make(),title:'New page',id:slug('page')}),v=>grid(field(v,'title','Title'),field(v,'id','URL name under /pages/'))+additional(v)+button('Add to menu',()=>{const href='/pages/'+v.id+'/';if(!doc.menu.some(item=>item.href===href))doc.menu.push({label:v.title,href});mark();notify('Added to the menu.')},'mini'),{afterDelete:v=>{const href='/pages/'+v.id+'/';doc.menu=doc.menu.filter(item=>item.href!==href);doc.blocks=doc.blocks.filter(b=>b.page!==href)}});
}
async function loadFields(shared,token){
 const path=shared?'/':page;
 const target=$(shared?'#shared':'#pagecontent');
 try{
  const result=await post('preview',{state:doc,path});
  if(token!==renderToken)return;
  const meta=result.pages.find(v=>v.path===path);
  if(!meta)throw Error('Save your changes to refresh the page list.');
  let seo='';
  if(!shared){
   const cfg=doc.seo[path]??={};
   const stub={title:meta.title,desc:meta.desc};
   const f=(k,label,type)=>field(stub,k,label,type,{after:v=>{cfg[k]=v;const el=$('#seo-'+k);if(el)el.textContent=v}});
   seo=`<details open><summary>Page animation</summary>${field(cfg,'effect','Effect on this page','select',{items:["Default","Off","Gravity","Wireframe","Mosaic","Ripple","Orbit","Blueprint","Cascade","Arch","Wave","Diamond","Grid","Measure","Stamp","Stripes","Window","Spin","Elastic","Print","Portrait","Spotlight","Fold","Cinema","Eclipse","Sunrise","Slash","Curtain","Unbox","Billboard","Assemble","Iris","Rise","Shutter","Leaf","Vault"]})}<p>Current effect · ${esc(meta.effect)}. Default follows the original page design.</p></details><details open><summary>Title, description and search visibility</summary>
   <div class="snippet"><small>${esc(doc.studio.domain+path)}</small><strong id="seo-title">${esc(meta.title)}</strong><p id="seo-desc">${esc(meta.desc)}</p></div>
   ${f('title','Search title','text')}${f('desc','Page description','long')}${media(cfg,'cover','Social and search image override')}${field(cfg,'noindex','Exclude from search and sitemap','check')}</details>`;
  }
  const rows=result.fields.filter(v=>shared?v.scope==='Shared':v.scope===path);
  const section=(title,group)=>{
   if(!group.length)return '';
   return `<details ${title==='Page text'?'open':''}><summary>${esc(title)} · ${group.length}</summary>${group.map(v=>{
    const control=field(v,'value',v.label,v.text.length>70?'long':'text',{after:val=>{
     if(val===v.text)delete doc.copy[v.key];else doc.copy[v.key]=val;
    }});
    return `<div class="copyrow" data-search="${attr((v.text+' '+v.value).toLowerCase())}">${control}${button('Reset',el=>{const input=el.parentElement.querySelector('input,textarea');input.value=v.text;delete doc.copy[v.key];mark()},'mini quiet')}</div>`;
   }).join('')}</details>`;
  };
  target.innerHTML=seo+`<input class="find" aria-label="Find page text" placeholder="Find a word or link…" ${bind(el=>{
   const q=el.value.trim().toLowerCase();
   for(const row of target.querySelectorAll('.copyrow')){
    row.hidden=!row.dataset.search.includes(q);
    if(q&&!row.hidden)row.closest('details').open=true;
   }
  },'input')}>`+section('Page text',rows.filter(v=>v.kind==='Text'))+section('Link destinations',rows.filter(v=>v.kind==='Link'))+section('Image descriptions and labels',rows.filter(v=>!['Text','Link'].includes(v.kind)));
 }catch(e){target.innerHTML=`<p class="error">${esc(e.message)}</p>`}
}
function go(name,next='/'){
 page=next;tab=name;draw();window.scrollTo(0,0);
}
let keywordPath='/exhibitions/';
function keywords(){
 const data=doc.keywordPlan??={};
 const all=db.pages.filter(v=>!v.path.startsWith('/work/')).concat(db.pages.filter(v=>v.path.startsWith('/work/')));
 const pages=[...all.filter(v=>Object.hasOwn(data,v.path)),...all.filter(v=>!Object.hasOwn(data,v.path))];
 const choices=Object.fromEntries(pages.map(p=>[p.path,p.title.split(' | ')[0]+'  ·  '+p.path]));
 const lines=v=>String(v||'').split('\n').map(t=>t.trim()).filter(Boolean);
 const total=Object.values(data).reduce((sum,v)=>sum+lines(v).length,0);
 if(!Object.hasOwn(choices,keywordPath))keywordPath='/';
 const current=pages.find(p=>p.path===keywordPath);
 const download=()=>{
  const rows=Object.entries(data).filter(([,t])=>lines(t).length).map(([path,t])=>path+'\n'+lines(t).join('\n'));
  const url=URL.createObjectURL(new Blob([rows.join('\n\n')],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.download='VarahaCraft-keyword-plan.txt';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
 };
 return panel('Private keyword plan',
  '<p>Choose a page and save one search idea per line. Use Save draft to keep your changes. These notes stay in the editor, including after publication.</p>'+
  '<label class="field"><span>Target page</span>'+select(choices,keywordPath,p=>{keywordPath=p;draw()},'Keyword target page')+'</label>'+
  field(data,keywordPath,'Customer searches','long',{rows:12,placeholder:'Add a search phrase',after:()=>{const n=$('#term-count');if(n)n.textContent=String(lines(data[keywordPath]).length)}})+
  '<p><span id="term-count">'+lines(data[keywordPath]).length+'</span> phrases on this page. '+(current?.noindex?'Indexing is disabled for this page.':'Check actual queries in Search Console after launch.')+'</p>'+
  '<div class="actions">'+button('Edit visible page & SEO',()=>go('Pages & SEO',keywordPath),'primary')+button('Download plan',download)+'</div>',
  total+' ideas in the saved or current plan. Search volumes and positions are not estimated.')+
  panel('How to use a phrase','<p>Answer one real buyer question in the relevant page. Add a project example, the scope or what you need for an estimate. Compare clicks and enquiries over time. Avoid copying a list of search terms into website text.</p>');
}
function localSearch(){
 const s=doc.studio;
 const domain=db.review?'https://www.varahacraft.in':s.domain;
 const url=domain+'/?utm_source=google&utm_medium=organic&utm_campaign=gbp';
 const matching=s.phone.replace(/\D/g,'')===s.number;
 return panel('Google Business Profile',
  '<p>'+esc(s.name)+' · '+esc(s.address)+'<br>'+esc(s.phone)+' · '+esc(s.hours)+'</p>'+
  (!matching?'<p>Check that the displayed phone matches the call and WhatsApp number.</p>':'')+
  '<p>'+(s.mapsUrl?'A Google Maps link is set.':'Add a Maps link in Site settings.')+(s.reviewUrl?' A review link is set.':' Add the owner’s review link when available.')+'</p>'+
  '<label class="field"><span>Website link for the profile after launch</span><input readonly value="'+attr(url)+'"></label>'+
  '<p>Use this URL in Google Business Profile to count tagged arrivals separately in Arrival sources. The editor does not change your Google account.</p>'+
  '<div class="actions">'+button('Edit links',()=>go('Site settings'),'mini')+button('Keyword plan',()=>go('Keyword plan'),'mini')+'<a class="button mini" href="https://business.google.com/" target="_blank" rel="noopener noreferrer">Manage on Google</a></div>',
  'Match your real business details on the website and Google Maps.');
}
function searchReport(){
  const visible=db.pages.filter(p=>!p.noindex);
  const errors=[];
  for(const [key,label] of [['title','title'],['desc','description']]){
   const seen=new Map();
   for(const p of visible){
    const value=String(p[key]||'').toLowerCase().trim().replace(/\s+/g,' ');
    if(!value)errors.push([p.path,`Missing ${label}`]);
    else if(seen.has(value))errors.push([p.path,`Same ${label} as ${seen.get(value)}`]);
    else seen.set(value,p.path);
   }
  }
  const missing=doc.projects.filter(v=>!v.alt?.trim()).length+doc.services.filter(v=>!v.alt?.trim()).length+doc.gallery.filter(v=>!v.alt?.trim()).length;
  const info=db.review?'Review site · Search indexing is turned off for this deployment.':'Production settings · Check actual indexing in Google Search Console.';
  return panel('SEO & AI search',`<p>${visible.length} of ${db.pages.length} saved pages included in the production sitemap. ${errors.length?'Review the following items.':'Each included page has a unique title and description.'}</p>
    ${errors.map(([path,issue])=>`<div class="row"><p>${esc(issue)}</p>${button(path,()=>go('Pages & SEO',path),'mini')}</div>`).join('')}
    ${missing?`<p>${missing} project, gallery or service images need descriptions.</p>`:''}
    <p>ChatGPT, Claude and Perplexity search crawlers are ${db.review?'blocked on this review site':doc.studio.aiSearch?'enabled for public business pages':'disabled'}. See Arrival sources for visits with a known referrer. Mentions without a click do not appear here.</p>
    <p>Google-Extended access${!db.review&&doc.studio.geminiServices?' covers service and exhibition pages only.':' is disabled.'} This setting also affects model training outside Google Search.</p>
    <div class="actions">${button('Edit SEO',()=>go('Pages & SEO'),'mini')}${button('Site settings',()=>go('Site settings'),'mini')}<a class="button mini" href="/robots.txt" target="_blank" rel="noopener">Crawler rules</a><a class="button mini" href="https://search.google.com/search-console/" target="_blank" rel="noopener noreferrer">Search Console</a></div>`,info);
 }
function overview(){
 const summary=db.history[0];
 const live=db.history.find(v=>v.status==='published');
 return `<div class="welcome"><div><small>VARAHACRAFT</small><h2>Your website.</h2><p>${summary?'Last saved '+fmt(summary.written_at):'Your first version is ready to customise.'}</p><div class="actions">${button('Edit home page',()=>go('Pages & SEO'),'primary')}<a href="/" target="_blank" rel="noopener" class="button">View website</a></div></div></div>
 <div id="traffic"><p>Loading website activity…</p></div>\n <div class="stats">${[['Pages',db.pages.length,'Pages & SEO'],['Projects',doc.projects.length,'Projects'],['Services',doc.services.length,'Services'],['Media',db.files.length+builtins.length,'Media']].map(([title,n,dest])=>`<button type="button" ${bind(()=>go(dest))}><span>${title}</span><strong>${n}</strong></button>`).join('')}</div>
 ${searchReport()}
 ${localSearch()}
 ${panel('Quick edits',`<div class="quick">${[['Plan a stall','Exhibitions','Edit the gallery, FAQs and city guides'],['Change the home visual','Motion & style','Adjust 3D motion or add a film'],['Update contact details','Site settings','Change email, phone and social links'],['Manage site navigation','Home & menu','Reorder sections and change links']].map(([t,dest,info])=>`<button type="button" ${bind(()=>go(dest))}>${icon(icons[dest])}<span><strong>${t}</strong><small>${info}</small></span></button>`).join('')}</div>`)}
 ${panel('Publishing',`<p>Visitors see ${live?'version '+live.revision:'the original version'}. Editing a draft keeps the visitor view unchanged. Publish applies all changes to this site.</p><div class="actions">${button('View history',()=>go('History'),'mini')}<a href="/sitemap.xml" target="_blank" class="button mini">Sitemap</a></div>`)}`;
}
function backup(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='VarahaCraft-v'+db.revision+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
function historyPage(){
 const restore=id=>confirmAction('Restore as a draft?','This will replace your current edits. Your published site is unchanged until you publish again.',async()=>{
  doc=await call('revision?id='+id);mark();focusIndex={};await save('draft');draw()
 },'Restore draft');
 return panel('Backup',`<div class="actions">${button('Download content',backup)}<label class="upload">Import content<input type="file" accept=".json,application/json" ${bind(async el=>{
  const f=el.files[0];if(!f)return;
  const data=JSON.parse(await f.text());await post('preview',{state:data,path:'/'});
  confirmAction('Import this content?','This replaces your current edits. Preview the draft before publishing.',()=>{doc=data;mark();focusIndex={};draw()},'Import');
 },'change')}></label></div>`,'The JSON file includes your website settings and media references. Keep the original files in Media.')+
 panel('Version history',[...db.history,{revision:0,status:'Original',written_at:null}].map(v=>`<div class="history-row"><div><strong>${v.revision?'Version '+v.revision+' · ':''}${esc(v.status)}</strong><small>${v.written_at?fmt(v.written_at):'Initial site content'}</small></div>${button('Restore draft',()=>restore(v.revision),'mini')}</div>`).join(''),'Reopen a previous version as a new draft.');
}
const screens={'Dashboard':overview,'Enquiries':enquiries,'Assistant':guideSettings,'Pages & SEO':pages,'Keyword plan':keywords,'Home & menu':home,'Motion & style':motion,'Projects':projects,'Services':services,'Exhibitions':exhibitions,'Media':mediaPage,'Site settings':settings,'History':historyPage};
function previewPath(){
 const index=k=>focusIndex[k]||0;
 return tab==='Projects'&&doc.projects[index('projects')]?'/work/'+doc.projects[index('projects')].id+'/':tab==='Exhibitions'?'/exhibitions/':tab==='Services'?'/services/':tab==='Motion & style'||tab==='Home & menu'?'/':page;
}
function draw(){
 events.clear();renderToken++;
 const nav=Object.keys(screens).map(name=>`<button type="button" class="${name===tab?'active':''}" ${bind(()=>go(name))}>${icon(icons[name])}${esc(name)}</button>`).join('');
 app.innerHTML=`<aside><a href="/" class="logo"><img src="/assets/logo.png" alt="VarahaCraft"></a><span class="subhead">Website editor</span><nav>${nav}</nav><div class="side-foot"><a href="/" target="_blank">View website</a>${db.logout?`<a href="${attr(db.logout)}" target="_top">Sign out</a>`:''}</div></aside>
 <main><header><div class="title-line"><h1>${esc(tab)}</h1><small id="status"></small><form action="/admin/logout/" method="post"><button class="quiet mini">Sign out</button></form></div><div class="actions">${button('Preview',()=>preview(previewPath()),'quiet')}${button('Save draft',()=>save('draft'),'save')}${button('Publish',()=>confirmAction('Publish your changes?','This updates the website connected to this editor. All draft changes will become visible together.',()=>save('published'),'Publish now'),'primary save')}</div></header>
 <div class="mobile-nav">${select(Object.keys(screens),tab,v=>go(v),'Editor sections')}</div>
 <article><section id="save-error" class="panel" role="alert" hidden></section>${screens[tab]()}</article></main>`;
 syncStatus();
 if(tab==='Dashboard')traffic(renderToken);
 if(tab==='Enquiries')loadInbox(renderToken);
 if(tab==='Pages & SEO'||tab==='Home & menu')loadFields(tab==='Home & menu',renderToken);
}
async function boot(){
 try{db=await call('state');doc=db.state;draw()}
 catch(e){app.innerHTML=`<div class="loading"><h2>Can’t open the editor</h2><p>${esc(e.message)}</p>${button('Try again',()=>location.reload())}</div>`}
}
boot();
