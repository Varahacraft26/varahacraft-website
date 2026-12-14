import {runInNewContext} from 'node:vm';
import {readFileSync} from 'node:fs';
import {gate,safeResponse,crawlRules,safeJSON} from './engine/security.mjs';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {handler} from './engine/site.mjs';
async function tests(){
 const drafts=[],assets=[];
 const owner={authorize:()=>true,limit:64*1024*1024,latest:live=>drafts.slice().reverse().find(d=>!live||d.status==='published'),assets:()=>assets,history:()=>drafts,version:id=>drafts.find(d=>d.revision===id),save:v=>v.revision===drafts.length+1&&!!drafts.push(v),upload:f=>assets.push(f)};
 const make=(path,options={})=>new Request('https://www.varahacraft.in'+path,options);
 const read=async path=>handler(make(path),owner);
 const submit=(path,data)=>handler(make('/api/cms/'+path+'/',{method:'POST',headers:{'x-studio-editor':'1','content-type':'application/json'},body:JSON.stringify(data)}),owner);
 const cms=await (await read('/api/cms/state/')).json();
 const {state,pages}=cms;
 const map=await (await read('/sitemap.xml')).text();
 const paths=pages.map(p=>p.path);
 assert.equal(paths.length,34);
 {
 const plan=state.keywordPlan;
 assert.equal(state.studio.reviewUrl,'https://g.page/r/CehwWzURx07-EBM/review');
 assert((await (await read('/contact/')).text()).includes('href="'+state.studio.reviewUrl+'"'));
 const disabledLink=structuredClone(state);
 disabledLink.studio.reviewUrl='';
 const disabledHtml=await (await submit('preview',{state:disabledLink,path:'/contact/'})).json();
 assert(disabledHtml.html&&!disabledHtml.html.includes(state.studio.reviewUrl));
 assert.equal(Object.keys(plan).length,14);
 assert.equal(new Set(Object.values(plan).join('\n').split('\n')).size,118);
 for(const path of Object.keys(plan))assert(paths.includes(path),path);
 const test=structuredClone(state);
 const sentinel='Private editor note 2468';
 test.keywordPlan['/']=sentinel;
 test.studio.reviewUrl='https://g.page/r/example/review';
 const repo={...owner,latest:()=>({revision:1,status:'published',document:JSON.stringify(test)})};
 assert((await (await handler(make('/api/cms/state/'),repo)).text()).includes(sentinel));
 assert.equal((await handler(make('/api/cms/state/'),{...repo,authorize:()=>false})).status,403);
 const badProfile=structuredClone(state);
 badProfile.studio.mapsUrl='https://www.google.com.fake.test/maps/invalid';
 assert.equal((await submit('preview',{state:badProfile,path:'/'})).status,400);
 for(const path of [...paths,'/robots.txt','/sitemap.xml','/keywords/']){
   const res=await handler(make(path),repo),html=await res.text();
   assert(!html.includes(sentinel)&&!html.includes('keywordPlan')&&!html.includes('exhibition stall kaise banwaye Delhi'),path);
   if(path==='/keywords/')assert.equal(res.status,404);
   if(path==='/contact/')assert(html.includes(test.studio.reviewUrl));
   if(paths.includes(path)){
    assert(html.includes(state.studio.mapsUrl)&&html.includes('Delhi NCR, India')&&!html.includes('110001'),path);
    assert(html.includes('10 am to 7 pm IST. Sunday closed'));
    const org=JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph'][0];
    assert(org.sameAs.includes(state.studio.mapsUrl));
    assert.equal(org.contactPoint[0].hoursAvailable.dayOfWeek.length,6);
    assert.equal(org.contactPoint[0].hoursAvailable.closes,'19:00');
   }
 }
 const rows=[];
 const count=await handler(make('/api/visit/',{method:'POST',headers:{'Content-Type':'application/json','x-vc-form':'1'},body:JSON.stringify({path:'/',type:'view',entry:true,source:'Google Business Profile'})}),{countVisits:(_,events)=>rows.push(...events)});
 assert.equal(count.status,200);
 assert.deepEqual(rows[1],['entry','Google Business Profile']);
 console.log('Private keyword plan, Maps links, hours, protected notes and Google Business Profile attribution passed.');
 }
 const originalHome=(await (await read('/')).text());
 for(const token of ['vc-ribbon','About Us','/about-us/','Print &amp; installation','vc-facts','vc-play','id="process"','id="brief-form"','id="client-files" multiple','name="phone"','/brief.js','/services/print-and-installation/'])assert(originalHome.includes(token),token);
 assert.equal(state.services.length,8);
 assert.equal(state.projects.length,15);
assert.equal(new Set(pages.map(v=>v.effect)).size,34);
 assert(originalHome.includes('id="exhibition-stalls"')&&originalHome.includes('data-pavilion')&&originalHome.includes('src="/assets/pavilion.png"'));
 assert(existsSync('public/assets/pavilion-art.webp'));
 const flat=structuredClone(state);flat.theme.stall360=false;flat.seo['/']={effect:'Off'};
 const plain=await (await submit('preview',{state:flat,path:'/'})).json();
 assert(!plain.html.includes('data-pavilion')&&!plain.html.includes('/pavilion.js')&&!plain.html.includes('/effects.js'));
 flat.seo['/']={effect:'Spotlight'};
 assert((await (await submit('preview',{state:flat,path:'/'})).json()).html.includes('data-effect="Spotlight"'));
 const scene=readFileSync('public/pavilion.js','utf8').split('// Browser only')[0];
 const engine=runInNewContext(scene+'\n({pavilion,software})');
 const mesh=engine.pavilion();
 assert(mesh.length>24000&&mesh.length%24===0&&mesh.every(Number.isFinite));
 const draw=engine.software(mesh,new Uint8ClampedArray(1024*1024*4).fill(255),150,100);
 const frontPixels=Buffer.from(draw(0));
 assert(!Buffer.from(draw(180)).equals(frontPixels));assert(Buffer.from(draw(360)).equals(frontPixels));
 for(let a=0;a<360;a+=10){
  const frame=draw(a);
  let visible=0;
  for(let i=3;i<frame.length;i+=4)if(frame[i]){
   visible++;
   const x=(i>>2)%150,y=Math.floor((i>>2)/150);
   assert(x>0&&x<149&&y>0&&y<99,'Cropped model at '+a);
  }
  assert(visible>1600,'Incomplete geometry at '+a);
 }
 const guideInfo=JSON.parse(originalHome.match(/id="guide-info">(.+?)<\/script>/)[1]);
 const makeGuide=runInNewContext(readFileSync('public/orbit.js','utf8')+'\nmakeGuide',{URLSearchParams});
const navigation=makeGuide(guideInfo,'/');
 const commands=[
  ['Open our work','/work/'],['Take me to the about us page','/about-us/'],['Mumbai ke stalls dikhao','/exhibitions/mumbai/'],['Delhi ka page kholo','/exhibitions/delhi-ncr/'],['Bangalore exhibitions dikhao','/exhibitions/bengaluru/'],['open hyderabad stall planner','/exhibitions/hyderabad/#planner'],['go to the contact page','/contact/'],['Open website design','/services/website-design/'],['Show me your process','/studio/#process'],['Open services','/services/'],['Open home','/'],['Open showreel','/work/studio-showreel/'],['Open cost guide','/exhibitions/stall-cost-guide/']
 ];
 for(const [command,url] of commands)assert.equal(navigation.answer(command).navigate,url,command);
 for(const question of ['Mumbai mein stall ka cost kya hai?','2 open sides','do not open services','Open https://example.org','Where is your contact page?','Who are you?','Open admin','what are your opening hours?'])assert(!navigation.answer(question).navigate,question);
 for(const item of guideInfo.services)assert.equal(navigation.answer('Open '+item.short).navigate,item.href,item.short);
 for(const [,url] of navigation.answer('Find a page').links)assert(paths.includes(url.split('#')[0]),url);
 assert(originalHome.includes('Welcome to VarahaCraft!'));
 assert(originalHome.includes('id="bot-welcome"'));
 assert.equal(navigation.answer('360 stall dikhao').navigate,'/#exhibition-stalls');
 assert((await (await read('/exhibitions/')).text()).includes('href="/#exhibition-stalls"'));
 assert.equal(makeGuide(guideInfo,'/').answer('Review link bhejo').links[0][1],state.studio.reviewUrl);
 assert.equal(makeGuide(guideInfo,'/').answer('Google reviews').links[0][1],state.studio.mapsUrl);
 const chat=makeGuide(guideInfo,'/');
 assert(chat.answer('Plan a stall').options.includes('Mumbai'));
 assert(chat.answer('Bombay').text.includes('Mumbai'));
 assert(chat.answer('6 × 4 m').text.includes('24 m²'));
 const plan=chat.answer('2 open sides');
 const target=new URL(plan.links[0][1],state.studio.domain);
 assert.equal(target.searchParams.get('service'),'exhibition');
 assert.equal(target.searchParams.get('plan'),'Mumbai · 6 × 4 m = 24 m² · 2 open sides');
 assert(chat.answer('kitna kharcha hoga?').text.includes('cost'));
 assert.equal(chat.answer('show me work').links[0][1],'/work/');
 assert(chat.answer('10ft x 5ft').text.includes('50 ft²'));
 assert(chat.answer('Bangalore').text.includes('Bengaluru'));
 assert(chat.answer('दिल्ली में स्टॉल बनाते हैं?').text.includes('Delhi NCR'));
 assert(chat.answer('HITEX').text.includes('Hyderabad'));
 assert(chat.answer('What is the weather?').text.includes('confirmed'));
 for(const service of guideInfo.services){
  const reply=makeGuide(guideInfo,'/').answer(service.short+' quote');
  assert(reply.links.some(([,url])=>url.includes('?service='+service.id)),service.id);
 }
 guideInfo.custom.push({question:'Can I visit?',keywords:'appointment,visit',answer:'By appointment'});
 assert.equal(chat.answer('Book an appointment').text,'By appointment');
 const classic=structuredClone(state);classic.contentVersion=2;
 classic.services=classic.services.filter(s=>s.id!=='print');
 classic.menu=classic.menu.filter(m=>m.href!=='/about-us/');
 classic.home=classic.home.filter(v=>['Intro','Services','Portfolio','Exhibitions'].includes(v.name));
 classic.studio.email='demo@example.com';
 const oldRepo={...owner,latest:()=>({document:JSON.stringify(classic)})};
 const upgraded=await (await handler(make('/api/cms/state/'),oldRepo)).json();
 assert.equal(upgraded.state.services.length,8);
 assert.equal(upgraded.state.home.length,11);
 assert.equal(upgraded.state.studio.email,classic.studio.email);
 const toggled=structuredClone(state);
 toggled.home.find(v=>v.name==='Ribbon').visible=false;
 toggled.home.find(v=>v.name==='Enquiry').visible=false;
 toggled.studio.guideEnabled=false;
 const off=await (await submit('preview',{state:toggled,path:'/'})).json();
 assert(!off.html.includes('bot-launch')&&!off.html.includes('/orbit.js'));
 assert(!off.html.includes('vc-ribbon')&&!off.html.includes('brief.js'));
 const review={...owner,review:true,hostedDomain:'https://review.example.org'};
 const staging=await (await handler(make('/'),review)).text();
 assert(staging.includes('name="robots" content="noindex, follow"'));
 assert(staging.includes('rel="canonical" href="https://review.example.org/"'));
 assert((await (await handler(make('/sitemap.xml'),review)).text()).includes('https://review.example.org/services/'));
 assert.equal(gate(make('/services/',{headers:{'user-agent':'Googlebot'}})),null);
 assert.equal(gate(make('/work/',{headers:{'user-agent':'GPTBot'}})).status,403);
 assert.equal(gate(make('/api/visit/',{method:'POST',headers:{origin:'https://example.org'}})).status,403);
 const adminResponse=safeResponse(make('/admin/'),await read('/admin/'));
 assert(adminResponse.headers.get('Cache-Control').includes('no-store'));
 assert(adminResponse.headers.get('Content-Security-Policy').includes("frame-ancestors 'none'"));
 await assert.rejects(safeJSON(make('/test',{method:'POST',body:'{"data":1}'}),5));
 const rules=await (await read('/robots.txt')).text();
 assert(rules.includes('Sitemap: '+state.studio.domain+'/sitemap.xml'));
 assert(rules.includes('User-agent: Google-Extended\nDisallow: /\nAllow: /services/\nAllow: /exhibitions/'));
 const group=(txt,bot)=>txt.split('\n\n').find(g=>g.split('\n').includes('User-agent: '+bot));
 assert(!group(crawlRules(state.studio.domain,false),'Google-Extended').includes('Allow:'));
 const block=await (await handler(make('/robots.txt'),review)).text();
 const testDoc=structuredClone(state);
 const configRepo={...owner,latest:()=>({revision:1,status:'published',document:JSON.stringify(testDoc)})};
 const publicPaths=paths.filter(p=>/^\/(?:$|about-us\/|contact\/|exhibitions\/|services\/)/.test(p));
 assert.equal(publicPaths.length,17);
 for(const agent of ['OAI-SearchBot','PerplexityBot','Claude-SearchBot']){
  const get=p=>make(p,{headers:{'user-agent':'Mozilla/5.0 (compatible; '+agent+'/1.0)'}});
  assert(group(rules,agent).includes('Allow: /services/'));
  assert(!group(block,agent).includes('Allow:'));
  assert(!group(crawlRules(state.studio.domain,true,false),agent).includes('Allow:'));
  for(const p of publicPaths){
   assert.equal(gate(get(p)),null);
   const visible=await handler(get(p),owner);
   assert.equal(visible.status,200);
   const content=await visible.text();
   assert(content.includes(state.studio.email)&&content.includes(state.studio.number));
  }
  for(const p of ['/work/','/api/cms/state/','/admin/','/media/photo.jpg','/assets/stall-front.webp'])assert.equal(gate(get(p)).status,403);
  assert.equal((await handler(get('/exhibitions/'),review)).status,403);
  testDoc.studio.aiSearch=false;
  assert.equal((await handler(get('/services/'),configRepo)).status,403);
  testDoc.studio.aiSearch=true;
  testDoc.seo['/services/']={noindex:true};
  assert.equal((await handler(get('/services/'),configRepo)).status,403);
  delete testDoc.seo['/services/'];
 }
 for(const agent of ['GPTBot','ClaudeBot','CCBot'])assert.equal(gate(make('/services/',{headers:{'user-agent':agent}})).status,403);
 const qna=await (await read('/about-us/')).text();
 for(const text of ['id="questions"','What does VarahaCraft do?',...state.locations.map(c=>c.name)])assert(qna.includes(text));
 console.log('AI search access checked on 17 production pages for each search crawler. Review, disabled, media and private routes excluded.');
 const links=new Map();
 assert(paths.includes('/exhibitions/bengaluru/'));
 assert((await (await read('/contact/')).text()).includes('id="client-files" multiple'));
 for(const item of ['inbox','stats','attachment'])assert.equal((await handler(make('/api/cms/'+item+'/'),{authorize:()=>false})).status,403);
 assert.equal(new Set(pages.map(p=>p.title)).size,pages.length);
 assert.equal(new Set(pages.map(p=>p.desc)).size,pages.length);
 assert.equal((map.match(/<loc>/g)||[]).length,pages.length);
 assert.equal((await read('/bad-page/')).status,404);
 assert.equal((await handler(make('/admin/'),{authorize:()=>false})).status,403);
 assert.equal((await handler(make('/api/cms/state/'),{authorize:()=>false})).status,403);
 assert.equal((await handler(make('/api/cms/save/',{method:'POST'}),owner)).status,403);
 let refs=0;
 for(const {path,effect} of pages){
  const resp=await read(path);assert.equal(resp.status,200);
  const html=await resp.text();
  assert(map.includes('<loc>'+state.studio.domain+path+'</loc>'));
  assert(!html.includes('undefined'),path);
  assert(html.includes('data-effect="'+effect+'"')&&html.includes('src="/effects.js"'),path);
  assert.equal(html.includes('src="/pavilion.js"'),path==='/');
  assert(html.includes('class="wa-float"'),path);
  assert(html.includes('<link rel="canonical" href="'+state.studio.domain+path+'">'));
  const data=JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
  const [org,site,webpage]=data['@graph'];
  assert.equal(org.contactPoint[0].telephone,'+'+state.studio.number);
  assert.equal(org.contactPoint[0].email,state.studio.email);
  assert.equal(org.hasOfferCatalog.itemListElement.length,state.services.length);
  if(path==='/contact/')assert.equal(webpage['@type'],'ContactPage');
  if(path==='/services/')assert.equal(webpage.mainEntity.numberOfItems,8);
  for(const city of state.locations)if(path==='/exhibitions/'+city.id+'/')assert.equal(webpage.mainEntity.areaServed.name,city.name);
  links.set(path,Array.from(html.matchAll(/href="(\/[^"]*)"/g),m=>m[1].split(/[?#]/)[0]));
  if(path.startsWith("/services/")&&path!=="/services/")assert.equal(data["@graph"][2].mainEntity["@type"],"Service");
  assert.equal(data['@graph'][2].url,state.studio.domain+path);
  assert.equal(html.match(/<h1\b/g)?.length,1,path);
  assert(!html.includes('noindex'));
  for(const match of html.matchAll(/(?:href|src|poster|data-movie|data-rings)="(\/[^"]*)"/g)){
   const p=match[1].split(/[?#]/)[0];
   assert(paths.includes(p)||p==='/admin/'||existsSync('public'+p),path+' broken link '+p);refs++;
  }
 }
 const found=new Set(['/']);
 for(const path of found)for(const linked of links.get(path)||[])if(paths.includes(linked))found.add(linked);
 assert.deepEqual(paths.filter(v=>!found.has(v)),[]);
 const admin=await (await submit('preview',{state,path:'/'})).json();
 const edit=admin.fields.find(f=>f.text==='Design with');
 state.copy[edit.key]='Test <headline> & more';
 state.theme.speed=1.7;
 const draft=await submit('save',{state,status:'draft',revision:0});
 assert.equal(draft.status,200);assert(!(await (await read('/')).text()).includes('Test &lt;'));
 assert.equal((await submit('save',{state,status:'published',revision:0})).status,409);
 const file='test.mp4';
 const upload=await handler(make('/api/cms/upload/?name='+file,{method:'PUT',body:'0123456789',headers:{'Content-Length':'10','Content-Type':'video/mp4','x-studio-editor':'1'}}),owner);
 assert.equal(upload.status,201);assert.equal(assets.length,1);
 state.pages.push({id:'test',title:'More work',eyebrow:'Campaign',text:'Page text',video:'',photo:'',href:''});
 state.seo['/work/']={noindex:true};
 state.gallery[0].video='/media/'+assets[0].key;
 assert.equal((await submit('save',{state,status:'published',revision:1})).status,200);
 const front=await (await read('/')).text();
 assert(front.includes('Test &lt;headline&gt; &amp; more'));assert(front.includes('"speed":1.7'));
 assert((await (await read('/exhibitions/')).text()).includes(assets[0].key));
 assert((await (await read('/pages/test/')).text()).includes('More work'));
 assert(!(await (await read('/sitemap.xml')).text()).includes('varahacraft.in/work/</loc>'));
 state.menu[0].href="javascript:void(0)";
 assert.equal((await submit('save',{state,status:'published',revision:2})).status,400);
 console.log(paths.length+' pages, '+refs+' internal references, structured data, permissions, drafts, revisions, publishing, media, assistant, 360° framing, animation profiles, extra pages and search controls passed.');
}
await tests()
