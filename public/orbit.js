'use strict';
function makeGuide(info,path){
 const {services,locations,brand,questions,projects}=info;
 const normalize=t=>String(t||'').toLowerCase().normalize('NFKC').replace(/[×*]/g,'x').replace(/[^\p{L}\p{M}\d.]+/gu,' ').replace(/\.(?!\d)/g,' ').trim().replace(/\s+/g,' ');
 const matches=(text,phrase)=>!!phrase&&(' '+text+' ').includes(' '+normalize(phrase)+' ');
 const cityAlias={'delhi-ncr':/delhi|dilli|noida|gurgaon|gurugram|ncr|दिल्ली|नोएडा|गुरुग्राम|yashobhoomi|pragati maidan/,mumbai:/mumbai|bombay|mombai|मुंबई|मुम्बई|बॉम्बे|nesco/,bengaluru:/bangalore|bengaluru|banglore|bengalore|biec|बेंगलुरु|बैंगलोर/,hyderabad:/hyder[aā]bad|hydrabad|hyderbad|hitex|हैदराबाद/};
 const aliases={ugc:/\bugc\b|creator ad|influencer|यूजीसी/,motion:/motion|logo animation|explainer|मोशन/,exhibition:/\bstall|booth|exhib|pavilion|stand design|trade show|fabricat|expo\b|स्टॉल|प्रदर्शनी/,web:/website|web design|landing page|ecommerce|e commerce|web development|वेबसाइट/,print:/print|signage|sign board|billboard|hoarding|vinyl|installation|प्रिंट/,cgi:/cgi|\b3d\b|render|vfx|product film|product video|product ad|product visual|सीजीआई/,graphics:/graphic|poster|brochure|flyer|social media|banner|ग्राफिक/,brand:/brand|logo|packaging|लोगो|ब्रांड/};
 const byId=id=>services.find(s=>s.id===id);
 const list=locations.map(l=>l.name).join(', ');
 const talk=['WhatsApp','https://wa.me/'+info.number];
 const team=['Contact the studio','/contact/'];
 const basic=['Our services','Plan a stall','Get a quote','See work'];
 const cityOptions=locations.map(l=>l.name);
 let service=services.find(s=>s.href===path)||(path.startsWith('/exhibitions/')?byId('exhibition'):null);
 let city=locations.find(c=>path==='/exhibitions/'+c.id+'/'),size='',sides='',hindi=false;
 const reply=(text,links=[],options=basic)=>({text,links,options});
const directory=[['Home','/'],['About us','/about-us/'],['Our work','/work/'],['Services','/services/'],['Exhibitions','/exhibitions/'],['Our process','/studio/#process'],['Get a quote','/contact/']];
 const cityLink=c=>[c.name+' stalls','/exhibitions/'+c.id+'/'];
 const destinations=()=>reply('Choose a page, or type “Open website design” or “Mumbai ke stalls dikhao”.',directory.concat(locations.map(cityLink),services.filter(s=>s.id!=='exhibition').map(s=>[s.short,s.href]),info.pages.map(p=>[p.title,'/pages/'+p.id+'/'])),[]);
 function route(q){
  if(!q||/\b(https?|www|admin|not|don t|dont|never|nahi|mat|or|and then|when|why|how to|why is|can i|hours|days|open sides?|sides? open)\b|मत |नहीं/.test(q))return;
  const direct=!/\b(cost(?! guide)|costs|price(?! guide)|pricing|kya|kab|kitna|kitne|kaise|how much|question|whether)\b/.test(q)&&(/^(?:(?:can you |could you |please |pls |plz |orbit |mujhe |bhai )*)(?:open|visit|go to|take me|bring me|navigate|direct me|show me|show|view|see the|send me to|i want to see|i d like to see)\b|\b(kholo|khol do|le chalo|le jao|dikha[o]?|dikha do|dikhao|dikhana|dikhaao|open k[ar]+o|page open)\b|दिखा|खोलो|ले चल/.test(q));
  const hint=/\b(page|link|where can i find|where is|kidhar|kahan milega)\b/.test(q);
  const plain=/^(home|about us|work|portfolio|contact us|contact|studio|process|exhibitions|showreel|stall planner|our work|projects)$/.test(q);
  if(!(direct||plain||hint))return;
  const go=link=>({text:direct?'Opening '+link[0]+'…':'Here’s the page you’re looking for.',links:[link],options:basic,navigate:direct?link[1]:null});
  if(/\b(home|homepage|main page|start page)\b|होम/.test(q))return go(directory[0]);
  if(/\babout (us|varahacraft|the studio|page)\b|\babout$|हमारे बारे/.test(q))return go(directory[1]);
  const project=projects.find(p=>matches(q,p.title));
  if(project)return go([project.title,'/work/'+project.id+'/']);
  if(/process|how you work/.test(q))return go(directory[5]);
  if(/show ?reel/.test(q))return go(['Showreel','/work/studio-showreel/']);
  if(/\b(portfolio|projects?|work|samples?|examples?|kaam|kam)\b|पोर्टफोलियो|काम दिखा/.test(q)&&!/(start a project|quote|enquiry|contact|exhib|stall|booth|process)/.test(q))return go(directory[2]);
  if(/cost guide|price guide|compare quotes/.test(q))return go(['Stall cost guide','/exhibitions/stall-cost-guide/']);
  const town=locations.filter(c=>matches(q,c.name)).sort((a,b)=>b.name.length-a.name.length)[0]||locations.find(c=>cityAlias[c.id]?.test(q));
  const selected=services.find(s=>s.id==='exhibition'&&aliases.exhibition.test(q))||services.find(s=>matches(q,s.short)||matches(q,s.name))||byId(Object.keys(aliases).find(k=>aliases[k].test(q)));
  if(/contact|enquir|inquir|quote|quotation|start a project|brief|\bform\b|get in touch|संपर्क/.test(q)){
   const params=new URLSearchParams();
   const goal=selected||(town?byId('exhibition'):service);
   if(goal)params.set('service',goal.id);
   if(goal?.id==='exhibition'){
    const plan=[(town||city)?.name,size,sides].filter(Boolean).join(' · ');
    if(plan)params.set('plan',plan);
   }
   return go(['Contact us','/contact/'+(params.size?'?'+params:'')]);
  }
  if(/planner|calculator/.test(q))return go(['Stall planner',(town?cityLink(town)[1]:'/exhibitions/')+'#planner']);
  if(town&&(!selected||selected.id==='exhibition'))return go(cityLink(town));
  if(selected)return go([selected.short,selected.href]);
  if(/services?|सर्विस/.test(q))return go(directory[3]);
  if(/studio/.test(q))return go(['Studio','/studio/']);
  const custom=info.pages.find(p=>matches(q,p.title));
  if(custom)return go([custom.title,'/pages/'+custom.id+'/']);
  if(direct)return destinations();
 }
 function answer(input){
  const q=normalize(input);
  if(/[\u0900-\u097f]|\b(kya|kaha|kahan|kab|kaise|kitn[aei]|hoga|hai|hain|karna|krte|karte|mujhe|chahiye|chaiye|batao|ka|ki|ke|mein|mai|bhi|kro|do ge|namaste|hindi)\b/.test(q))hindi=true;
  if(/\benglish\b/.test(q))hindi=false;
  const say=(a,b)=>hindi?b:a;
  const custom=info.custom.find(item=>normalize(item.question)===q||(item.keywords||'').split(',').some(k=>k.trim()&&matches(q,k.trim())));
  if(custom)return reply(custom.answer,[team]);
  if(/ugc/.test(q)&&/idea|concept|hook|आइडिया/.test(q))return reply(say('Start with a real customer problem. Show one product feature solving it in a continuous shot, then invite viewers to try it. Which product and audience are you targeting?','Pehle customer ki problem dikhao. Ek continuous shot mein product use karke uska solution dikhao. End mein ek clear action do. Product aur audience kya hai?'),[['UGC ads','/services/ugc-video-ads/'],['Request a quote','/contact/?service=ugc'],talk]);
  if(info.reviewUrl&&/\b(google review|review link|leave a review|write a review|give a review|feedback link|review dena|review kaise)\b|रिव्यू देना/.test(q))
   return reply(say('Worked with us? Share your experience on Google.','Hamare saath kaam kiya hai? Google par apna experience share kar sakte hain.'),[['Leave a Google review',info.reviewUrl],...(info.mapsUrl?[['View profile',info.mapsUrl]]:[])]);
  if(info.mapsUrl&&/\b(google maps?|google business profile|google reviews|read reviews|customer reviews|maps link)\b|गूगल मैप/.test(q))
   return reply(say('Here is our Google Business Profile.','Yeh hamari Google Business Profile hai.'),[['Google Maps',info.mapsUrl]]);
  if(/^(find a page|navigate|pages|menu|site map|sitemap|show me around|help me navigate)$/.test(q))return destinations();
  if(info.model&&/360|rotating stall|rotate stall|rotating booth|ghumta|ghoomta/.test(q)&&!/cost|price|quote|kitna|how much/.test(q)){
   const url='/#exhibition-stalls';
   return {text:'Drag the 3D stall to see every side. Front view resets it.',links:[['View 360° stall',url]],options:basic,navigate:/open|show|view|take me|dikha|kholo|le chalo/.test(q)?url:null};
  }
  if(/call ?back|call me|call karo|कॉल कर/.test(q))return reply(say('Send your preferred time on WhatsApp to request a call.','Call ke liye WhatsApp par apna preferred time bhejein.'),[['Request a callback','https://wa.me/'+info.number+'?text='+encodeURIComponent('Please call me about '+(service?.name||'my project')+'. My preferred time is ')],talk]);
  const target=route(q);
  if(target)return target;
  const faq=questions.find(item=>normalize(item.question)===q);
  if(faq){service=byId('exhibition');return reply(faq.answer,[['Stall planner','/exhibitions/#planner'],talk],cityOptions)}
  if(/^(hi|hello|hey|namaste|namaskar|hii+|help|hindi|english|नमस्ते|हेलो)\b$/.test(q))return reply(say(`Hi! I can help with ${brand} services, stall sizes, project examples and quotes. What are you planning?`,`Namaste! Main ${brand} ki services, stall size aur quotation mein help kar sakta hoon. Aapko kya chahiye?`));
  if(/^(thank|thanks|thank you|dhanyavad|shukriya|धन्यवाद)/.test(q))return reply(say('You’re welcome. I can help with another project too.','Khushi hui! Kisi aur project ke baare mein bhi pooch sakte hain.'));
  if(/whatsapp|phone|\bnumber\b|e ?mail|contact|human|call|talk to|baat|संपर्क|फोन|नंबर/.test(q))return reply(`${info.phone}\n${info.email}\n${info.hours}`,[team,talk,['Call studio','tel:+'+info.number],['Email','mailto:'+info.email]]);
  if(/working days|open(ing)? (time|hours)|timings?|hours|closed|sunday|saturday|kab khul|खुलने/.test(q))return reply(`${info.hours}\n${info.address}`,[talk]);
  if(/who are you|are you (a )?(bot|robot)|aap kaun/.test(q))return reply(say(`I’m ${brand}’s automated guide. I can answer project questions or put you in touch with the studio.`,`Main ${brand} ka virtual assistant hoon. Project ke baare mein poochiye ya team se baat kijiye.`),[talk]);
  if(/about (you|us|the studio|varahacraft)|^about$|who is|who are|address|office|based|studio location|pata|पता/.test(q))return reply(`${brand} · ${info.address}\n${info.hours}\n${say('We work on branding, websites, CGI, print and exhibition stalls.','Hum branding, websites, CGI, printing aur exhibition stalls par kaam karte hain.')}`,[['About us','/about-us/'],team]);
  if(/attach|upload|pdf|send files|share files|फाइल/.test(q))return reply(say('Choose a project goal in the form, then attach up to 8 files. Each file can be up to 10 MB, with 25 MB total. Images, PDFs, Office documents, text, MP4 and MOV are supported.','Form mein goal select karke 8 files tak attach karein. Har file 10 MB tak aur sab milakar 25 MB tak. Images, PDF, Office files aur video bhej sakte hain.'),[team]);
  if(/\bhow (?:do you |does (?:it|this) |you )?work\b|process|kaise kaam|प्रक्रिया/.test(q))return reply(say('We agree on your brief, share the design for review, produce the approved work, then deliver the files or install the stall.','Pehle brief aur design final karte hain. Approval ke baad production, phir files ki delivery ya stall installation hota hai.'),[['Our process','/studio/#process'],talk]);
  const project=projects.find(p=>matches(q,p.title));
  if(project)return reply(`${project.title} · ${project.type}`,[['View project','/work/'+project.id+'/'],['Request similar work','/contact/?project='+project.id]]);
  const town=locations.filter(c=>matches(q,c.name)).sort((a,b)=>b.name.length-a.name.length)[0]||locations.find(c=>cityAlias[c.id]?.test(q));
  const dims=q.match(/(?:^|\s)(\d{1,3}(?:\.\d+)?)\s*(?:m|ft|feet|metres?|meters?)?\s*(?:x|by)\s*(\d{1,3}(?:\.\d+)?)/);
  const open=q.match(/\b([1-4])\s*(?:open )?sides?\b/)||(size&&q.match(/^([1-4])(?: open)?$/));
  const fee=/how much|price|pric[in]+g|rate\b|cost|budget|charg|quote|quotation|estimate|package|kitn|paisa|kharcha|कितन|कीमत|खर्च|दाम/.test(q);
  const timing=/deadline|how (long|soon)|days|timeline|delivery|urgent|kab tak|din\b|समय|दिन/.test(q);
  const otherPlace=/chennai|pune|kolkata|ahmedabad|jaipur|lucknow|goa\b|surat|chandigarh|dubai|indore|kanpur|agra\b|kochi|bhopal|london|patna/.test(q);
  const id=Object.keys(aliases).find(k=>aliases[k].test(q)&&byId(k));
  let chosen=byId(id)||services.find(s=>matches(q,s.name)||matches(q,s.short));
  if(!chosen&&(town||otherPlace||dims||open))chosen=byId('exhibition');
  if(chosen){
   if(chosen.id!=='exhibition'){city=null;size='';sides=''}
   service=chosen;
  }
  if(town&&service?.id==='exhibition')city=town;
  if(otherPlace&&!town&&service?.id==='exhibition'){city=null;return reply(say(`Our confirmed exhibition areas are ${list}. Please check other cities with the team before booking.`,`Exhibition service ${list} mein confirmed hai. Baaki cities ke liye team se availability check karein.`),[talk,team],cityOptions)}
  if(dims&&service?.id==='exhibition'){
   const [w,d]=dims.slice(1).map(Number);
   if(!(w>0&&d>0&&w<=200&&d<=200))return reply('Please check the dimensions and units, or share the floor plan with our team.',[team]);
   const ft=/(?:\d|\s)(ft|feet|foot)\b/.test(q)||/\d\s*[′']/.test(input);
   size=`${w} × ${d} ${ft?'ft':'m'} = ${Number((w*d).toFixed(2))} ${ft?'ft²':'m²'}`;
  }
  if(open&&service?.id==='exhibition')sides=open[1]+' open side'+(open[1]==='1'?'':'s');
  const stall=service?.id==='exhibition';
  const summary=stall?[city?.name,size,sides].filter(Boolean).join(' · '):'';
  const link=new URLSearchParams();
  if(service)link.set('service',service.id);
  if(summary)link.set('plan',summary);
  const brief=['Start a brief','/contact/'+(link.size?'?'+link:'')];
  const wa=service?['WhatsApp',talk[1]+'?text='+encodeURIComponent(`Hi ${brand}, I’d like to discuss ${service.name}${summary?' · '+summary:''}.`)]:talk;
  const cost=['Compare quotes','/exhibitions/stall-cost-guide/'];
  const view=service&&[service.short,service.href];
  if(/portfolio|examples|projects|sample|showreel|work dikha|kaam dikha|see work|show (?:me )?(?:your )?work|past work|your work|काम दिखा/.test(q))return reply(say('Browse the portfolio and filter by service. Each project includes a brief and a way to request similar work.','Portfolio mein service select karke projects dekh sakte hain.'),[['Our work','/work/'],['Showreel','/work/studio-showreel/']]);
  if(timing)return reply(say('Timing depends on the scope and our schedule. Share your deadline and required deliverables so the team can confirm availability.','Timeline project par depend karti hai. Deadline aur requirements bhejiye, team availability confirm karegi.'),[brief,wa]);
  if(/cities|locations|areas|where.*(build|serve|work)|which city|kahan|kaha |शहर|कहाँ/.test(q)&&!town)return reply(say(`We design, fabricate and install exhibition stalls in ${list}. Select a city for details.`,`Hum ${list} mein stall design, fabrication aur installation karte hain. City select karein.`),[['Exhibitions','/exhibitions/']],cityOptions);
  if(stall&&/what.*send|documents|kya bhej|kya chahiye/.test(q))return reply(say('Send the floor plan, city, event dates, stall dimensions, open sides and brand artwork. Include the organiser’s manual if available.','Floor plan, city, event dates, size, open sides aur artwork bhejiye. Organiser manual bhi attach kar sakte hain.'),[brief,wa]);
  if(stall&&/existing (stand|stall|booth)|already (have|built)|only graphics|only branding|sirf (graphics|branding)|graphics only|branding only/.test(q))return reply(say('Yes. We can brand an existing stand. Send photos and visible wall and fascia measurements for print and installation.','Haan, bane hue stall ki branding bhi karte hain. Wall aur fascia ke sizes aur photos bhejiye.'),[brief,wa]);
  if(fee&&!service)return reply(say('Which service would you like a quote for? Each project is priced to the brief.','Kis service ka quote chahiye? Cost project ki details par depend karti hai.'),[team,wa],services.map(s=>s.short+' quote'));
  if(stall&&(chosen||fee||/venue|planner|layout|space|show date|design only|need to send|what.*send|materials|estimate|requirement/.test(q))){
   const route='/exhibitions/'+(city?city.id+'/':'');
   const next=!city?cityOptions:!size?['6 × 4 m','8 × 5 m','Stall pricing']:!sides?['1 open side','2 open sides','3 open sides','4 open sides']:['What should I send?','Attachments'];
   let prompt=!city?say('Which city is the exhibition in?','Exhibition kis city mein hai?'):!size?say('What size is your stall? Use width × depth in metres, or specify ft.','Stall ka size kya hai? Width × depth metre mein bhejein, ya ft likhein.'):!sides?say('How many sides are open to the aisle?','Kitni sides open hain?'):say('Add your venue, dates and floor plan in the brief. The team will confirm a quote.','Brief mein venue, dates aur floor plan add karein. Team quotation confirm karegi.');
   if(fee&&size&&city&&sides)prompt=say('Please include your venue, dates and floor plan.','Venue, dates aur floor plan bhi bhejiye.');
   const lead=fee?say('Stall cost depends on area, open sides, finishes, graphics, lighting and installation. The team confirms the price after reviewing your plan.','Stall ki cost area, open sides, material, lighting aur branding par depend karti hai. Plan dekhkar team quote degi.'):town||/venue/.test(q)&&city?say(`We cover ${city.name}. A local venue is ${city.venue}.`,`Haan, ${city.name} mein service hai. Ek venue hai ${city.venue}.`):!summary?say('We handle 3D layouts, fabrication, branding and on-site installation.','Hum 3D design, fabrication, branding aur installation karte hain.'):'';
   const layout=new URLSearchParams();
   if(size){
    const [w,,d,unit]=size.split(' '),scale=unit==='ft'?.3048:1;
    if(Math.min(+w,+d)*scale>=.5){layout.set('width',Number((w*scale).toFixed(1)));layout.set('depth',Number((d*scale).toFixed(1)))}
   }
   if(sides)layout.set('sides',sides[0]);
   return reply([summary,lead,prompt].filter(Boolean).join('\n'),[brief,fee?cost:['Stall planner',route+(layout.size?'?'+layout:'')+'#planner'],...(city? [cityLink(city)]:[]),wa],next);
  }
  if(service&&(chosen||fee||/deliverables|what.*(include|send)|brief|requirements/.test(q)))return reply([service.name,fee?say('For a project quote, please include the following details.','Quote ke liye ye details bhejein.'):service.output,service.ask].filter(Boolean).join('\n'),[view,brief,wa],['Pricing','Timeline','See work']);
  if(/services?|offer|what.*do|kya kar|kya krte|kya kaam|kya kam|help|काम|सर्विस/.test(q))return reply(say('Pick a service to see what’s included.','Kis service ke baare mein jaanna hai?'),[['All services','/services/']],services.map(s=>s.short));
  if(/brief|how.*start|book|start a project/.test(q))return reply(say('Choose a goal, describe your project and attach any references. You can review everything before sending.','Form mein goal select karein, details aur references add karke submit karein.'),[brief,wa]);
  return reply(say('I don’t have a confirmed answer for that. The studio can help directly, or you can pick a topic below.','Is sawaal ka confirmed jawab mere paas nahi hai. Aap team se directly baat kar sakte hain.'),[wa,team]);
 }
 return {answer,basic};
}
if(typeof document!=='undefined'){
 const launcher=document.querySelector('.bot-launch'),panel=document.querySelector('#bot-chat');
 if(launcher&&panel){
  const log=panel.querySelector('#bot-log'),form=panel.querySelector('form'),input=form.querySelector('input'),choices=panel.querySelector('#bot-choices'),stream=panel.querySelector('.bot-stream');
  const info=JSON.parse(document.querySelector('#guide-info').textContent);
  const viewport=window.visualViewport;
 function fitKeyboard(){
  if(!panel.open||!viewport)return;
  const keyboard=viewport.scale===1&&innerHeight-viewport.height>90;
  panel.classList.toggle('with-keyboard',keyboard);
  if(keyboard){
   panel.style.setProperty('--chat-top',(viewport.offsetTop+5)+'px');
   panel.style.setProperty('--chat-height',Math.max(160,viewport.height-10)+'px');
  }
 }
 viewport?.addEventListener('resize',fitKeyboard);
 viewport?.addEventListener('scroll',fitKeyboard);
  const getGuide=()=>makeGuide(info,location.pathname);
  let guide=getGuide(),briefDirty=false;
  document.querySelector('#brief-form')?.addEventListener('input',()=>{briefDirty=true});
  panel.querySelector('#bot-find').onclick=()=>ask('Find a page');
  const el=(tag,cls,text)=>{const a=document.createElement(tag);a.className=cls;a.textContent=text;return a};
  const showOptions=list=>{
   choices.replaceChildren();
   for(const item of list){
    const button=el('button','bot-choice',item);
    button.type='button';button.onclick=()=>ask(item);choices.append(button);
   }
  };
  const ai=panel.querySelector('#bot-ai');
  let onDevice=false;
  const configAI={expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]};
  if(ai&&ai.dataset.cloud==='false'&&window.LanguageModel?.availability){
   LanguageModel.availability(configAI).then(status=>{
    if(status==='available'){onDevice=true;ai.hidden=false}
   }).catch(()=>{});
  }
  let aiMode=false,lastQuestion='';
  function mode(on){
   aiMode=on;lastQuestion='';
   if(ai){ai.setAttribute('aria-pressed',String(on));ai.textContent=on?'Exit AI':'Ask AI'}
   input.placeholder=on?'Ask for a design idea':'Ask or type “Open our work”';
  }
  if(ai)ai.onclick=()=>{
   mode(!aiMode);
   log.append(el('div','bot-reply',aiMode?onDevice?'Local AI mode. Ask a design question in English. Processing stays on this device. Exit AI for quotes and directions.':'AI design mode. Sending a question shares it and your previous AI question with Vercel and NVIDIA. Leave out personal details. For a quote or page directions, exit AI.':'Back to the studio guide.'));
   showOptions(aiMode?['How can I display lighting in a 6 × 4 m corner booth?',onDevice?'Suggest one UGC ad concept':'UGC ad ke liye ek idea do']:guide.basic);
   stream.scrollTop=stream.scrollHeight;input.focus();
  };
  async function brainstorm(text){
   const reply=el('div','bot-reply','Thinking…');
   log.append(el('div','bot-user',text),reply);input.value='';stream.scrollTop=stream.scrollHeight;
   if(/@|https?:|www\.|(?:\d[\s.()+-]*){7}|password|passcode|\botp\b|aadhaar/i.test(text)){
    reply.textContent='Remove contact details, links or private information first.';return;
   }
   const question=lastQuestion&&text.length<230?'Previous question: '+lastQuestion.slice(0,115)+'\nNew question: '+text:text;
   try{
    if(onDevice){
     const session=await LanguageModel.create(configAI);
     try{
      const response=await session.prompt('You are a design adviser at VarahaCraft. Reply only to design questions about stalls, advertising or branding. Give one practical idea in 55 words. Never provide prices, contact details, links or promises. Question: '+question,{signal:AbortSignal.timeout(15000)});
      if(!response||response.length>850||/https?:|www\.|@|₹/.test(response))throw Error();
      reply.textContent='On-device AI · '+response;
     }finally{session.destroy()}
    }else{
    const r=await fetch('/api/design-ideas/',{method:'POST',headers:{'Content-Type':'application/json','x-vc-form':'1'},body:JSON.stringify({question,consent:true}),signal:AbortSignal.timeout(18000)});
    const data=await r.json();
    if(!data.answer)throw Error();
    reply.textContent='AI · '+data.answer;
    }
    if(reply.isConnected&&aiMode)lastQuestion=text;
   }catch{
    reply.textContent='AI is unavailable. Studio guide · '+guide.answer(text).text;
   }
   const actions=el('div','bot-actions',''),link=el('a','','Request a quote');
   link.href='/contact/';actions.append(link);reply.append(actions);
   if(reply.isConnected)stream.scrollTop=reply.offsetTop-16;
  }
  const start=()=>{
   mode(false);
   guide=getGuide();input.value='';
   while(log.childElementCount>1)log.lastElementChild.remove();
   showOptions(guide.basic.concat(info.custom.slice(0,3).map(i=>i.question)));
   stream.scrollTop=0;
  };
  function ask(text){
   if(!text.trim())return;
   if(text==='Find a page')mode(false);
   if(aiMode)return brainstorm(text);
   const msg=el('div','bot-user',text),res=guide.answer(text);
   if(res.navigate){
    const url=new URL(res.navigate,location.origin);
    if(!document.body.hasAttribute('data-draft')&&url.origin===location.origin&&url.pathname.startsWith('/')&&!briefDirty){
     panel.close();
     if(url.pathname===location.pathname&&url.search===location.search){
      const section=url.hash&&document.getElementById(url.hash.slice(1));
      if(section)section.scrollIntoView({block:'start'});
      else window.scrollTo(0,0);
     }else location.assign(url.href);
     return;
    }
    res.text=document.body.hasAttribute('data-draft')?'Page navigation is disabled in draft preview.':'You have an unfinished enquiry. Follow the link below when you’re ready to leave this page.';
   }
   const bubble=el('div','bot-reply',res.text);
   if(res.links.length){
    const row=el('div','bot-actions','');
    for(const [title,url] of res.links){
     const a=el('a','',title);a.href=url;
     if(url.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer'}
     row.append(a);
    }
    bubble.append(row);
   }
   log.append(msg,bubble);
   while(log.childElementCount>31)log.children[1].remove();
   showOptions(res.options);input.value='';
   stream.scrollTop=Math.max(0,msg.offsetTop-12);
   if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});
  }
  form.onsubmit=e=>{e.preventDefault();ask(input.value.slice(0,400))};
  panel.querySelector('#bot-close').onclick=()=>panel.close();
  panel.querySelector('#bot-reset').onclick=()=>{start();input.focus()};
  panel.addEventListener('click',e=>{
   if(e.target!==panel)return;
   const r=panel.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
  });
  panel.addEventListener('close',()=>{
   launcher.setAttribute('aria-expanded','false');launcher.focus({preventScroll:true});
   document.dispatchEvent(new CustomEvent('scene-visibility',{detail:true}));
  });
  start();
  launcher.onclick=()=>{
   launcher.setAttribute('aria-expanded','true');panel.showModal();fitKeyboard();
   document.dispatchEvent(new CustomEvent('scene-visibility',{detail:false}));
   if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});
   else panel.querySelector('#bot-close').focus({preventScroll:true});
  };
function pilotControls(){
  const pilot=launcher.parentElement,hello=document.querySelector('#bot-welcome');
  const pin=panel.querySelector('#bot-pin'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
  const setting=()=>info.roam&&document.documentElement.classList.contains('guide-float')&&!reduce.matches&&pilot.animate;
  const read=key=>{try{return JSON.parse(sessionStorage.getItem('vc-orbit-'+key))}catch{return null}};
  const save=(k,v)=>{try{sessionStorage.setItem('vc-orbit-'+k,JSON.stringify(v))}catch{}};
  let held=read('anchor'),drag=null,flight=null,sleep,clock,step=0,ignore=false,resizeFrame;
  let hi=!!hello&&!read('welcomed')&&!held&&scrollY<80&&innerHeight>380&&!location.hash;
  const touch=matchMedia('(pointer:coarse)');
  const limit=(n,min,max)=>Math.max(min,Math.min(n,max));
  const translate=(x,y)=>`translate3d(${x}px,${y}px,0)`;
  const size=()=>({w:document.documentElement.clientWidth-pilot.offsetWidth,h:window.innerHeight-pilot.offsetHeight});
  const clamp=({x,y})=>{
   const {w,h}=size();
   x=limit(x,7,w-7);y=limit(y,9,h-12);
   const wa=document.querySelector('.wa-float')?.getBoundingClientRect();
   if(innerWidth>680&&wa&&x+pilot.offsetWidth>wa.left-8&&y+pilot.offsetHeight>wa.top-8)y=wa.top-pilot.offsetHeight-9;
   return {x,y};
  };
  const position=()=>{const {left:x,top:y}=pilot.getBoundingClientRect();return {x,y}};
  function set(point){
   pilot.style.transform=translate(point.x,point.y);
   pilot.classList.toggle('flip',point.x<240);
  }
  function stop(){
   if(!flight)return;
   const current=position();
   flight.cancel();flight=null;set(current);
  }
  const dock=()=>{
   const {w,h}=size();
   const edge=innerWidth<=930?13:Math.max(12,innerWidth*.02-6);
   if(innerWidth<=680&&!hi){
    const menu=document.querySelector('.nav-toggle').getBoundingClientRect();
    return {x:menu.left-109,y:Math.max(3,menu.top+(menu.height-pilot.offsetHeight)/2)};
   }
   if(held)return clamp({x:held.x*w,y:held.y*h});
   if(hi)return clamp({x:w-edge,y:innerWidth<=680?Math.min(148,h*.31):h*.825});
   return clamp({x:w-edge,y:h*.82});
  };
  function fly(point,ms){
   const from=position(),dx=point.x-from.x,dy=point.y-from.y;
   stop();set(point);
   if(!setting()||!ms||Math.abs(dx)+Math.abs(dy)<20)return;
   const lift=Math.min(90,(Math.abs(dy)+Math.abs(dx))*.18);
   const midY=Math.max(35,from.y+dy*.46-lift);
   flight=pilot.animate([
    {transform:translate(from.x,from.y)},
    {transform:translate(from.x+dx*.43,midY)+` rotate(${dx>0?9:-9}deg)`,offset:.44},
    {transform:translate(point.x,point.y)}
   ],{duration:ms,easing:'cubic-bezier(.35,0,.21,1)'});
   flight.onfinish=()=>{flight=null};
  }
  function schedule(ms=11500){
   clearTimeout(clock);
   if(innerWidth<=680||held||!setting()||hi||document.hidden)return;
   clock=setTimeout(roam,ms);
  }
  function roam(){
   if(innerWidth<=680||hi||held||!setting()||document.hidden)return;
   if(drag||document.querySelector('dialog[open],body.lock,.privacy-prompt:not([hidden]),input:focus,textarea:focus,select:focus')||pilot.matches(':focus-visible')||launcher.matches(':focus-visible')||(!touch.matches&&pilot.matches(':hover'))){schedule(3500);return}
   const {w,h}=size();
   pilot.classList.remove('at-edge');
   const stops=[[.965,.37],[.74,.16],[.018,.43],[.045,.78],[.965,.72]];
   const forbidden='a,button,input,select,label,textarea,summary,form,.motion,.topbar,.vc-track,[role="button"],h1,h2,h3,p';
   for(let n=0;n<stops.length;n++){
    const [px,py]=stops[step++%stops.length];
    const p=clamp({x:w*px,y:Math.max(95,h*py)});
    if(Math.abs(position().y-p.y)<24&&Math.abs(position().x-p.x)<50)continue;
    const clear=[.15,.5,.85].every(a=>[.13,.5,.87].every(b=>{
     const targets=document.elementsFromPoint(p.x+a*pilot.offsetWidth,p.y+b*pilot.offsetHeight);
     return !targets.some(e=>!pilot.contains(e)&&e.closest(forbidden));
    }));
    if(clear){fly(p,Math.abs(position().x-p.x)>w*.42?2350:1550);break}
   }
   schedule();
  }
  function dismiss(animate=true){
   if(!hi)return;
   hi=false;clearTimeout(sleep);hello.hidden=true;pilot.classList.remove('greeting');
   if(!drag&&(animate||innerWidth<=680))fly(dock(),animate?550:0);
   schedule(6000);
  }
  function timeout(){
   clearTimeout(sleep);
   if(hi)sleep=setTimeout(()=>{if(pilot.matches(':focus-within'))return;dismiss()},innerWidth<=680?5200:16000);
  }
  function updatePin(){
   pin.hidden=innerWidth<=680||!setting();
   pin.textContent=held?'Resume flying':'Pause flying';
  }
  function anchor(value){
   const {w,h}=size();
   held=value?{x:value.x/Math.max(1,w),y:value.y/Math.max(1,h)}:null;
   save('anchor',held);updatePin();schedule(2500);
  }
  pin.onclick=()=>{stop();anchor(held?null:position())};
  launcher.addEventListener('pointerdown',e=>{
   if(e.button!==0||!e.isPrimary)return;
   stop();clearTimeout(clock);ignore=false;
   const p=position();
   drag={x:e.clientX,y:e.clientY,id:e.pointerId,point:p,moved:false};
   launcher.setPointerCapture(e.pointerId);
  });
  launcher.addEventListener('pointermove',e=>{
   if(!drag||e.pointerId!==drag.id)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.moved&&Math.hypot(dx,dy)<7)return;
   drag.moved=true;ignore=true;dismiss(false);
   pilot.classList.add('dragging');
   set(clamp({x:drag.point.x+dx,y:drag.point.y+dy}));
  });
  function release(e){
   if(!drag||drag.id!==e.pointerId)return;
   if(drag.moved){if(innerWidth<=680)fly(dock(),280);else anchor(position())}
   drag=null;pilot.classList.remove('dragging');schedule();
  }
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])launcher.addEventListener(ev,release);
  launcher.addEventListener('click',e=>{
   if(ignore&&e.detail){e.stopImmediatePropagation();ignore=false;return}
   stop();dismiss(false);
  },true);
  pilot.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){if(!hi)stop();clearTimeout(sleep)}});
  pilot.addEventListener('pointerleave',()=>{timeout();schedule()});
  pilot.addEventListener('focusin',()=>{if(!hi)stop();clearTimeout(sleep)});
  pilot.addEventListener('focusout',()=>{timeout();schedule()});
  if(hello){
   hello.querySelector('.bot-dismiss').onclick=()=>dismiss();
   hello.querySelector('.bot-ask').onclick=()=>launcher.click();
   document.addEventListener('keydown',e=>{if(hi&&e.key==='Escape')dismiss()});
  }
  function resize(){
   if(resizeFrame)return;
   resizeFrame=requestAnimationFrame(()=>{
    resizeFrame=null;if(drag||panel.open)return;stop();set(dock());updatePin();schedule();
   });
  }
  window.addEventListener('resize',resize);
  reduce.addEventListener('change',resize);
  panel.addEventListener('close',()=>{resize();schedule()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();schedule()});
  window.addEventListener('scroll',()=>{
   if(hi&&scrollY>50&&!hello.contains(document.activeElement))dismiss(false);
   if(!held&&!hi&&!drag&&!panel.open&&innerWidth>680){
    if(!launcher.matches(':focus-visible')&&!pilot.classList.contains('at-edge')){fly(dock(),580);pilot.classList.add('at-edge')}
    schedule(6000);
   }
  },{passive:true});
  pilot.hidden=false;
  updatePin();
  if(hi){
   save('welcomed',true);pilot.classList.add('greeting');
   if(setting()){
    const {w,h}=size();
    set({x:w*.54,y:h*.18});
    fly(dock(),1250);
   }else set(dock());
   hello.hidden=false;
   timeout();
  }else{set(dock());schedule(6100)}
 }
 pilotControls();
 }
}
