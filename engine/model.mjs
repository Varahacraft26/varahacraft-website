import {districts,venues} from './venues.mjs';
import {keywordPlan,googleLink,mapsListing} from './search-plan.mjs';
import {presets} from './motion.mjs';
import {servicePath} from './services.mjs';
import {projects,services,groups,studio} from '../studio-data.mjs';
const bengaluru={id:"bengaluru",name:"Bengaluru",area:"Bengaluru (Bangalore), including the BIEC exhibition grounds",venue:"Bangalore International Exhibition Centre",link:"https://www.biec.in/exhibition_complex",photo:"/assets/stall-corner.webp",tip:"At BIEC on Tumkur Road, match your stand number to the hall and level on the organiser’s plan. Before placing a live demo, ask where underfloor connections for power, air or water will reach your stall.",example:"A 6 × 6 m island stall",layout:"Use a central display spine for the main products and keep a clear approach from all four aisles. A recessed counter gives staff room to talk to visitors while the product demonstration continues on the opposite side.",request:"Send the hall, level, stand number, equipment sizes and service connection points. Include the show dates and the organiser’s installation schedule."};
function restoreHome(s){
  if(s.contentVersion>=3)return;
  const titles={brand:'Branding',graphics:'Graphic Design',web:'Website Design',cgi:'3D CGI Advertising',motion:'Motion Graphics',exhibition:'Exhibition Stalls',ugc:'UGC Ads'};
  const skills={brand:'Brand strategy, naming, art direction, logo design, brand guidelines',graphics:'Campaigns, social media, editorial design, packaging, key visuals',web:'UI and UX design, 3D and WebGL, e-commerce, development',cgi:'Product films, CGI visuals, 3D animation, VFX, rendering',motion:'Brand films, explainers, social loops, title design, 2D and 3D motion',exhibition:'3D layouts, stall fabrication, branding, on-site installation',ugc:'Product demonstrations, scripts, vertical video, social campaigns'};
  for(const item of s.services){
   item.ribbon??=titles[item.id]||item.name;
   item.skills??=skills[item.id]||'';
   if(item.id==='cgi'&&item.name==='3D ads & product visuals')item.name='3D CGI advertising & product visuals';
  }
  if(!s.services.some(v=>v.id==='print'))s.services.push({
   id:'print',name:'Print & installation',short:'Print & installation',ribbon:'Print & Installation',skills:'Large-format printing, exhibition graphics, signage, outdoor advertising, print production',
   photo:'/assets/work-install.webp',focus:'center',alt:'Gold lettering on an illuminated installation with visitors in the foreground',ref:'golden-chamber',
   summary:'We take wall graphics, shop signs and outdoor campaigns from artwork to installation. We check the surface, scale and viewing distance before preparing the print files.',
   output:'Large-format prints, exhibition panels, shopfront signage, vinyl graphics and installation',
   goal:'Print and install graphics',ask:'Where will the graphics go? Send dimensions, photos of the surface, the installation city and the date you need them fitted.'
  });
  for(const item of s.projects)if((item.id==='golden-chamber'&&item.service==='exhibition')||(item.id==='midnight-billboard'&&item.service==='graphics'))item.service='print';
  const standard=s.services.map(v=>v.id).join(',')==='exhibition,cgi,brand,ugc,web,graphics,motion,print';
  if(standard)s.services=['brand','graphics','web','cgi','motion','print','exhibition','ugc'].map(id=>s.services.find(v=>v.id===id));
  if(!s.menu.some(v=>v.href==='/about-us/'))s.menu.splice(1,0,{label:'About Us',href:'/about-us/'});
  const studio=s.menu.find(v=>v.href==='/studio/'&&v.label==='Studio');
  if(studio){studio.label='Process';studio.href='/studio/#process'}
  if(s.studio.address==='New Delhi, India')s.studio.address='New Delhi, Delhi 110001, India';
  const add=(after,...names)=>{
   const k=s.home.findIndex(v=>v.name===after);
   s.home.splice(k<0?s.home.length:k+1,0,...names.filter(n=>!s.home.some(v=>v.name===n)).map(name=>({name,visible:true})));
  };
  if(s.home.map(v=>v.name).join(',')==='Intro,Exhibitions,Portfolio,Services')s.home.splice(2,2,s.home[3],s.home[2]);
  add('Intro','Highlights','Ribbon','About Us');
  add('Portfolio','Showreel');
  add('Showreel','Process','Promise','Enquiry');
  s.theme.ribbonMotion=true;
  s.theme.ribbonSeconds=34;
  s.contentVersion=3;
 }
// Remove project dependencies together, retaining uploaded assets and prior revisions.
function removeProject(state,id){
 const index=state.projects.findIndex(p=>p.id===id);
 if(index<0)return false;
 const path='/work/'+id+'/';
 const pointsTo=value=>{
  if(!value)return false;
  try{
   const link=new URL(value,state.studio.domain);
   return link.origin===state.studio.domain&&(link.pathname.replace(/\/+$/,'')+'/'===path||
    (link.pathname.replace(/\/+$/,'')==='/contact'&&link.searchParams.get('project')===id));
  }catch{return false}
 };
 state.projects.splice(index,1);
 for(const v of state.services)if(v.ref===id)v.ref=state.projects.find(p=>p.service===v.id)?.id||'';
 state.menu=state.menu.filter(m=>!pointsTo(m.href));
 if(!state.menu.length)state.menu.push({label:'Home',href:'/'});
 state.blocks=state.blocks.filter(b=>b.page!==path);
 for(const b of [...state.blocks,...state.pages])if(pointsTo(b.href))b.href='/work/';
 for(const p of state.projects)if(pointsTo(p.link))p.link='';
 for(const k of Object.keys(state.copy)){
  const [scope,kind,original]=JSON.parse(k);
  if(scope===path||kind==='Link'&&(pointsTo(original)||pointsTo(state.copy[k])))delete state.copy[k];
 }
 delete state.seo[path];
 if(state.keywordPlan)delete state.keywordPlan[path];
 return true;
}
function upgrade(s){
 if(!s.contentVersion){
  if(!s.locations.some(l=>l.id==="bengaluru"))s.locations.push({...bengaluru});
  for(const item of [...s.services,...s.questions])for(const k of ["summary","answer"])if(item[k])item[k]=item[k].replace("Delhi NCR, Mumbai and Hyderabad","Delhi NCR, Mumbai, Hyderabad and Bengaluru");
  s.contentVersion=2;
 }
 s.studio.floatingWhatsApp??=true;
 restoreHome(s);
 if(!s.searchVersion){
  if(['New Delhi, Delhi 110001, India','New Delhi, India'].includes(s.studio.address))s.studio.address='Delhi NCR, India';
  if(s.studio.hours==='Mon to Sat, 9 am to 6 pm IST')s.studio.hours='Mon to Sat, 10 am to 7 pm IST. Sunday closed';
  s.searchVersion=1;
 }
 s.studio.linkedin??=studio.linkedin;
 s.studio.mapsUrl??=mapsListing;
 if(s.searchVersion===1){
  if(!s.studio.reviewUrl&&s.studio.number==='919911139009')s.studio.reviewUrl='https://g.page/r/CehwWzURx07-EBM/review';
  s.searchVersion=2;
 }
 s.studio.reviewUrl??='';
 s.keywordPlan??=keywordPlan();
 if(!s.ncrGuides){
  for(const city of districts)if(!s.locations.some(v=>v.id===city.id))s.locations.push({...city});
  const terms=keywordPlan();
  for(const [key,value] of Object.entries(terms))if(/noida|mandapam|yashobhoomi|india-expo-mart|biec/.test(key))s.keywordPlan[key]??=value;
  s.ncrGuides=true;
 }
 // One-time migration: enable the free, consent-based Orbit AI design adviser.
 // After this version is saved, the owner can switch it off in Admin as usual.
 if(s.aiGuideVersion!==1){s.studio.aiGuide=true;s.aiGuideVersion=1;}
 if(!s.portfolioVersion){
  const old=s.projects.find(p=>p.id==='expo-maker'&&p.title==='The Expo Maker'&&p.asset==='/assets/site-expomaker.webp');
  if(old)removeProject(s,old.id);
  s.portfolioVersion=1;
 }
 if(s.exhibitionCategoryVersion!==1){
  s.groups.exhibition??='Exhibitions';
  for(const project of s.projects)if(project.service==='exhibition')project.category='exhibition';
  s.exhibitionCategoryVersion=1;
 }
 s.studio.manualDomain??=false;
 s.studio.geminiServices??=true;
 s.studio.aiSearch??=true;
 s.studio.markPreviews??=true;
 s.studio.guideEnabled??=true;
 s.studio.guideGreet??=true;
 s.studio.guideIntro??='Welcome to '+s.studio.name+'!';
 s.theme.guideRoam??=true;
 s.theme.stall360??=true;
 s.theme.stallReveal??=true;
 s.theme.planner3D??=true;
 s.studio.showEvents??=true;
 s.studio.showConcept??=true;
 s.theme.stallAutoplay??=true;
 s.theme.stallSeconds??=26;
 s.theme.pageMotion??=true;
 s.studio.guideName??='Orbit';
 s.studio.guideWelcome??='How can I help with your project? Ask about our services, prices or exhibition stalls.';
 s.guideAnswers??=[];
 s.theme.reveals??=true;
 s.theme.cardDepth??=true;
 s.theme.guideMotion??=true;
 return s;
}
const locations=[
{id:"delhi-ncr",name:"Delhi NCR",area:"Delhi, Noida, Greater Noida and Gurugram",venue:"India Expo Centre & Mart",link:"https://indiaexpomart.com/interactive-venue-map/",photo:"/assets/stall-corner.webp",tip:"For a show in Greater Noida, start with the hall number. Match the organiser’s stall plan to the hall map before you choose the front of the stand. A prominent panel facing the registration hall may be invisible to visitors arriving from the next hall.",example:"A 6 × 4 m corner stall",layout:"Keep both aisles open, set a sample counter just inside the shorter side and put the meeting table against the shared wall. Show the main product on the 6 m side and repeat the logo around the corner.",request:"Send the hall and stand number, both aisle directions and a plan marking any pillars. For a Delhi venue, include the organiser’s hall plan for that show."},
{id:"mumbai",name:"Mumbai",area:"Mumbai and the surrounding exhibition venues",venue:"Bombay Exhibition Centre",link:"https://nesco.in/exhibitions",photo:"/assets/stall-front.webp",tip:"At the Bombay Exhibition Centre in Goregaon, check the assigned hall and the route for unloading display units. Work from the height limit in your exhibitor manual. The height of the building alone won’t tell you how high the fascia can go.",example:"A 3 × 6 m single-entry stall",layout:"With 3 m of frontage, a full-width reception counter can block the only entrance. Place a slim counter along one side, lead visitors past the product display and use the rear wall for storage and meeting space.",request:"Send the hall, the width that faces the aisle, the load-in window and the size of your largest display item. Include the graphics deadline if a partner in Mumbai is printing the panels."},
{id:"hyderabad",name:"Hyderabad",area:"Hyderabad, including the HITEX exhibition grounds",venue:"HITEX",link:"https://hitex.co.in/assets/downloads/HITEX_Layout.pdf",photo:"/assets/stall-detail.webp",tip:"At HITEX, locate the booked hall or outdoor area on the venue layout. Confirm the entry gate and setup window for your show before planning the delivery sequence. For a machine demonstration, mark where the equipment needs to arrive before the surrounding panels go in.",example:"An 8 × 5 m demonstration stall",layout:"Place the machine where visitors can watch from inside the stand. Leave a clear route to a separate discussion table, and plan the graphics around the sightline to the demo. Confirm floor loading and utility connections with the organiser.",request:"Share the hall, equipment footprint, power needs, delivery time and an estimate of the audience for each demonstration."}
];
const gallery=[
 {name:"Corner",photo:"/assets/stall-corner.webp",alt:"Two open aisles frame a navy and gold VarahaCraft stall with a lit fascia and timber fins",video:""},
 {name:"Front",photo:"/assets/stall-front.webp",alt:"Front elevation showing the fascia, reception counter and meeting area",video:""},
 {name:"Interior",photo:"/assets/stall-detail.webp",alt:"Closer view of the display wall, seating and illuminated counter",video:""}
];
const questions=[
 {question:"Can you design and fabricate the full exhibition stall?",answer:"Yes. VarahaCraft plans the space, creates the 3D design, fabricates the stand and coordinates graphics and installation in Delhi NCR, Mumbai and Hyderabad."},
 {question:"Can you work with our existing stall?",answer:"Yes. Share the stand drawing and the exact print sizes. We can design and install the fascia, wall graphics, product panels and signs separately."},
 {question:"How much does a stall cost?",answer:"The estimate depends on floor area, open sides, material finishes, lighting, furniture, screen requirements and the installation window. Send your floor plan and show dates so we can quote for your specific build."},
 {question:"What do you need before designing?",answer:"A floor plan, hall and stand number, organiser’s manual, brand artwork and product dimensions are a good start. Tell us whether the priority is demonstrations, meetings or a product display."}
];
const goals={cgi:"Launch a product",brand:"Build a brand identity",ugc:"Run social ads",web:"Create or update a website",graphics:"Design a campaign",motion:"Animate a brand",exhibition:"Design or brand an exhibition stall"};
function initial(){
 const image=name=>`/assets/${name}.webp`;
 const products=projects.map(p=>({link:"",position:"center",...p,asset:image(p.asset),video:p.video?`/assets/${p.video}`:""}));
 const offers=services.map(s=>({focus:"center",...s,photo:image(s.photo),goal:goals[s.id]}));
 const exhibit=offers.pop();
 offers.unshift({...exhibit,name:"Exhibition stall design & fabrication",short:"Exhibition stalls",photo:gallery[0].photo,alt:gallery[0].alt,ref:"",summary:"We design and fabricate exhibition stalls in Delhi NCR, Mumbai and Hyderabad. Review a 3D layout, choose the finishes and plan the installation with us. Already have a stand? We also handle graphics and branding separately.",output:"Floor plans, 3D stall designs, fabrication, fascia, wall graphics and on-site installation",ask:"Share your city, dates, venue, stall size and open sides. Do you need full fabrication or branding for an existing stand?"});
 return upgrade(structuredClone({
  studio:{...studio,manualDomain:false,geminiServices:true,markPreviews:true,name:"VarahaCraft",logo:"/assets/logo.png",favicon:"/assets/logo.png",poster:image("hero-poster"),movie:"/assets/showreel.mp4",domain:"https://www.varahacraft.in",greeting:"Hi VarahaCraft, I’d like to discuss a project.",verification:""},
  projects:products,services:offers,groups,locations,gallery,questions,
  menu:[["Home","/"],["Work","/work/"],["Exhibitions","/exhibitions/"],["Services","/services/"],["Studio","/studio/"],["Contact","/contact/"]].map(([label,href])=>({label,href})),
  theme:{accent:"#ffc168",background:"#060607",text:"#faf9f6",body:"#bcbcbf",speed:1,particles:990,parallax:true,autoplay:true,transitions:true,hover:true,fade:230,mode:"3D planet",heroImage:image("orbit"),heroVideo:"/assets/showreel.mp4",texture:image("geology"),rings:image("rings"),initialAngle:0,contrast:100},
  home:["Intro","Exhibitions","Portfolio","Services"].map(name=>({name,visible:true})),
  pages:[],blocks:[],seo:{},copy:{}
 }));
}
function safeURL(s){
 return typeof s==="string"&&(!s || /^([/?#](?![\\/])|https:\/\/[^/\s]|mailto:[^/?]|tel:\+?\d)/.test(s)&&!/[\\<>"\u0000-\u0020]/.test(s));
}
function validate(s){
 const fail=m=>{throw new Error(m)};
 const slug=x=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x);
 const keys=["projects","services","locations","pages"];
 const required=(item,...list)=>list.forEach(k=>{if(typeof item[k]!=="string"||!item[k].trim())fail(`Please complete ${k} in ${item.title||item.name||item.id||"your settings"}.`)});
 if(!s?.studio||!s.theme||!s.seo||!s.copy||!s.groups)fail("This is not a VarahaCraft backup.");
 function scan(x,key="",depth=0){
  if(depth>7||["__proto__","prototype","constructor"].includes(key))fail("Unsupported content structure.");
  if(typeof x==="string"){
   if(x.length>32000)fail("Split long text into smaller blocks.");
   if(["href","link","photo","logo","asset","movie","poster","favicon","heroImage","heroVideo","texture","rings","video","instagram","cover","builtPhoto","clientLogo"].includes(key)&&!safeURL(x))fail(`Use a valid URL starting with / or https:// for ${key}.`);
   if(["position","focus"].includes(key)&&!/^[a-z0-9. %()-]*$/i.test(x))fail("Please use a position such as center or 50% 40%.");
   if(["id","category","service","ref"].includes(key)&&x!==""&&!slug(x))fail("Use lowercase words with hyphens in IDs.");
  }else if(x&&typeof x==="object"){for(const [k,v] of Object.entries(x))scan(v,k,depth+1)}
  else if(!["boolean","number"].includes(typeof x))fail("Invalid setting.");
 }
 scan(s);
 if(typeof s.studio.linkedin!=='string'||(s.studio.linkedin&&!/^https:\/\/(?:www\.)?linkedin\.com\/company\/[a-z0-9_-]+\/?$/i.test(s.studio.linkedin)))fail("Use a LinkedIn company URL such as https://www.linkedin.com/company/varahacraft/ or leave it blank.");
 if(!googleLink(s.studio.mapsUrl)||!googleLink(s.studio.reviewUrl,true))fail("Use a Google Maps or Google review share link.");
 if(!s.keywordPlan||typeof s.keywordPlan!=='object'||Array.isArray(s.keywordPlan)||Object.keys(s.keywordPlan).length>100)fail("Check the keyword plan.");
 for(const [path,text] of Object.entries(s.keywordPlan)){
  if(!/^\/(?:[a-z0-9-]+\/){0,2}$/.test(path)||typeof text!=='string'||text.length>5500)fail("Check the page and keep its keyword notes under 5,500 characters.");
 }
 if(typeof s.studio.aiSearch!=='boolean'||typeof s.studio.geminiServices!=='boolean'||typeof s.studio.markPreviews!=='boolean')fail("Check the content protection controls.");
 for(const [key,val] of Object.entries(s.groups))if(typeof val!=='string'||!slug(key))fail('Invalid portfolio filters.');
 for(const [key,item] of Object.entries(s.seo)){
  if(!/^\/(?:[a-z0-9-]+\/){0,2}$/.test(key)||!item||Array.isArray(item)||typeof item!=='object')fail("Check page search settings.");
 }
 for(const [key,v] of Object.entries(s.copy)){
  const [scope,kind]=JSON.parse(key);
  if(!scope||typeof v!=='string'||(kind==='Link'&&!safeURL(v)))fail("Check the link URL. Use / for site links or https:// for external links.");
 }
 if(s.home.filter(v=>v.visible).length===0)fail("Keep at least one home page section visible.");
 for(const [k,entry] of Object.entries(s.seo)){
  if(entry.effect&&!presets.includes(entry.effect))fail('Choose an available page animation.');
  if(entry.cover&&!/^(https:\/\/|\/[^/])/.test(entry.cover))fail("Check the share image on "+k);
 }
 for(const k of ["projects","pages","services","locations","blocks","menu","questions","gallery","home"]){
  if(!Array.isArray(s[k]))fail("This is not a valid backup.");
 }
 if(!["3D planet","Video","Image"].includes(s.theme.mode))fail("Choose a valid home visual.");
 if(!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/i.test(s.studio.domain))fail("Use a complete HTTPS domain without a trailing slash.");
 if(!/^\d{8,15}$/.test(s.studio.number)||!/^[^\s<>?@"]+@[^\s<>?@"]+\.[a-z]+$/i.test(s.studio.email))fail("Check the WhatsApp country code and your email.");
 required(s.studio,"logo","name","phone","poster","movie");
 for(const k of ["accent","background","text","body"])if(!/^#[0-9a-f]{6}$/i.test(s.theme[k]))fail("Check your colours.");
 for(const k of ["speed","particles","fade","initialAngle","contrast"])if(!Number.isFinite(s.theme[k])||s.theme[k]<0||s.theme[k]>3000)fail("Check your motion settings.");
 for(const k of keys){
  const ids=new Set();
  for(const item of s[k]){
   if(!slug(item.id)||ids.has(item.id))fail(`Duplicate or invalid URL name in ${k}.`);
   ids.add(item.id);
  }
 }
 if(s.locations.some(v=>v.id==='stall-cost-guide'||venues.some(([id])=>v.id===id)))fail('Use another URL name. The quote guide already uses this one.');
 if(new Set(s.services.map(v=>servicePath(v.id))).size!==s.services.length)fail('Two services use the same URL. Choose a different service ID.');
 required(s.studio,"guideName","guideWelcome","guideIntro");
 if(s.studio.guideIntro.length>90)fail("Keep the welcome heading under 91 characters.");
 if(s.studio.guideName.length>26||s.studio.guideWelcome.length>400)fail("Use up to 26 characters for the assistant name and 400 for the greeting.");
 if([s.studio.guideEnabled,s.studio.guideGreet,s.theme.guideRoam,s.theme.reveals,s.theme.cardDepth,s.theme.guideMotion].some(v=>typeof v!=='boolean'))fail("Check the effect and assistant settings.");
 if(!Array.isArray(s.guideAnswers)||s.guideAnswers.length>40)fail("Add up to 40 assistant answers.");
 for(const item of s.guideAnswers){required(item,'question','answer');if(item.question.length>140||item.answer.length>700||(item.keywords||'').length>250)fail("Keep questions under 140 characters, keywords under 250 and answers under 700.");}
 if([s.studio.aiGuide,s.studio.showConcept,s.studio.showEvents,s.theme.planner3D,s.theme.stallReveal,s.theme.stall360,s.theme.stallAutoplay,s.theme.pageMotion].some(v=>typeof v!=='boolean')||!Number.isFinite(s.theme.stallSeconds)||s.theme.stallSeconds<10||s.theme.stallSeconds>90)fail('Set a valid motion option and a 10 to 90 second rotation.');
 if(!Number.isFinite(s.theme.ribbonSeconds)||s.theme.ribbonSeconds<12||s.theme.ribbonSeconds>90||typeof s.theme.ribbonMotion!=='boolean')fail("Check the ribbon controls.");
 if(new Set(s.home.map(v=>v.name)).size!==s.home.length)fail("Each homepage section can appear once.");
 if(!s.gallery.length||!s.locations.length||!s.menu.length)fail("Keep at least one gallery view, service area and menu item.");
 if(!s.services.some(v=>v.id==="exhibition"))fail("The stall planner needs the exhibition service.");
 for(const item of s.projects){
  required(item,"title","asset","alt","detail");
  if(!Object.hasOwn(s.groups,item.category)||!s.services.some(v=>v.id===item.service))fail(`Set a valid service and filter on ${item.title}.`);
 }
 for(const v of s.services)required(v,"name","short","photo","goal");
 for(const v of s.locations)required(v,"name","photo");
 for(const v of s.gallery)required(v,"name","photo");
 for(const v of s.pages)required(v,"title");
 for(const v of s.menu)required(v,"label","href");
 for(const id of Object.keys(s.groups))if(!slug(id))fail("Invalid filter.");
 if(s.theme.mode==="Video")required(s.theme,"heroVideo");
 required(s.theme,"heroImage","texture","rings");
 if(new TextEncoder().encode(JSON.stringify(s)).length>850000)fail("Content is over 850 KB. Shorten text or reduce the number of pages.");
}
export {removeProject,upgrade,initial,validate,safeURL};
