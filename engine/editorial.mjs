import {servicePath} from './services.mjs';
import {safeURL} from './model.mjs';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const un=s=>String(s).replaceAll('&quot;','"').replaceAll('&gt;','>').replaceAll('&lt;','<').replaceAll('&amp;','&');
const scriptJSON=x=>JSON.stringify(x).replaceAll('<','\\u003c');
function htmlData(o){
 if(typeof o==="string")return esc(o);
 if(Array.isArray(o))return o.map(htmlData);
 if(o&&typeof o==="object")return Object.fromEntries(Object.entries(o).map(([k,v])=>[k,htmlData(v)]));
 return o;
}
function schema(state,id,config,opts,meta){
 const {studio,locations,projects,services,questions}=state;
 const {title,desc,cover,path}=meta,domain=studio.domain,url=domain+path;
 const ref=key=>({"@id":domain+"/#"+key});
 const area=locations.map(l=>({"@type":l.id==="delhi-ncr"?"AdministrativeArea":"City",name:l.name,...(l.id==="mumbai"?{alternateName:"Bombay"}:l.id==="bengaluru"?{alternateName:"Bangalore"}:{})}));
 const org={"@type":"Organization",...ref("studio"),name:studio.name,url:domain+"/",logo:new URL(studio.logo,domain).href,email:studio.email,telephone:"+"+studio.number,areaServed:area,sameAs:[studio.instagram,studio.linkedin,studio.mapsUrl].filter(Boolean),hasOfferCatalog:{"@type":"OfferCatalog",name:"Services",itemListElement:services.map(v=>({"@type":"Offer",itemOffered:{"@type":"Service",name:v.name,url:domain+servicePath(v.id)}}))}};
 org.address=studio.address;
 org.contactPoint=[{"@type":"ContactPoint",contactType:"Project enquiries",url:domain+"/contact/",email:studio.email,telephone:"+"+studio.number}];
 if(studio.hours==='Mon to Sat, 10 am to 7 pm IST. Sunday closed'||studio.hours==='Mon to Sat, 9 am to 6 pm IST. Sunday closed'){
  const late=studio.hours.includes('10 am');
  org.contactPoint[0].hoursAvailable={'@type':'OpeningHoursSpecification',dayOfWeek:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map(v=>'https://schema.org/'+v),opens:late?'10:00':'09:00',closes:late?'19:00':'18:00'};
 }
 org.knowsAbout=services.map(s=>s.name);
 for(const offer of org.hasOfferCatalog.itemListElement){
  const item=offer.itemOffered;
  item.provider=ref('studio');
  item['@id']=item.url+'#service';
  if(item.url===domain+'/exhibitions/')item.areaServed=area;
 }
 const graph=[org,{"@type":"WebSite",...ref("site"),url:domain+"/",name:studio.name,publisher:ref("studio"),inLanguage:"en-IN"}];
 const page={"@type":id==="about-us"?"AboutPage":id==="contact"?"ContactPage":"WebPage","@id":url+"#page",url,name:title,description:desc,inLanguage:"en-IN",isPartOf:ref("site"),publisher:ref("studio"),image:cover};
 if(['','about-us','contact'].includes(id))page.mainEntity=ref('studio');
 if(id==='services')page.mainEntity={"@type":"ItemList",numberOfItems:services.length,itemListElement:services.map((s,i)=>({"@type":"ListItem",position:i+1,name:s.name,url:domain+servicePath(s.id)}))};
 graph.push(page);
 if(id){
  const pieces=[["Home","/"]];
  if(id.includes("/")&&!id.startsWith("pages/"))pieces.push(id.startsWith("work/")?["Work","/work/"]:id.startsWith("services/")?["Services","/services/"]:["Exhibitions","/exhibitions/"]);
  pieces.push([title.split(" | ")[0],path]);
  page.breadcrumb={"@id":url+"#breadcrumbs"};
  graph.push({"@type":"BreadcrumbList",...page.breadcrumb,itemListElement:pieces.map(([name,link],i)=>({"@type":"ListItem",position:i+1,name,item:domain+link}))});
 }
 if(opts.service){
  const offer=services.find(s=>s.id===opts.service);
  page.mainEntity={"@type":"Service","@id":url+"#service",provider:ref("studio"),name:offer.name,description:desc,url,serviceType:config.serviceType||offer.name,image:cover};
 }
 if(opts.exhibition){
  page.mainEntity={"@type":"Service","@id":url+"#service",provider:ref("studio"),name:opts.city?title.split(" | ")[0]:services.find(s=>s.id==="exhibition")?.name||title.split(" | ")[0],description:desc,url,serviceType:config.serviceType||"Exhibition stall design, fabrication and branding",areaServed:opts.city?area[locations.findIndex(v=>v.id===opts.city)]:area};
 }
 if(opts.answers?.length){page.hasPart=opts.answers.map(([name,text])=>({"@type":"Question",name,acceptedAnswer:{"@type":"Answer",text}}));graph.push({"@type":"FAQPage","@id":url+"#faq",mainEntity:page.hasPart})}
 if(opts.project){const project=projects.find(p=>id==="work/"+p.id);page.mainEntity={"@type":"CreativeWork",name:project.title,description:desc,creator:ref("studio"),image:cover,url,genre:project.type}}
 return {"@context":"https://schema.org","@graph":graph};
}
function pageHead(state,id,meta,opts,edit){
 const {studio,theme}=state;
 const config=state.seo[meta.path]||{};
 const {title,desc,cover,path}=meta;
 const robots=(edit||meta.noindex||id==="lost")?"noindex, nofollow":"index, follow, max-image-preview:large, max-video-preview:-1, max-snippet:-1";
 const url=esc(studio.domain+path);
 return `<title>${esc(title)}</title>
 <meta name="description" content="${esc(desc)}">
 <meta name="author" content="${esc(studio.name)}"><meta name="copyright" content="${esc(studio.name)}">
 <meta name="robots" content="${robots}">
 <link rel="canonical" href="${url}">
 ${studio.verification?`<meta name="google-site-verification" content="${esc(studio.verification)}">`:""}
 <meta name="theme-color" content="${theme.background}">
 <meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
 <meta property="og:site_name" content="${esc(studio.name)}"><meta property="og:locale" content="en_IN">
 <meta property="og:url" content="${url}"><meta property="og:image" content="${esc(cover)}">
 <meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
 <link rel="icon" href="${esc(studio.favicon==='/assets/logo.png'?'/assets/logo-s.webp':studio.favicon||studio.logo)}">
 <script type="application/ld+json">${scriptJSON(schema(state,id,config,opts,meta))}</script>
 <script type="application/json" id="motion-settings">${scriptJSON(theme)}</script>
 <style>:root:root{--gold:${theme.accent};--bg:${theme.background};--fg:${theme.text};--gray:${theme.body};--speed:${theme.fade}ms}.world{filter:brightness(${theme.contrast}%)}${theme.transitions?"":"*,:before,:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}"}${theme.hover?"":".project-card:hover img,.project-card:hover .cover,.watch:hover span{transform:none!important}"}${studio.logo==="/assets/logo.png"?"":".brand.brand img{width:100%;height:100%;object-fit:contain;inset:0;filter:none}"}</style>`;
}
// Editorial overrides apply to visible text, attribute values and links, never to raw markup or script.
function editorial(body,path,copy,editing,fields){
 let scope="Shared",element="Text";
 const seen=new Set();
 function value(original,kind){
  if(!original.trim()||/^[./·]$/.test(original.trim()))return original;
  const text=un(original.trim());
  const key=JSON.stringify([scope,kind,text]);
  const next=Object.hasOwn(copy,key)?copy[key]:text;
  if(kind==="Link"&&!safeURL(next))throw new Error("Use a relative link or an HTTPS address.");
  if(editing&&!seen.has(key)){
   fields.push({key,scope,kind,label:kind==="Text"?element:kind,text,value:next});
   seen.add(key);
  }
  return original.replace(original.trim(),()=>esc(next));
 }
 return body.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<svg\b[^>]*>[\s\S]*?<\/svg>|<[^>]+>|[^<]+/gi,t=>{
  if(t.startsWith("<script")||t.startsWith("<svg"))return t;
  if(t.startsWith("<")){
   if(t.startsWith("<main "))scope=path;
   if(t.startsWith("</main"))scope="Shared";
   const tag=t.match(/^<(\w+)/)?.[1];
   if(tag)element=({a:"Link label",p:"Paragraph",button:"Button",h1:"Headline",h2:"Heading",h3:"Subheading",label:"Form label",summary:"Question",em:"Highlighted text",option:"Option",br:"New line"})[tag]||"Text";
   return t.replace(/ (href|alt|placeholder|aria-label|aria-description|title)="([^"]*)"/g,(_,key,val)=>` ${key}="${value(val,key==="href"?"Link":key)}"`);
  }
  return value(t,"Text");
 });
}

function sitemap(domain,pages){return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${pages.filter(v=>!v.noindex).map(p=>`<url><loc>${esc(domain+p.path)}</loc><image:image><image:loc>${esc(p.cover)}</image:loc></image:image></url>`).join("\n")}\n</urlset>`}
export {esc,un,scriptJSON,htmlData,pageHead,editorial,sitemap};
