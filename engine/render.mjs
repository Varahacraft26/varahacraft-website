import photoSizes from "./photo-sizes.mjs";
import {pageMotion} from './motion.mjs';
import {assistant} from './assistant.mjs';
import {fillHome} from './front.mjs';
import {servicePath,servicePages} from './services.mjs';
import {esc,un,htmlData,scriptJSON,pageHead,editorial} from './editorial.mjs';
import {exhibitions} from './exhibitions.mjs';
import {venues} from './venues.mjs';
const icons={
 sparkle:'<path fill="currentColor" stroke="none" d="M12 0c1.25 8.5 3.5 10.75 12 12-8.5 1.25-10.75 3.5-12 12C10.75 15.5 8.5 13.25 0 12 8.5 10.75 10.75 8.5 12 0Z"/>',
 menu:'<path d="M3 8h18M3 16h18"/>', close:'<path d="M5 5l14 14M19 5 5 19"/>',
 grid:'<g fill="currentColor" stroke="none"><rect x="3" y="3" width="7.5" height="7.5" rx="1.25"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.25"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.25"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.25"/></g>',
 play:'<path d="M7 4.8Q7 3.6 8.1 4.3l12 7q1.1.7 0 1.4l-12 7Q7 20.4 7 19.2Z" fill="currentColor" stroke="none"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="3"/>',
 mouse:'<rect x="5" y="1.5" width="14" height="21" rx="7"/><path d="M12 6v4" class="wheel" stroke-width="2.2"/>',
 orbit:'<circle cx="12" cy="12" r="8"/><path d="M6.5 9.25C2.85 11.8.62 14.3 1.3 15.7s6.72.84 12.4-1.54S23.2 8.7 22.6 7.32c-.59-1.29-2.64-1.29-5.1-.9"/>',
 rotate:'<path d="M4 6.7c-1.6.9-2.5 2.2-2.5 3.6 0 3.2 4.7 5.8 10.5 5.8s10.5-2.6 10.5-5.8S17.8 4.5 12 4.5" /><path d="m6 11-4.7-.25.25 4.7M8 19.5h8" />',
 plus:'<path d="M4 12h16M12 4v16"/>',
 mail:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>',
 phone:'<path d="M5.4 2.6 8.2 2l2.1 5.7-2.55 2.2a15 15 0 0 0 6.35 6.35l2.2-2.55 5.7 2.1-.6 2.8c-.4 2-2.1 3.5-4.2 3C10 20 4 14 2.4 6.8c-.5-2.1 1-3.8 3-4.2Z"/>',
 wa:'<path d="M21.6 11.7a9.55 9.55 0 0 1-14.1 8.45L2 21.7l1.54-5.28A9.55 9.55 0 1 1 21.6 11.7Z"/><path fill="currentColor" stroke="none" d="M8 6.5c-2 1.5-1.4 4.2 1.2 7s6.2 4.5 7.6 2.5c.25-.32.6-1.26.45-1.6-.13-.3-2.52-1.56-2.96-1.47-.44.08-1.04 1.38-1.36 1.27-.88-.29-3.05-2.18-3.41-2.92-.24-.5 1.03-.99.95-1.72-.06-.56-1-2.98-1.36-3.11C8.95 6.4 8.25 6.35 8 6.5Z"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15.5 5V3H4a1 1 0 0 0-1 1v11.5h2"/>',
 check:'<path d="m4 12 5 5L20 6" stroke-width="2.5"/>',
 reel:'<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4Z" fill="currentColor" stroke="none"/>'
};
function icon(name,size=20){
 return `<svg class="icon ${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`
}
const flat=s=>s;
const route=id=>id?'/'+id+'/':'/';
export function render(state,requested='/',editing=false){
const {studio,theme,home:order,services,projects,menu,groups,locations,gallery,questions,blocks,pages:custom}=htmlData(state);
const venueAreas=venues.filter(([id])=>!locations.some(l=>l.id===id));
const pages=[],fields=[];
let html='',missing='';
const navlinks=current=>menu.map(({label,href})=>'<a href="'+href+'" '+(route(current)===href.split("#")[0]?'aria-current="page"':'')+'>'+label+'</a>').join('');
const brand=()=>`<a href="/" class="brand" aria-label="${studio.name} home"><img src="${studio.logo==='/assets/logo.png'?'/assets/logo-s.webp':studio.logo}" alt="${studio.name}" width="2727" height="1245" decoding="sync"></a>`;
const wa=`https://wa.me/${studio.number}?text=${encodeURIComponent(state.studio.greeting)}`;
const linkTo=(link,label,cls='')=>`<a href="${link}" rel="noopener noreferrer" target="_blank" class="${cls}">${label}</a>`;
const label=s=>`<div class="kicker"><i></i>${s}</div>`;
const cta=(text='Start a project',href='/contact/',cls='gold')=>`<a class="btn ${cls}" href="${href}">${text}${icon('sparkle',17)}</a>`;
function header(current){return `<a href="#main" class="skip">Skip to content</a>
<header class="topbar" id="topbar">
 <div class="wrap nav-row">
  ${brand()}
  <nav class="main-nav" aria-label="Main">${navlinks(current)}</nav>
  <div class="nav-end">${cta('Request a quote',current==='contact'?'#brief':'/contact/','outline nav-cta')}<button type="button" class="nav-toggle" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-panel">${icon('menu',27)}${icon('close',27)}</button></div>
 </div>
 <nav id="mobile-panel" class="mobile-nav" aria-label="Mobile" hidden>${navlinks(current)}<div class="menu-contact"><a href="/contact/#brief">Request a quote</a><a href="mailto:${studio.email}">${studio.email}</a>${linkTo(wa,'WhatsApp')}</div></nav>
</header>`}
function footer(current){return `<footer class="foot" id="footer">
  <div class="wrap">
   ${current==='contact'||(current===''&&order.some(v=>v.name==='Enquiry'&&v.visible))?'':`<div class="foot-cta"><div>${label('Project enquiries')}<h2>Let’s work <em>together.</em></h2></div>${cta()}</div>`}
   <div class="foot-grid">
    <div>${brand()}<p>Independent creative studio<br>${studio.address}</p></div>
    <div><h3>Explore</h3><nav aria-label="Footer">${navlinks(current)}<a href="/studio/">The studio</a><a href="/about-us/#questions">Common questions</a></nav></div>
    <div><h3>Contact</h3><a href="mailto:${studio.email}">${studio.email}</a><a href="tel:+${studio.number}">${studio.phone}</a><p>${studio.hours}</p></div>
    <div><h3>Connect</h3>${linkTo(wa,'WhatsApp')}${linkTo(studio.instagram,'Instagram')}${studio.linkedin?linkTo(studio.linkedin,'LinkedIn'):''}${studio.mapsUrl?linkTo(studio.mapsUrl,'Google Maps'):''}</div>
   </div>
   <nav class="foot-areas" aria-label="Exhibition stall service areas and venue guides"><a href="/exhibitions/">Exhibition stalls</a>${locations.map(l=>`<a href="/exhibitions/${l.id}/">${l.name}</a>`).join('')}${venueAreas.map(([id,name])=>`<a href="/exhibitions/${id}/">${id==='biec'?'BIEC':name}</a>`).join('')}</nav>
   <div class="foot-legal"><button class="privacy-control" type="button">Visit privacy</button><span>© 2026 ${studio.name}. All rights reserved.</span>${linkTo('/admin/','Admin portal')}</div>
  </div>
 </footer>
 ${studio.floatingWhatsApp!==false?`<a class="wa-float" rel="noopener noreferrer" aria-label="Message VarahaCraft on WhatsApp" target="_blank" href="${wa}">${icon('wa',29)}<span>Chat on WhatsApp</span></a>`:""}
 <dialog class="privacy-dialog"><h3>Visit privacy</h3><p>We count page views, entrances and WhatsApp clicks without storing your name. Allow this browser to count once per day and remember pages in this tab for your project brief?</p><p>We only attach your page list to an enquiry if you select that option in the form. Change your choice here at any time.</p><div><button class="btn outline" type="button" data-consent="no">Skip tracking</button><button class="btn gold" type="button" data-consent="yes">Allow</button></div></dialog>
 <div class="privacy-prompt" hidden><p>Allow daily browser counts and remember pages for your brief?</p><div><button class="privacy-control" type="button">Details</button><button data-consent="no" type="button">No thanks</button><button data-consent="yes" type="button">Allow</button></div></div>`}
function page(id,title,desc,body,options={}){
 const current=id.startsWith("pages/")?id:id.split("/")[0];
 const home=id==='';
 const path=route(id);
 const config=state.seo[path]||{};
 const meta={path,effect:pageMotion(path,config.effect),title:config.title||un(title).replaceAll("VarahaCraft",state.studio.name),desc:config.desc||un(desc).replaceAll("VarahaCraft",state.studio.name),cover:new URL(config.cover||un(options.cover||theme.heroImage),studio.domain).href,noindex:!!config.noindex};
 if(id!=="lost")pages.push(meta);
 if(id==='lost'?(html||requested==='-'):requested!==path)return;
 const extras=blocks.filter(b=>b.page===path&&b.visible);
 const block=b=>`<section class="wrap custom-block block-space ${b.photo||b.video?'with-media':''}"><div>${b.eyebrow?label(b.eyebrow):""}<h2>${b.title}</h2><p>${b.text}</p>${b.href?cta(b.button,b.href,"outline"):""}</div>${b.video?`<video controlslist="nodownload" src="${b.video}" controls playsinline preload="metadata" poster="${b.photo}" aria-label="${b.alt}"></video>`:b.photo?`<img src="${b.photo}" alt="${b.alt}" loading="lazy">`:""}</section>`;
 body=extras.filter(b=>b.top).map(block).join("")+body+extras.filter(b=>!b.top).map(block).join("");
 let output=editorial(header(current)+`<main id="main">${body}</main>`+footer(current)+
 ((home||current==="studio")?`<dialog id="showreel" aria-label="VarahaCraft studio showreel"><div class="reel-bar"><h2>Studio showreel</h2><button class="round" data-close aria-label="Close showreel" autofocus>${icon('close',22)}</button></div><video controls controlslist="nodownload" playsinline preload="none" poster="${studio.poster}" data-movie="${studio.movie}" aria-label="Studio showreel"></video></dialog>`:""),path,state.copy,editing&&id!=="lost",fields);
output=output.replace(/<img\b[^>]*\bsrc="\/assets\/([a-z0-9-]+\.webp)"[^>]*>/g,(tag,name)=>{
  if(!Object.hasOwn(photoSizes,name)||tag.includes('srcset='))return tag;
  const [width,height,variants]=photoSizes[name];
  const candidates=Object.entries(variants).map(([w,f])=>'/assets/'+f+' '+w+'w').join(', ');
  const grid=tag.includes('data-card');
  const slot=grid&&path==='/work/'?'(min-width:1180px) min(28vw,430px), ':'';
  const size=tag.includes('page-photo')?'min(89vw,760px)':slot+'(max-width:740px) min(89vw,510px), (max-width:930px) min(90vw,560px), min(44vw,620px)';
  return tag.replace('<img ',`<img srcset="${candidates}" sizes="${size}" width="${width}" height="${height}" ${tag.includes('decoding=')?'':'decoding="async" '}`);
 });
const content=`<!doctype html>
<html lang="en-IN">
<head>
 <meta charset="utf-8">
 <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
 ${pageHead(state,id,meta,{...options,answers:current==='exhibitions'?Array.from(output.matchAll(/<details(?: open)?><summary>(.*?)<\/summary><p>(.*?)<\/p><\/details>/gs),m=>m.slice(1).map(s=>un(s.replace(/<[^>]+>/g,'').trim()))):[]},editing)}
<link rel="preload" href="/assets/inter.woff2" as="font" type="font/woff2" crossorigin>
 <link rel="preload" href="/assets/PlayfairDisplay.woff2" as="font" type="font/woff2" crossorigin>
 ${(home&&theme.mode==='3D planet'||current==='studio')?'<link rel="preload" as="image" href="'+theme.heroImage+'" '+(theme.heroImage==='/assets/orbit.webp'?'imagesrcset="/assets/orbit-s.webp 960w, /assets/orbit-m.webp 1580w, /assets/orbit.webp 2500w" imagesizes="(max-width:760px) 92vw, 80vw"':'')+' fetchpriority="high">':''}
 ${theme.pageMotion&&theme.transitions&&meta.effect!=="Off"?'<style>@view-transition{navigation:auto}@media(prefers-reduced-motion:no-preference){::view-transition-old(root),::view-transition-new(root){animation-duration:.22s}}@media(prefers-reduced-motion:reduce){::view-transition-group(*){animation:none!important}}</style>':""}
 <link rel="stylesheet" href="/studio.css?v=studio22">
 <script async src="https://www.googletagmanager.com/gtag/js?id=G-4TLLW2415X"></script><script src="/ga.js" defer></script>
 <script src="/studio.js?v=studio21" defer></script>
 ${body.includes('id="stall-form"')?'<script src="/layout.js?v=22" defer></script>':''}
 ${theme.pageMotion&&meta.effect!=='Off'&&theme.transitions?'<script src="/effects.js" defer></script>':''}
 ${home&&body.includes('data-pavilion')?'<script src="/pavilion.js" defer></script>':''}
 ${studio.guideEnabled?'<script src="/orbit.js?v=23" defer></script>':''}
 ${home||current==='studio'?'<script src="/planet.js" defer></script>':''}
 ${(current==='contact'||(home&&body.includes('id="brief-form"')))?'<script src="/brief.js?v=21" defer></script>':''}
</head>
<body data-effect="${theme.pageMotion?meta.effect:'Off'}" class="${studio.markPreviews!==false?'watermarked ':''}${home?'home':'inner'} ${current||'index'}${options.project?' project':''}">
 ${output}
 ${assistant(state,icon)}
</body></html>`;
 if(id==="lost")missing=content;else html=content;
}
function card(p,idx){
 return `<article class="project-card" data-category="${p.category}"><a href="/work/${p.id}/">
  <div class="cover"><img data-card src="${p.asset}" alt="${flat(p.alt)}" style="object-position:${p.position||'center'}" loading="${requested==='/work/'&&idx<2?'eager':'lazy'}" decoding="async">${p.video?`<span class="video-mark">${icon('play',17)} Film</span>`:''}<span class="hover-caption">View project</span></div>
  <div class="caption"><h3>${flat(p.title)}</h3><span>${flat(p.type)}</span></div></a></article>`;
}
const workGrid=items=>`<div class="work-grid">${items.map(card).join('')}</div>`;
const watch=`<button type="button" class="watch" data-watch><span>${icon('play',19)}</span>Watch showreel</button>`;
function orbit(compare=false){
if(!compare&&theme.mode!=="3D planet")return '<div class="scene alternative">'+(theme.mode==="Video"?'<video muted playsinline loop poster="'+theme.heroImage+'" src="'+theme.heroVideo+'"></video>':'<img src="'+theme.heroImage+'" alt="">')+'</div>';
return `<div class="scene${compare?' compare':''}" data-scene>
  <div class="world">
   <img class="poster" alt="" ${theme.heroImage==='/assets/orbit.webp'?'srcset="/assets/orbit-s.webp 960w, /assets/orbit-m.webp 1580w, /assets/orbit.webp 2500w" sizes="(max-width:760px) 92vw, 80vw"':''} src="${theme.heroImage}" fetchpriority="high" width="2500" height="1750">
   <canvas class="sphere" aria-hidden="true"></canvas><img class="rings" width="2500" height="1750" alt="" data-rings="${theme.rings}">
   <canvas class="cosmos" aria-hidden="true"></canvas>
  </div>
  ${compare?`<canvas class="mesh" aria-hidden="true"></canvas><div class="grip" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="44" aria-label="Compare wireframe and final render"><span class="divider"><i></i></span><div class="comparison-labels"><span>Wireframe</span><span>Final render</span></div></div>`:`<div class="grip" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="359" aria-valuenow="0" aria-label="Rotate the 3D planet" aria-description="Drag horizontally or use the left and right keys to spin the planet."></div>`}</div>`}
function motionControl(){return `<button class="motion" type="button" aria-label="Pause motion" title="Pause motion">${icon('pause',17)}${icon('play',17)}</button>`}
const drag=`<span class="drag-label">${icon('rotate',23)}Drag to rotate</span>`;
const hero=`<section class="hero" aria-labelledby="intro-title">
 ${orbit()}
 <div class="wrap hero-center">
  <div class="hero-copy">
   ${label('Independent creative studio · '+studio.address.split(',')[0])}
   <h1 id="intro-title">Exhibition Stall<br>Design &amp; Fabrication<br><em>Across India.</em></h1>
   <p>From 3D layouts to on-site installation in Delhi NCR, Mumbai, Hyderabad and Bengaluru. Our studio also creates brand identities, websites, UGC videos and CGI ads.</p>
   <div class="hero-actions"><a href="${order.some(v=>v.name==='Enquiry'&&v.visible)?'#contact':'/contact/'}" class="btn gold">Request a quote ${icon('sparkle',17)}</a><a href="/work/" class="btn outline">See the work</a></div>
   ${order.some(v=>v.visible&&v.name==='Exhibitions')?'<a class="planner-shortcut" href="/exhibitions/#planner">Plan your exhibition stall ↗</a>':''}
  </div>
 </div>
 <div class="wrap hero-base">
  <a href="#selected" class="scroll-cue">${icon('mouse',21)}Scroll to explore</a>
  ${theme.mode==="3D planet"?'<div class="planet-controls">'+drag+'<span class="control-line"></span>'+motionControl()+'</div>':theme.mode==="Video"?motionControl():""}
 </div>
</section>`;
const proof=projects.filter(p=>p.builtPhoto&&p.service==='exhibition');
const badges=projects.filter(p=>p.clientLogo);
const references=`${badges.length?`<nav class="vc-logos" aria-label="Client projects">${badges.map(p=>`<a href="/work/${p.id}/"><img loading="lazy" src="${p.clientLogo}" alt="${p.title}"></a>`).join('')}</nav>`:''}
${proof.length?`<section class="vc-recent">${label('Exhibition installations')}${workGrid(proof.slice(0,4))}</section>`:''}
${studio.mapsUrl?`<div class="review-links">${linkTo(studio.mapsUrl,'View Google reviews ↗','textlink')}${studio.reviewUrl?linkTo(studio.reviewUrl,'Leave a Google review ↗','textlink'):''}</div>`:''}`;
const selected=`<section class="work-feature wrap section" >
 <div class="section-head"><div>${label('Selected work')}<h2>Recent pulls<br>into <em>orbit.</em></h2><p>Explore product films, brand identities, motion graphics and websites from the studio.</p></div>
 <a class="btn outline" href="/work/">${icon('grid',16)} All projects</a></div>
 ${workGrid(projects.slice(0,4))}${references}</section>`;
const marks={
 brand:'M12 2 22 12 12 22 2 12Z M12 7 17 12 12 17 7 12Z',
 graphics:'M4 20 6 14 17 3 21 7 10 18Z M14 6 18 10 M6 14 10 18',
 web:'M2 4H22V20H2Z M2 9H22 M6 6.5H7 M10 6.5H11 M7 12V17 M11 12H18',
 cgi:'M12 2 21 7V17L12 22 3 17V7Z M3 7 12 12 21 7 M12 12V22',
 motion:'M8 3 22 12 8 21Z M2 8H5 M1 12H5 M2 16H5',
 print:'M6 8V3H18V8 M6 17H2V8H22V17H18 M6 13H18V22H6Z M9 17H15',
 exhibition:'M2 21H22 M4 21V8H20V21 M2 8V3H22V8Z M8 21V15H16V21',
 ugc:'M5 2H19V22H5Z M10 7 15 11 10 15Z M11 19H13'};
function serviceList(full){
  return `<div class="services-list">${services.map((s,i)=>`<details name="services" id="${s.id}"${i===0&&full?' open':''}><summary>${full?'':`<small aria-hidden="true">/ ${String(i+1).padStart(2,'0')}</small>`}<span class="svc-name"><svg class="svc-glyph" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="${Object.hasOwn(marks,s.id)?marks[s.id]:marks.brand}"/></svg>${s.name}</span>${icon('plus',26)}</summary><div class="expanded"><p>${s.summary}</p>
    ${s.skills?`<div class="vc-skills">${s.skills.split(',').map(v=>`<span>${v.trim()}</span>`).join('')}</div>`:''}
    <div class="deliverables"><strong>What you get</strong><p>${s.output}</p></div><div class="inline-links">
     <a class="textlink" href="/contact/?service=${s.id}">Start a brief</a><a class="textlink subtle" href="${servicePath(s.id)}">${s.id==='exhibition'?'Plan a stall':'Explore service'}</a>
     ${linkTo('https://wa.me/'+studio.number+'?text='+encodeURIComponent('Hi '+state.studio.name+', I’m interested in '+un(s.name)+'. Please share details.'),icon('wa',19)+' Enquire on WhatsApp','textlink vc-wa')}</div></div></details>`).join('')}</div>`;
 }
 function sectionServices(full=false){
  if(!full)return `<section class="vc-services vc-pad" id="services"><div class="wrap"><div class="vc-section-title"><div>${label('What we do')}<h2>One studio.<br><em>Infinite</em> output.</h2></div><div><p>Choose a service to see what’s included, explore examples or talk to the team on WhatsApp.</p><a class="textlink" href="/services/">All services</a></div></div>${serviceList(false)}</div></section>`;
  return `<section class="service-section"><div class="wrap"><div class="service-showcase">
   <div class="service-photo">${services.map((s,i)=>`<img data-service="${s.id}" src="${s.photo}" alt="${s.alt||s.name}" style="object-position:${s.focus||'center'}" loading="${i===0?'eager':'lazy'}" class="${i===0?'active':''}">`).join('')}</div>
   ${serviceList(true)}</div></div></section>`;
 }
const expo=exhibitions({studio,locations,gallery,questions,page,cta,label,icon,theme,showModel:theme.stall360&&order.some(v=>v.visible&&v.name==='Exhibitions')});
const heading=(category,title,info)=>`<div class="wrap intro-page">${label(category)}<h1>${title}</h1>${info?`<p>${info}</p>`:''}</div>`;
page('work','Our Work | VarahaCraft','Browse the VarahaCraft portfolio by service, from CGI films and brand identities to client websites, print and social campaigns.',
heading('Portfolio','Our <em>work.</em>','')+`<section class="wrap archive" aria-label="Portfolio">
 <div class="filters"><div class="choices" role="group" aria-label="Filter projects">${Object.entries(groups).map(([id,name])=>`<button type="button" data-filter="${id}" aria-pressed="${id==='all'}">${flat(name)}</button>`).join('')}</div>
 <span class="result-count" role="status">${projects.length} projects</span></div>
 ${workGrid(projects)}${studio.showConcept?`<aside class="work-stall" id="stall-concept"><div class="pair" data-sketch><canvas aria-hidden="true"></canvas><img loading="lazy" src="/assets/lumora.webp" width="1200" height="800" alt="LUMORA corner stall concept with a curved teal fascia and amber pendant lights"><i></i><span>Line study</span><span>3D render</span><input type="range" min="0" max="100" value="38" aria-label="Compare line study and 3D render"></div><div>${label('LUMORA · Studio concept')}<h2>Light on <em>display.</em></h2><p>Drag to explore a 6 × 4 m corner stall. Two open sides lead visitors past the pendant lights to a quieter meeting area.</p><p>AI-generated design study for a fictional brand.</p>${cta('Plan a similar stall','/exhibitions/#planner')}</div></aside>`:''}<div class="vc-archive-end"><h2>Your brand could be <em>next.</em></h2>${cta()}</div></section>`,{cover:projects[0]?.asset});
for (let [k,p] of projects.entries()){
 const next=projects[(k+1)%projects.length];
 const back=`/work/?filter=${p.category}`;
 const preview=p.video?`<video controls controlslist="nodownload" playsinline src="${p.video}" preload="metadata" poster="${p.asset}" aria-label="${flat(p.title)}"></video>`:`<img src="${p.asset}" alt="${flat(p.alt)}" fetchpriority="high">`;
 page(`work/${p.id}`,`${p.title} | ${studio.name}`,p.detail,`<div class="wrap case-page">
  <nav class="crumbs" aria-label="Project path"><a href="/work/">Work</a><span>/</span><a href="${back}">${flat(groups[p.category])}</a></nav>
  <article class="case">
   <div class="case-text">${p.clientLogo?`<img class="client-logo" src="${p.clientLogo}" alt="${flat(p.title)} logo">`:''}${label(flat(p.type))}<h1>${flat(p.title)}<em>.</em></h1><p>${p.detail}</p>
   <dl><dt>Scope</dt><dd>${flat(p.craft)}</dd><dt>Format</dt><dd>${p.format}</dd></dl>
   ${[['Challenge',p.challenge],['Approach',p.approach],['Outcome',p.outcome]].filter(([,v])=>v).map(([title,body])=>`<div class="case-note"><h3>${title}</h3><p>${body}</p></div>`).join('')}
   <div class="case-actions"><a class="btn gold" href="/contact/?project=${p.id}">Plan a similar project</a>
   <a class="textlink" href="${servicePath(p.service)}">${services.find(v=>v.id===p.service)?.short||"Service details"}</a>
   ${p.link?linkTo(p.link,'Visit live site','textlink'):''}</div>
   </div>
   <div class="case-image ${p.category==='ugc'?'portrait':''}">${preview}</div>${p.builtPhoto?`<section class="compare-build"><h2>Design to <em>installation.</em></h2><div class="pair"><img loading="lazy" src="${p.asset}" alt="${flat(p.title)} design"><img loading="lazy" src="${p.builtPhoto}" alt="${flat(p.title)} installed"><i></i><span>3D design</span><span>On site</span><input type="range" value="50" min="0" max="100" aria-label="Reveal finished installation"></div><p>Drag to compare the design with the finished work.</p></section>`:''}
  </article>
  <section class="next"><a class="textlink subtle" href="/work/">All work</a><a class="next-title" href="/work/${next.id}/"><small>Next project</small>${flat(next.title)}</a></section>
 </div>`,{project:true,cover:p.asset})
}
page('services','Creative Services | VarahaCraft','Choose 3D ads, CGI product visuals, graphic design, brand identity, UGC, websites, motion design, print, installation or full exhibition stall design, fabrication and installation.',
heading('Creative services','What we <em>do.</em>','VarahaCraft designs brands and websites, produces 3D product ads and UGC videos, and builds exhibition stalls. Choose a service to see examples and what to send for a quote.')+sectionServices(true)+`<section class="wrap help"><div><h2>Where to <em>start?</em></h2><p>Choose a goal and we’ll suggest a service for your brief.</p></div><a class="btn outline" href="/contact/#brief">Find my service ${icon('sparkle',17)}</a></section>`,{cover:services[0]?.photo});
servicePages({services,projects,heading,workGrid,page,cta,label,studio});
const process=[
 ['Discover','We start with your audience, the product and the one thing you want someone to do next. Together we agree on deliverables, channels and timing.'],
 ['Design','You review a visual direction early. That might be a storyboard, a set of materials for a product render or a wireframe for a site.'],
 ['Animate & build','We animate the product, develop the website or fabricate your stand. You can review motion tests, page previews or material samples before final production.'],
 ['Deliver','We check the details at their final size, from mobile crops and video exports to colour and bleed on a printed panel. Then we hand over the agreed files or launch the website.']
];
const steps=`<div class="steps">${process.map(([name,desc])=>`<article>${icon('sparkle',20)}<h3>${name}</h3><p>${desc}</p></article>`).join('')}</div>`;
page('studio','The Studio & Our Process | VarahaCraft',`Meet VarahaCraft, an independent creative studio in ${studio.address}, and see how a project moves from a first brief to delivery.`,
`<section class="studio-hero">
 ${orbit(true)}
 <div class="wrap">
  <div class="studio-intro">
   ${label(studio.address)}<h1>Inside the<br><em>studio.</em></h1>
   <p>We’re VarahaCraft, an independent team working across exhibition design, fabrication, 3D, branding and the web.</p><p>A product launch might need a film, a landing page and a custom-built exhibition stall. We work on them together, so the colours, materials and message stay consistent.</p>
   <div class="hero-actions">${watch}${motionControl()}</div>
  </div>
 </div></section>
 <section class="wrap process section" id="process">
 <div>${label('Our process')}<h2>How we <em>work.</em></h2></div>
 ${steps}
 </section>
 <section class="wrap studio-work"><div class="section-head"><h2>From the <em>studio.</em></h2><a class="btn outline" href="/work/">All projects</a></div>${workGrid(projects.length>=7?[projects[5],projects.at(-1)]:projects.slice(-2))}</section>`);
const goals=[...services.map(s=>[s.id,s.goal]),['other','Something else']];
const data={projects:state.projects.map(({id,title,service})=>({id,title,service})),services:state.services.map(({id,name,ask})=>({id,name,ask})),name:state.studio.name,email:state.studio.email,phone:state.studio.number};
const form=`<section class="wrap contact-layout">
  <div class="contact-info">
   ${label('Contact the studio')}
   <h1>Let’s <em>talk.</em></h1>
   <p>Contact ${studio.name} for a quote. For an exhibition stall, include the city, event dates, stall size and open sides. For a creative project, share the format, deadline and reference files.</p>
   <div class="contact-links">
    <a href="mailto:${studio.email}">${icon('mail',22)}${studio.email}</a>
    <a href="tel:+${studio.number}">${icon('phone',22)}${studio.phone}</a>
    ${linkTo(wa,icon('wa',22)+'Chat on WhatsApp')}
    ${linkTo('https://wa.me/'+studio.number+'?text='+encodeURIComponent('Hi '+state.studio.name+', please call me back on this number about my project. My preferred time is '),icon('phone',22)+'Request a callback via WhatsApp')}
   </div><div class="address"><p>${studio.address}</p><p>${studio.hours}</p>${studio.mapsUrl?'<p>'+linkTo(studio.mapsUrl,'View our Google Business Profile','textlink')+'</p>':''}${studio.reviewUrl?'<p>'+linkTo(studio.reviewUrl,'Leave a Google review','textlink')+'</p>':''}</div>
  </div>
  <div class="brief" id="brief">
   <div class="brief-top"><span>Project brief</span><span id="progress" role="status">Step 1 of 3</span></div><div class="meter"><i></i></div>
   <form id="brief-form" novalidate>
    <div class="brief-step" id="purpose">
     <h2>What’s your goal?</h2>
     <p>Pick the closest match. You can add more services in the next step.</p>
     <div class="goals">${goals.map(([id,goal])=>`<button type="button" data-goal="${id}">${goal}${icon('plus',19)}</button>`).join('')}</div>
    </div>
    <div class="brief-step" id="details" hidden>
     <h2>Tell us about it.</h2>
     <p id="recommendation"></p>
     <div id="ref-project" hidden><span></span><button type="button" aria-label="Remove reference project">${icon('close',17)}</button></div>
     <fieldset><legend>Services</legend><div class="service-picks">
      ${[...services,{short:'Other',id:'other'}].map(s=>`<label><input type="checkbox" name="service" value="${s.id}"><span>${flat(s.short)}</span></label>`).join('')}
     </div></fieldset>
     <label class="field">Project details <textarea name="message" rows="4" required maxlength="900" id="message"></textarea></label>
     <div class="field-row">
      <label class="field">Your name <input name="name" id="name" autocomplete="name" required maxlength="65" placeholder="Full name"></label>
      <label class="field">Timeline (optional)<input name="timeline" id="timeline" maxlength="70" placeholder="e.g. In four weeks"></label>
     </div>
     <div class="field-row">
      <label class="field">Company (optional)<input name="company" autocomplete="organization" maxlength="90" placeholder="Brand or company"></label>
      <label class="field">Email<input type="email" name="reply" autocomplete="email" maxlength="120" placeholder="you@company.com"></label>
      <label class="field">Phone / WhatsApp<input type="tel" name="phone" autocomplete="tel" maxlength="28" placeholder="+91"></label>
      <p class="vc-help">Share your email, phone number or both so we can reply.</p>
     </div>
     <div class="attachments"><div class="attach-title"><span>Attachments (optional)</span><span id="file-count"></span></div>
      <label id="drop-area"><input type="file" id="client-files" multiple aria-label="Attach files" accept=".jpg,.jpeg,.png,.gif,.webp,.avif,.heic,.heif,.pdf,.txt,.csv,.docx,.xlsx,.pptx,.mp4,.mov"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" aria-hidden="true"><path d="m20 11-8.5 8.5a6 6 0 0 1-8.5-8.45L12 2.6a4 4 0 0 1 5.65 5.66l-9 8.99a2 2 0 0 1-2.83-2.83L14 6.25"/></svg><span>Choose files or drop them here</span></label>
      <small>Images, PDFs, Office files, text, MP4 or MOV. Up to 8 files, 10 MB each and 25 MB total.</small>
      <ul class="file-list" id="file-list"></ul><div id="file-error" role="alert"></div>
     </div>
     <label class="trap" aria-hidden="true">Leave blank<input name="website" tabindex="-1" autocomplete="off"></label>
     <label id="share-pages" hidden><input type="checkbox" id="share-journey">Include my arrival source and the pages I viewed in this tab with my enquiry.</label>
     <p id="form-error" class="form-error" role="alert"></p>
     <div class="step-actions"><button class="textlink subtle" type="button" data-back="0">Change goal</button><button type="submit" class="btn gold">Review brief</button></div>
    </div>
    <div class="brief-step" id="review" hidden>
     <h2>Review your brief.</h2><p id="review-note">Send your brief and any attachments directly to VarahaCraft. We’ll use your contact details to reply about this project.</p>
     <div class="summary"><p id="summary-text"></p><button type="button" class="textlink" id="copy-brief">${icon('copy',17)}<span aria-live="polite">Copy brief</span></button></div>
     <ul class="file-list" id="review-files"></ul>
     <p id="shared-pages" hidden></p>
     <button class="btn gold" id="send-brief" type="button">Send enquiry ${icon("sparkle",16)}</button>
     <progress id="transfer" hidden value="0" max="100"></progress>
     <p id="send-status" role="status"></p>
     <p id="follow-label">Or send the text directly</p>
     <div class="submit-actions" id="follow-actions"><a class="btn outline" id="wa-brief" target="_blank" rel="noopener noreferrer">${icon('wa',19)}Open WhatsApp</a><a class="btn outline" id="email-brief">${icon('mail',18)}Open email</a></div>
     <div class="step-actions"><button type="button" class="textlink subtle" data-back="1">Edit brief</button><button type="button" class="textlink subtle" id="download-brief">Save as text</button><a class="textlink" href="/contact/" id="start-over" hidden>New brief</a></div>
    </div>
   </form>
   <script type="application/json" id="brief-data">${JSON.stringify(data).replaceAll('<','\\u003c')}</script>
   <noscript>Choose one of the direct contact options to discuss your project.</noscript>
  </div>
 </section>`;
page('contact',`Contact VarahaCraft in ${studio.address.split(',')[0]} | Request a Quote`,'Send your project brief, photos and PDF files to VarahaCraft. Request a quote for an exhibition stall, 3D film, branding or website.',
 form);
const restored=fillHome({studio,services,theme,locations,icon,label,cta,page,watch,servicePath,steps});
 const homeForm=form.replace('<h1>Let’s <em>talk.</em></h1>','<h2>Tell us about<br>your <em>project.</em></h2>').replace('class="wrap contact-layout"','class="wrap contact-layout vc-pad" id="contact"').replace('href="/contact/" id="start-over"','href="/#contact" id="start-over"');
 const sections={Intro:hero,...restored,Exhibitions:expo,Portfolio:selected,Services:sectionServices(),Enquiry:homeForm};
 const active=order.filter(v=>v.visible&&Object.hasOwn(sections,v.name));
 const hasIntro=active.some(v=>v.name==='Intro');
 const contentHome=active.map((v,i)=>(i>0&&active[i-1].name==='Intro'?'<div id="selected"></div>':'')+sections[v.name]).join('');
 page('','VarahaCraft | Exhibition Stall Design, Fabrication & 3D Ads','Exhibition stall design, fabrication and branding in Delhi NCR, Mumbai, Hyderabad and Bengaluru. Explore VarahaCraft’s 3D ads, product CGI, brand identity and website design.',
 (hasIntro?'':`<h1 class="wrap vc-home-title">${studio.name}</h1>`)+contentHome.replace('href="#selected"',contentHome.includes('id="selected"')?'href="#selected"':'href="#footer"'));

page('lost','Page not found | VarahaCraft','Return to the studio or browse our work.',
`<div class="wrap missing">${label('404')}<h1>Page not <em>found.</em></h1><div class="hero-actions"><a class="btn gold" href="/">Back home</a><a href="/work/" class="textlink">View work</a></div></div>`);

for (const p of custom)page("pages/"+p.id,p.title+" | "+studio.name,p.text,heading(p.eyebrow,p.title,p.text)+(p.video?'<video controlslist="nodownload" class="wrap page-photo" src="'+p.video+'" controls playsinline poster="'+p.photo+'" aria-label="'+p.alt+'"></video>':p.photo?'<img class="wrap page-photo" src="'+p.photo+'" alt="'+p.alt+'">':"")+(p.href?'<div class="wrap">'+cta(p.button,p.href)+'</div>':''),{cover:p.photo});
return {html:html||missing,found:!!html,pages,fields};
}
