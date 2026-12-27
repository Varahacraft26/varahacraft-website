const excludedAgents=['GPTBot','ClaudeBot','CCBot','Bytespider','Meta-ExternalAgent','Amazonbot','Applebot-Extended','cohere-ai','Diffbot','AI2Bot','anthropic-ai','YouBot','PetalBot','ImagesiftBot','omgili','FacebookBot','Timpibot','MistralAI-User'];
const agentPattern=new RegExp('(?:^|[^a-z0-9_-])(?:'+excludedAgents.join('|')+')(?:$|[^a-z0-9_-])','i');
const answerAgents=['OAI-SearchBot','ChatGPT-User','Claude-SearchBot','Claude-User','PerplexityBot','Perplexity-User','Googlebot','Bingbot'];
const searchAgent=new RegExp('(?:^|[^a-z0-9_-])(?:'+answerAgents.join('|')+')(?:$|[^a-z0-9_-])','i');
const answerPaths=['/','/about-us/','/contact/','/services/','/exhibitions/','/llms.txt'];
function answerBot(req){return searchAgent.test(req.headers.get('user-agent')||'')}
function crawlRules(domain,serviceDiscovery=true,aiSearch=true,hidden=[]){
 const answerRules=aiSearch?['Allow: /$','Allow: /about-us/$','Allow: /contact/$','Allow: /services/','Allow: /exhibitions/','Allow: /llms.txt$','Allow: /sitemap.xml$',...hidden.map(p=>'Disallow: '+p+'$')]:[];

 return ['User-agent: *','Allow: /','Disallow: /admin','Disallow: /api/','',
 'User-agent: __usage_ai-training','Disallow: /','',
 ...answerAgents.map(a=>'User-agent: '+a),'Disallow: /',...answerRules,'',
 ...excludedAgents.map(a=>'User-agent: '+a),'Disallow: /','',
 'User-agent: Google-Extended','Disallow: /',
 ...(serviceDiscovery?['Allow: /services/','Allow: /exhibitions/']:[]),'',
 `Sitemap: ${domain}/sitemap.xml`,''].join('\n');
}
const staticSafety={
 'X-Content-Type-Options':'nosniff',
 'Referrer-Policy':'strict-origin-when-cross-origin',
 'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), display-capture=()',
 'X-Permitted-Cross-Domain-Policies':'none',
 'Strict-Transport-Security':'max-age=31536000'
};
function refuse(status=403,message='Request not permitted.',retry=false){
 return new Response(message,{status,headers:{...staticSafety,'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex',...(retry?{'Retry-After':'60'}:{})}});
}
function gate(request){
 const url=new URL(request.url);
 const path=url.pathname.replace(/\/+$/,'')||'/';
 const h=request.headers,site=h.get('sec-fetch-site'),origin=h.get('origin');
 if(path!='/robots.txt'&&agentPattern.test(h.get('user-agent')||''))return refuse();
 if(answerBot(request)&&path!=='/robots.txt'){
  const normalized=path==='/'?'/':path+'/';
  if(!['GET','HEAD'].includes(request.method)||!(path==='/sitemap.xml'||path==='/llms.txt'||answerPaths.includes(normalized)||/^\/(?:exhibitions|services)\/[a-z0-9-]+\/$/.test(normalized)))return refuse();
 }
 if(site==='cross-site'&&['image','video','audio'].includes(h.get('sec-fetch-dest'))&&/^\/(?:assets|media)\//.test(path))return refuse();
 if(!['GET','HEAD'].includes(request.method)){
  if(site&&site!=='same-origin'&&site!=='none')return refuse();
  if(origin){
   let expected;
   try{expected=new URL(origin)}catch{return refuse()}
   if(expected.origin!==origin||expected.host!==(h.get('host')||url.host)||!['http:','https:'].includes(expected.protocol))return refuse();
  }
  const max=path==='/api/cms/upload'?64*1024*1024:
    path==='/api/enquiries/part'?3*1024*1024:
    ['/api/cms/save','/api/cms/preview'].includes(path)?930000:
    path==='/api/visit'?2048:path.startsWith('/admin')?4096:24000;
  if(Number(h.get('content-length')||0)>max)return refuse(413,'File or message too large.');
 }
 return null;
}
async function safeJSON(req,limit){
 if(!req.body)throw Error('A request body is required.');
 const reader=req.body.getReader();
 const text=new TextDecoder();
 let value='',bytes=0;
 try{
  for(;;){
   const {done,value:piece}=await reader.read();
   if(done)break;
   bytes+=piece.byteLength;
   if(bytes>limit){await reader.cancel();throw Error('Request is too large.')}
   value+=text.decode(piece,{stream:true});
  }
  return JSON.parse(value+text.decode());
 }finally{reader.releaseLock()}
}
function safeResponse(req,response,vercel=false){
 const headers=new Headers(response.headers);
 const url=new URL(req.url);
 const path=url.pathname;
 const session=/^\/(?:admin(?:\/|\.|$)|api\/)/.test(path);
 const html=/^text\/html/.test(headers.get('content-type')||'');
 for(const [name,val] of Object.entries(staticSafety))headers.set(name,val);
 if(session){
  headers.set('Cache-Control','private, no-store');
  headers.set('X-Robots-Tag','noindex, nofollow, noarchive');
  headers.set('Referrer-Policy','same-origin');
 }
 if(html){
  const script="'self' https://www.googletagmanager.com https://www.clarity.ms";
  const conn="'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://*.clarity.ms https://c.bing.com"+(session&&vercel?" https://*.backblazeb2.com https://vercel.com https://api.vercel.com":"");
  headers.set('Content-Security-Policy',[
   "default-src 'none'",`script-src ${script}`,"script-src-attr 'none'","style-src 'self' 'unsafe-inline'",
   "font-src 'self'","img-src 'self' https: data: blob:","media-src 'self' https: blob:",
   `connect-src ${conn}`,"frame-src 'self' blob:","object-src 'none'","base-uri 'none'","form-action 'self'",
   session?"frame-ancestors 'none'":"frame-ancestors 'self' https://chatgpt.com"
  ].join('; '));
  headers.set('X-Frame-Options',session?'DENY':'SAMEORIGIN');
  headers.set('Cross-Origin-Opener-Policy','same-origin-allow-popups');
 }
 if(path.startsWith('/api/')||path.startsWith('/media/')){
  headers.set('Cross-Origin-Resource-Policy','same-origin');
  headers.delete('Access-Control-Allow-Origin');
  headers.delete('Access-Control-Allow-Credentials');
 }
 if(path.startsWith('/media/'))headers.set('Content-Security-Policy',"default-src 'none'; sandbox");
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
const recent=new Map();
async function clientKey(req,interval=60000,now=Date.now(),platform='sites'){
 const bucket=Math.floor(now/interval);
 const ip=req.headers.get(platform==='vercel'?'x-vercel-forwarded-for':'cf-connecting-ip')||'';
 if(!ip)return null;
 const hashed=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip+'|'+bucket));
 return Array.from(new Uint8Array(hashed).subarray(0,16),b=>b.toString(16).padStart(2,'0')).join('');
}
async function slowDown(req,platform='sites'){
 const path=new URL(req.url).pathname;
 const group=path.startsWith('/api/design-ideas')?'ideas':path.startsWith('/api/enquiries/')?'form':path.startsWith('/api/visit')?'visit':path.startsWith('/api/cms/')?'cms':path.startsWith('/admin')?'editor':'pages';
 const now=Date.now(),key=await clientKey(req,60000,now,platform);
 if(!key)return null;
 const id=key+'/'+group;
 if(recent.size>4000)for(const [k,v] of recent)if(v.until<now||recent.size>6000)recent.delete(k);
 const state=recent.get(id)||{count:0,until:now+60000};
 recent.set(id,state);
 const limit={ideas:5,form:90,visit:120,cms:160,editor:50,pages:200}[group];
 if(++state.count>limit)return refuse(429,'Please wait a minute before trying again.',true);
 return null;
}
export {answerBot,crawlRules,gate,safeResponse,safeJSON,clientKey,slowDown,refuse,staticSafety};
