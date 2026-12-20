'use strict';
function makeGuide(info,path){
 const {services,locations,brand,questions,projects}=info;
 const normalize=t=>String(t||'').toLowerCase().normalize('NFKC').replace(/[×*]/g,'x').replace(/[^\p{L}\p{M}\d.]+/gu,' ').replace(/\.(?!\d)/g,' ').trim().replace(/\s+/g,' ');
 const matches=(text,phrase)=>!!phrase&&(' '+text+' ').includes(' '+normalize(phrase)+' ');
 const cityAlias={'delhi-ncr':/delhi|dilli|noida|gurgaon|gurugram|ncr|दिल्ली|नोएडा|गुरुग्राम|yashobhoomi|pragati maidan/,mumbai:/mumbai|bombay|mombai|मुंबई|मुम्बई|बॉम्बे|nesco/,bengaluru:/bangalore|bengaluru|banglore|bengalore|biec|बेंगलुरु|बैंगलोर/,hyderabad:/hyder[aā]bad|hydrabad|hyderbad|hitex|हैदराबाद/};
 const aliases={ugc:/\bugc\b|creator ad|influencer|यूजीसी/,motion:/motion|logo animation|animated logo|animated reel|explainer|मोशन|लोगो एनिमेशन/,exhibition:/\bstall|booth|exhib|pavilion|stand design|trade show|fabricat|expo\b|स्टॉल|प्रदर्शनी/,web:/website|web design|landing page|ecommerce|e commerce|web development|वेबसाइट/,print:/print|signage|sign board|billboard|hoarding|vinyl|installation|प्रिंट/,cgi:/cgi|\b3d\b|render|vfx|product film|product video|product ad|product visual|सीजीआई/,graphics:/company profile|catalogue|पोस्टर|ब्रोशर|graphic|poster|brochure|flyer|social media|banner|ग्राफिक/,brand:/brand|logo|packaging|लोगो|ब्रांड/};
 const byId=id=>services.find(s=>s.id===id);
 const list=locations.map(l=>l.name).join(', ');
 const talk=['WhatsApp','https://wa.me/'+info.number];
 const team=['Contact the studio','/contact/'];
 const basic=['Request a quote','Plan a stall','Request callback','Our services','See work','Hindi'];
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
  if(/planner/.test(q))return go(['Stall planner',(town?cityLink(town)[1]:'/exhibitions/')+'#planner']);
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
 // All project context stays in this instance. Only the reviewed brief can be sent.
 let initialNote='',goal='',details='',when='',budget='',step='',venue='',preference='',scope='';
 // Store each creative requirement separately so corrections replace the current answer.
 let fields={};
 const product=/skin\s?care|serum|sunscreen|cosmetics?|shampoo|perfume|furniture|shoes|clothing|jewellery|jewelry|food|pharma|machinery|electronics|सीरम|स्किनकेयर/;
 const channel=/instagram(?: reels?)?|facebook|youtube(?: shorts)?|linkedin|meta ads|whatsapp|led screen|इंस्टाग्राम|यूट्यूब/;
 const duration=/\d+(?:\.\d+)?\s*(?:seconds?|secs?|minutes?|mins?|s\b|सेकंड|मिनट)/;
 const questionsByService={
  graphics:[
   ['Design',/company profile|social media (?:posts?|creatives?)|posters?|brochures?|flyers?|banners?|catalogue|पोस्टर|ब्रोशर|कैटलॉग/,'Which design do you need?','Kaunsa design chahiye?', ['Social media posts','Company profile','Brochure','Poster']],
   ['Quantity',/\d+\s*(?:social media )?(?:posts?|creatives?|designs?|pages?|posters?|banners?|flyers?|slides?|पोस्ट|पेज)/,'How many posts, designs or pages do you need?','Kitne posts, designs ya pages chahiye?',[]],
   ['Format',channel,'Where will you use it? For print, share the finished size.','Kahan use hoga? Print ke liye final size bata dein.', ['Instagram','LinkedIn','A4 print','WhatsApp']]
  ],
  motion:[
   ['Animation',/logo animation|animated logo|explainer|kinetic typography|product launch|animated reel|लोगो एनिमेशन|एक्सप्लेनर/,'What should we animate?','Kis tarah ka animation chahiye?', ['Logo animation','Explainer','Animated reel','Product launch']],
   ['Duration',duration,'How long should the animation run?','Animation kitne seconds ka ho?', ['10 seconds','30 seconds','60 seconds']],
   ['Screen',channel,'Where will it play? For an LED wall, share its pixel dimensions if known.','Video kahan chalega? LED wall ka pixel size pata ho toh bata dein.', ['Instagram Reels','YouTube','LED screen']]
  ],
  ugc:[
   ['Product',product,'Which product or service should the creator demonstrate?','Creator kis product ya service ka demo dega?',[]],
   ['Videos',/\d+\s*(?:(?:ugc|यूजीसी)\s*)?(?:video ads?|videos?|reels?|ads?|वीडियो|रील|ऐड)/,'How many UGC videos do you need?','Kitne UGC videos chahiye?', ['1 video','3 videos','5 videos']],
   ['Language',/\b(?:hinglish|hindi|english|tamil|telugu|kannada|marathi|punjabi)\b|हिंदी|हिन्दी|अंग्रेजी/,'Which language should the creator speak?','Creator kis language mein bole?', ['Hindi','English','Hinglish']],
   ['Placement',channel,'Where will the videos run?','Ads kahan chalenge?', ['Meta ads','Instagram Reels','YouTube Shorts']]
  ],
  web:[
   ['Goal',/online store|e ?commerce|sell products|get leads|lead generation|portfolio|bookings?|enquiries|लीड|ऑनलाइन स्टोर/,'What should visitors do on the website?','Website par visitors se kya karwana hai?', ['Get leads','Sell products','Portfolio','Bookings']],
   ['Features',/payment gateway|online payments?|whatsapp chat|booking form|admin panel|contact form|product catalog(?:ue)?/,'Which features matter most?','Kaunse features zaroori hain?', ['Contact form','WhatsApp chat','Admin panel','Online payments']]
  ],
  brand:[
   ['Identity',/full brand identity|logo|packaging|brand guidelines|लोगो|पैकेजिंग/,'Which branding work do you need?','Brand ke liye kya design karwana hai?', ['Logo','Packaging','Full brand identity']],
   ['Business',product,'What does the brand sell and who buys it?','Brand kya sell karta hai aur customers kaun hain?',[]]
  ],
  cgi:[
   ['Product',product,'Which product should we show in 3D?','Kis product ka 3D visual chahiye?',[]],
   ['Output',/still renders?|product film|product animation|cutaway|3d animation|3d video/,'Do you need still renders or animation?','Still images chahiye ya animation?', ['Still renders','Product animation','Cutaway']],
   ['Duration',duration,'How long should the film be?','Film kitne seconds ki ho?', ['15 seconds','30 seconds','60 seconds']],
   ['Assets',/cad files?|product photos|3d model|physical sample/,'Which product references can you provide?','Product ki kaunsi files available hain?', ['CAD file','Product photos','Physical sample']]
  ],
  print:[
   ['Material',/vinyl|signage|signboard|hoarding|banners?|wall graphics|विनाइल|बैनर/,'What should we print or install?','Kya print ya install karwana hai?', ['Vinyl','Signage','Banner','Wall graphics']],
   ['Measurements',/\d+(?:\.\d+)?\s*(?:ft|m|in|cm)?\s*(?:x|by)\s*\d+(?:\.\d+)?\s*(?:ft|feet|cm|mm|metres?|inches|m|in|फीट)\b/,'What is the finished size, including units?','Final size unit ke saath bata dein, jaise 8 x 4 ft.',[]],
   ['Installation',/greater noida|noida|delhi(?: ncr)?|mumbai|hyderabad|bengaluru|bangalore|print only|दिल्ली|मुंबई|नोएडा/,'Which city needs installation, or is it print only?','Installation kis city mein hai ya sirf print chahiye?', ['Print only',...cityOptions]]
  ]
 };
 const currentQuestions=()=>questionsByService[service?.id]||[];
 const applicable=k=>!(k==='Duration'&&fields.Output?.includes('still render'));
 const fieldSummary=()=>currentQuestions().filter(([k])=>fields[k]&&applicable(k)).map(([k])=>k+': '+fields[k]).join('\n');
 const samples={
  web:['website development','business site','online store','landing page','ecommerce','websait','website banwani hai','वेबसाइट बनवानी है'],
  exhibition:['exhibition stall','expo booth','exibition','stall fabrication','stall designing','exibishan','स्टॉल बनवाना है'],
  brand:['brand identity','logo design','packaging design','branding'],
  print:['printing installation','signboard','vinyl','hoardings'],
  graphics:['graphic design','social media creatives','company profile','brochures','catalogue'],
  ugc:['ugc ads','creator reel','influencer videos','user generated content'],
  motion:['motion graphics','explainer animation','animated logo'],
  cgi:['cgi video','product animation','3d product film','3d render']
 };
 // Character trigrams allow spelling variations without sending text to a cloud API.
 const grams=t=>{const s=' '+normalize(t)+' ',set=new Set();for(let i=0;i<s.length-2;i++)set.add(s.slice(i,i+3));return set};
 const bank=Object.entries(samples).flatMap(([key,terms])=>terms.map(t=>[key,grams(t)]));
 function nearest(q){
  let best=.65,found;
  for(const phrase of [q,...q.split(' ').filter(t=>t.length>=6)]){
   const g=grams(phrase);
   for(const [key,ref] of bank){
    let common=0;for(const t of g)if(ref.has(t))common++;
    const score=2*common/(g.size+ref.size);
    if(score>best){best=score;found=byId(key)}
   }
  }
  return found;
 }
 const say=(en,hi)=>hindi?hi:en;
 const summary=()=>[service?.name,city?.name,size,sides,scope,venue,initialNote,fieldSummary(),details,when&&'Timeline: '+when,budget&&'Budget: '+budget,preference&&'Callback: '+preference].filter(Boolean).join('\n');
 const context=()=>({summary:summary(),hindi,service:service?.name||'General enquiry',callback:goal==='call'});
 const salesLinks=()=>[['WhatsApp','https://wa.me/'+info.number+'?text='+encodeURIComponent('Hi '+brand+', '+(goal==='call'?'please call me back.':'please share a quote.')+'\n'+summary())]];
 function next(prefix=''){
  const stall=service?.id==='exhibition';
  const prompt=(key,en,hi,options=[])=>{
   step=key;
   let links=[];
   if(stall&&city?.id&&size&&sides&&['scope','details'].includes(key)){
    const [w,,d,u]=size.split(' '),factor=u==='ft'?.3048:1;
    if(+w*factor>=.5&&+d*factor>=.5&&/^[1-4]/.test(sides)){
     const params=new URLSearchParams({width:String(+(w*factor).toFixed(1)),depth:String(+(d*factor).toFixed(1)),sides:sides[0]});
     links.push(['3D preview','/exhibitions/'+city.id+'/?'+params+'#planner']);
    }
   }
   return {...reply([prefix,say(en,hi)].filter(Boolean).join('\n\n'),links,options),active:true};
  };
  if(goal==='call'&&!preference)return prompt('call','When would you like a call? Add a time in IST or choose below.','Call kab chahiye? IST mein time bata dein.', ['Morning','Afternoon','Any working hour']);
  if(goal!=='call'&&!service)return prompt('service','What do you need a quote for?','Kis service ka quote chahiye?',services.map(v=>v.short));
  if(stall&&goal!=='call'){
   if(!city)return prompt('city','Which city is the event in?','Exhibition kis city mein hai?',cityOptions);
   if(!size)return prompt('size','What is the stall width × depth? I’ll assume metres unless you specify feet.','Stall ka size kya hai? Metres mein likhein ya ft bata dein.',['6 × 4 m','8 × 5 m','Not sure']);
   if(!sides)return prompt('sides','How many sides face an aisle?','Kitni sides open hain?',['1 open side','2 open sides','3 open sides','4 open sides','Not sure']);
   if(!scope)return prompt('scope','What should we handle for you?','Kis kaam ke liye quote chahiye?',['Design and fabrication','Design only','Branding only','Fabrication only']);
  }
  if(currentQuestions().length&&goal!=='call'){
   for(const [key,,en,hi,choices] of currentQuestions()){
    if(!fields[key]&&applicable(key))return prompt('field:'+key,en,hi,[...choices,'Skip']);
   }
  }else if(!details&&goal!=='call'){
   return prompt('details','Any venue, products or layout needs?','Venue, products ya layout ki koi requirement?', ['Meeting space','Product displays','Machine demo','Skip']);
  }
  if(!when&&goal!=='call')return prompt('when',stall?'What are the event dates?':'When do you need it?',stall?'Event ki dates kya hain?':'Kab tak chahiye?',['Not decided']);
  if(!budget&&goal!=='call')return prompt('budget','Any budget in mind? This is optional.','Koi budget range sochi hai? Ye optional hai.',['Skip']);
  step='review';
  return {...reply([prefix,summary(),say('You can edit the brief and add contact details before sending.','Bhejne se pehle details check aur edit kar sakte hain.')].filter(Boolean).join('\n\n'),salesLinks(),[]),active:true,review:true};
 }
 function converse(raw){
  const text=raw.trim().slice(0,400);
  const q=normalize(text.replace(/[०-९]/g,n=>String('०१२३४५६७८९'.indexOf(n))));
  const previousLanguage=hindi;
  if(/[\u0900-\u097f]|\b(mujhe|chahiye|chaiye|banwana|banwani|karna|hai|kro|hindi|btao|kitna|kitne|chahie|ke liye)\b/.test(q))hindi=true;
  const choosingLanguage=step==='field:Language'||(service?.id==='ugc'&&goal&&/^(english|hindi|hinglish)$/.test(q));
  if(choosingLanguage)hindi=previousLanguage;
  if(q==='english'&&!choosingLanguage)hindi=false;
  if(/^(cancel|stop|bas|rehne do|cancel enquiry|बंद करो)$/.test(q)){fields={};initialNote=goal=step=details=when=budget=venue=scope=preference=size=sides='';service=city=null;return reply(say('Enquiry cancelled. Nothing was sent.','Enquiry cancel ho gayi. Kuch nahi bheja gaya.'))}
  if(/^(hindi|english|हिन्दी|हिंदी)$/.test(q)&&goal&&!choosingLanguage)return next();
  if(/\b(password|passcode|otp|cvv|aadhaar)\b/i.test(q))return reply(say('Please leave out passwords, codes and identity numbers.','Password, OTP ya ID number share na karein.'));
  if(/@|(?:\d[\s.()+-]*){9}/.test(text)&&!/^\d{1,2}[./-]\d{1,2}/.test(text)){
   if(!goal)goal='quote';
   return {...reply(say('Add contact details in the private enquiry form below. Nothing has been sent.','Contact details neeche form mein add karein. Abhi kuch send nahi hua.'),[],[]),review:true,active:true};
  }
  if(/^(i want to see|i d like to see|show |visit |find a page|open |show me |go to |take me |see work|our services|attachments|how do you work|google review|contact us|what are your hours|about us)/.test(q)||/dikhao|kholo|खोलो/.test(q))return answer(text);
  const configured=info.custom.find(item=>normalize(item.question)===q||(item.keywords||'').split(',').some(k=>k.trim()&&matches(q,k.trim())));
  if(configured)return reply(configured.answer,[team]);
  const call=/call ?back|call me|call (karo|kro|karna)|फोन करो|कॉल कर/.test(q);
  const quote=/how much|banva|bnwa|bnva|\b(quote|quotation|estimate|enquiry|inquiry|pricing|cost|budget|price|charges|rate|kitna|kitne|kharcha|chahiye|chaiye|chahie|banwana|banwani|need|want|looking for|plan a stall|get leads)\b|बनवा|चाहिए|कीमत|खर्च|कोटेशन/.test(q);
  const asking=/\?|^how |^what |^can you|^do you|\bkya\b|kaise|क्या|कैसे/.test(text.toLowerCase());
  const fee=/how much|cost|price|charges|kitna|kitne|खर्च|कीमत|pricing/.test(q);
  const skip=/^(skip|not sure|not decided|pata nahi|nahi pata|later|tbd|unknown)$/.test(q);
  let chosen=services.find(v=>matches(q,v.short)||matches(q,v.name))||byId(Object.keys(aliases).find(k=>aliases[k].test(q)));
  if((!goal||step==='service')&&/\bugc\b|यूजीसी/.test(q))chosen=byId('ugc');
  else if((!goal||step==='service')&&/logo animation|animated logo|motion graphics|लोगो एनिमेशन/.test(q))chosen=byId('motion');
  if(!chosen&&(quote||step==='service'||!goal))chosen=nearest(q);
  if(!goal&&!quote&&!call&&/^(hi|hello|hey|namaste|hindi|english|हिंदी|नमस्ते)$/.test(q))return reply(say('What are you planning? I can help with a stall, a website, ads or a callback.','Namaste! Stall, website, ads ya branding mein kya chahiye? Main aapki enquiry team tak bhi pahuncha sakta hoon.'));
  if(/^(?:don't|do not|no|not interested|nahi chahiye|cancel|stop)\b/.test(text.toLowerCase()))return converse('cancel');
  if(!goal&&!call&&!quote&&!chosen&&!/\d\s*x\s*\d/.test(q))return answer(text);
  if(!goal&&!call&&!quote&&asking)return answer(text);
  if(!goal&&!call&&!quote&&/service|example|portfolio|idea|process|showreel|pricing guide|360|planner|faq|cost guide|how do|work sample|WhatsApp/i.test(q))return answer(text);
  if(!(step==='field:Format'&&q==='whatsapp')&&!call&&goal&&/^(whatsapp|talk to team|team se baat|human|agent)$/.test(q))return {...reply(say('Your draft will open in WhatsApp. Tap Send there to share it.','WhatsApp mein draft khulega. Bhejne ke liye wahan Send dabayein.'),salesLinks(),['Continue enquiry']),active:true};
  if(!call&&goal&&/^(hi|hello|namaste|hey|help|ok|okay|yes|haan|thanks|thank you)$/.test(q))return next();
  if(!goal&&/^(get a quote|request a quote)$/.test(q)&&!service){goal='quote';return next()}
  if(!goal&&!call&&!quote&&/idea|sample|examples|showreel|portfolio|process|360|what should i send|documents|hours|payment|timing/.test(q))return answer(text);
  if(goal&&!call&&!fee&&(asking&&!quote||/^(prices|timeline|working hours|process|see examples|your address|office hours|how long|what is included|phone|contact|address|when are you open)/.test(q))){
   const prev=[service,city,size,sides];const out=answer(text);[service,city,size,sides]=prev;
   if(!out.navigate)return {...out,active:true,options:['Continue enquiry']};
  }
  if(q==='continue enquiry')return next();
  if(goal==='call'&&/quote|quotation/.test(q)){goal='quote';step='';preference=''}
  if(!goal&&service&&service.id!=='exhibition'&&/\b(?:stall|booth|exhibition)\b/.test(q))chosen=byId('exhibition');
  if(chosen&&(!service||!goal||step==='service'||/instead|switch to|change service|actually/.test(q))){
   if(service?.id!==chosen.id){fields={};step='';city=null;size=sides=scope=venue=initialNote=details=when=budget=''}
   service=chosen;
  }
  goal=call?'call':goal||'quote';
  const before=step;
  const town=locations.filter(c=>matches(q,c.name)).sort((a,b)=>b.name.length-a.name.length)[0]||locations.find(c=>cityAlias[c.id]?.test(q));
  const dim=q.match(/(\d{1,3}(?:\.\d+)?)\s*(?:m|ft|feet|metres?|meters?)?\s*(?:x|by|बाय)\s*(\d{1,3}(?:\.\d+)?)/);
  if(!service&&(town||dim))service=byId('exhibition');
  const stall=service?.id==='exhibition';
  let captured=false;
  if(stall){
   if(town){city=town;captured=true}
   if(dim){
    const w=+dim[1],d=+dim[2],u=/feet|foot|ft\b|फीट|[′']/.test(text.toLowerCase())?'ft':'m';
    if(!w||!d||w>200||d>200)return next('Please check the stall dimensions.');
    size=w+' × '+d+' '+u+' = '+Number((w*d).toFixed(2))+' '+u+'²';captured=true;
   }
   const count=q.replace(/\bone\b|एक/g,'1').replace(/\btwo\b|दो/g,'2').replace(/\bthree\b|तीन/g,'3').replace(/\bfour\b|चार/g,'4');
   const open=count.match(/([1-4])\s*(?:open |ओपन |खुली )?(?:sides?|साइड)/)||count.match(/(?:sides?|open)\s*([1-4])$/)||(before==='sides'&&count.match(/^([1-4])(?: open)?$/));
   if(open||/corner booth|corner stall|island stall/.test(q)){const n=open?.[1]||(/island/.test(q)?'4':'2');sides=n+' open side'+(n==='1'?'':'s');captured=true}
   const venueMatch=q.match(/bharat mandapam|yashobhoomi|india expo (?:centre|mart)|biec|hitex|nesco|pragati maidan/i);
   if(venueMatch){venue=venueMatch[0].toUpperCase();captured=true}
   if(/branding only|only branding|sirf branding|graphics only|existing stall/.test(q))scope='Branding only';
   else if(/design only|only design|sirf design/.test(q))scope='Design only';
   else if(/fabrication only|only fabrication|sirf fabrication/.test(q))scope='Fabrication only';
   else if(/fabricat|full build|turnkey/.test(q))scope='Design and fabrication';
   if(skip&&before==='size')size='Size to confirm';
   if(skip&&before==='sides')sides='Open sides to confirm';
  }
  const money=text.match(/(?:₹|rs\.?|inr|budget(?: is| of)?)\s*[:=]?\s*[\d,.]+\s*(?:k|lacs?|lakhs?|लाख)?|\b[\d.]+\s*(?:k|lacs?|lakhs?|लाख)(?![a-z])/i);
  const date=text.match(/\b\d{1,2}(?:\s*[-–]\s*\d{1,2})?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:\s+20\d\d)?\b|\b\d{1,2}[./-]\d{1,2}[./-](?:20)?\d{2}\b|next (?:week|month)|\d+\s*(?:days?|weeks?|din)\b/i);
  if(money){budget=money[0];captured=true}
  if(date){when=date[0];captured=true}
  if(stall&&city&&!city.id&&town)city=town;
  if(goal!=='call'&&currentQuestions().length){
   const wanted=before.startsWith('field:')?before.slice(6):'';
   const explicitTime=date||/tomorrow|next month|urgent|asap|कल तक|अगले हफ्ते/.test(q);
   if(explicitTime&&!date){when=text;captured=true}
   if(wanted&&explicitTime&&!fields[wanted]&&currentQuestions().filter(([k])=>!fields[k]).length===1){
    // A supplied deadline can bypass optional creative questions.
    for(const [k] of currentQuestions())fields[k]||='To confirm';
   }
   let matched=false;
   for(const [key,pattern] of currentQuestions()){
    const hits=q.match(new RegExp(pattern.source,'g'));
    if(!hits)continue;
    if(!wanted&&before==='budget'&&money)continue;
    if(fields[key]&&initialNote){
     const i=initialNote.toLowerCase().indexOf(fields[key]);
     if(i>=0)initialNote=initialNote.slice(0,i)+hits.at(-1)+initialNote.slice(i+fields[key].length);
    }
    fields[key]=['Language','Features','Format','Placement','Screen','Assets'].includes(key)?[...new Set(hits)].join(', '):hits.at(-1);
    matched=true;
   }
   if(wanted&&!matched&&!captured&&!asking&&!fee){
    if(!skip&&['Duration','Quantity','Videos'].includes(wanted)&&/^\d+$/.test(q)){
     fields[wanted]=q+({Duration:' seconds',Quantity:' items',Videos:' videos'})[wanted];
    }else fields[wanted]=skip?'To confirm':text.slice(0,160);
   }
   if(matched)captured=true;
  }
  if(goal==='call'){
   if(before==='call'||/\d\s*(?:am|pm)|morning|afternoon|evening|सुबह|शाम/.test(q))preference=text;
  }else if(!asking&&!fee){
   if(before==='details'&&!dim&&!money&&!date&&(!stall||!town||/hitex|biec|expo mart|pragati|yashobhoomi|mandapam|nesco/.test(q)))details=skip?'Details to discuss':text;
   if(before==='when'&&!captured){
    if(skip||/\d|week|month|today|tomorrow|monday|friday|soon|urgent|asap|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|mahina|din|kal|agle|jaldi|दिन|मही|हफ्त|कल/.test(q))when=skip?'To confirm':text;
    else details=[details,text].filter(Boolean).join(' · ').slice(-650);
   }
   if(before==='budget'&&!captured)budget=skip?'Open to suggestions':text;
   if(before==='scope'&&!scope&&!captured)scope=text;
   if(before==='city'&&!town&&!captured&&!chosen){city={name:text+' (availability to confirm)'};return next(say('Our team will need to confirm availability there.','Wahan ki availability team se confirm karni hogi.'))}
  }
  if(!before&&!services.some(v=>matches(v.short,q))&&text.length>15&&!call&&!asking&&q!=='request a quote'&&q!=='get a quote'&&q!=='request callback'&&!skip&&chosen&&!stall){
   initialNote='Initial request: '+text;

  }
  if(stall&&/meeting|storage|led|light|machine|counter|product display|shelves|kiosk|tv|table|chairs|furniture|sofa|cabin|room|केबिन|स्टोर/.test(q)&&!asking&&!details)details=text;
  let advice='';
  if(!before&&service?.id==='graphics')advice=say('For a campaign, we can adapt one design to several placements.','Ek campaign design ko alag sizes mein adapt kar sakte hain.');
  if(!before&&service?.id==='motion')advice=say('For a trade show screen, we can plan a loop that works without audio.','Exhibition screen ke liye bina sound ke bhi samajh aane wala loop plan kar sakte hain.');
  if(!before&&service?.id==='web')advice=say('For enquiries, start with a focused page and a short form. For online sales, plan a catalogue and checkout.','Enquiries ke liye landing page aur short form kaafi ho sakte hain. Online sale ke liye catalogue aur checkout chahiye.');
  if(!before&&service?.id==='ugc')advice=say('We can plan the hook, creator script and vertical edits around your product.','Product ke hisaab se hook, creator script aur vertical edits plan kar sakte hain.');
  if(stall&&size&&sides&&['city','size','sides',''].includes(before)){
   const idea=({1:['Keep a clear entrance with the counter on one side.','Entry clear rakhein aur counter side mein rakhein.'],2:['Keep the corner open and use the rear wall for product displays.','Corner khula rakhein aur product display back wall par rakhein.'],3:['A central demo area lets buyers approach from three aisles.','Centre mein demo rakhein taaki teen taraf se visitors aa sakein.'],4:['A central display with low counters keeps all four approaches visible.','Beech mein display aur low counters se chaaron taraf se visibility rahegi.']})[sides[0]];
   if(idea)advice=[city?.name,size,sides].filter(Boolean).join(' · ')+'\n'+say(...idea);
  }
  const prefix=fee?say('The team prices each brief individually. I can gather the details for a quote.','Team brief dekhkar price batayegi. Main quote ke liye details le leta hoon.'):before==='city'&&city?.id?say('Yes, we cover '+city.name+'.',city.name+' mein hum kaam karte hain.'):'';
  return next([prefix,advice].filter(Boolean).join('\n'));
 }
 return {answer,basic,converse,context};

}
function leadPayload(brief,name,reply,message,phone){
 return {name,reply,phone:phone?reply:'',service:'Orbit · '+(brief.callback?'Callback · ':'')+brief.service,summary:(brief.callback?'Callback requested':'Quote requested')+' via Orbit\n'+message,files:[],share:false,journey:[],website:''};
}
async function submitOrbit(payload,receipt,send){
 const body=JSON.stringify(payload);
 const request=async(action,session)=>{
  const path='/api/enquiries/'+action+'/'+(session?'?id='+encodeURIComponent(session.id):'');
  const r=await send(path,{method:'POST',headers:{'X-VC-Form':'1','Content-Type':'application/json','X-VC-Upload':session?.token||''},body:session?null:body,signal:AbortSignal.timeout(18000)});
  const result=await r.json().catch(()=>null);
  if(!r.ok||!result){
   if(r.status===410||r.status===403)receipt.session=null;
   throw Error(result?.error||'Could not confirm delivery. Please retry.');
  }
  return result;
 };
 if(!receipt.session||receipt.body!==body){
  receipt.session=await request('start');receipt.body=body;
 }
 const result=await request('finish',receipt.session);
 if(!result.done||!result.ref)throw Error('Could not confirm delivery. Please retry.');
 return result.ref;
}
if(typeof document!=='undefined'){
 const launcher=document.querySelector('.bot-launch'),panel=document.querySelector('#bot-chat');
 if(launcher&&panel){
  const log=panel.querySelector('#bot-log'),form=panel.querySelector('#bot-form'),input=form.querySelector('input'),choices=panel.querySelector('#bot-choices'),stream=panel.querySelector('.bot-stream');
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
   log.append(el('div','bot-reply',aiMode?onDevice?'Local AI mode. Ask a design question in English. Processing stays on this device. Exit AI for quotes and directions.':'AI design mode. Sending a question shares it and your previous AI question with VarahaCraft’s server and Google Gemini. Leave out personal details. For a quote or page directions, exit AI.':'Back to the studio guide.'));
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
    reply.textContent='Studio guide · '+guide.answer(text).text;
   }
   const actions=el('div','bot-actions',''),link=el('a','','Request a quote');
   link.href='/contact/';actions.append(link);reply.append(actions);
   if(reply.isConnected)stream.scrollTop=reply.offsetTop-16;
  }
  const review=panel.querySelector('#orbit-review'),reviewButton=panel.querySelector('#orbit-quote');
  const status=review.querySelector('output'),sendButton=review.querySelector('[type=submit]'),back=review.querySelector('[type=button]');
  const field=key=>review.elements.namedItem(key);
  let busy=false,receipt=null,activeBrief=null;
  function hideReview(){
   review.hidden=true;stream.hidden=form.hidden=false;
   for(const b of panel.querySelectorAll('#bot-tools button,#bot-reset'))b.disabled=false;
   fitKeyboard();
  }
  function openReview(){
   if(busy||!review.hidden)return;
   activeBrief=guide.context();
   const hi=activeBrief.hindi;
   const modelText=activeBrief.summary||'';
   if(review.dataset.last!==modelText||!field('summary').value)field('summary').value=modelText;
   review.dataset.last=modelText;

   const draft=review.querySelector('.orbit-wa');
   draft.href='https://wa.me/'+info.number;
   draft.onclick=()=>{draft.href='https://wa.me/'+info.number+'?text='+encodeURIComponent((activeBrief.callback?'Please call me back. ':'Please send a quote. ')+field('summary').value.trim())};
   if(activeBrief.callback&&!modelText)field('summary').value='Please call me.';
   field('contact').placeholder=activeBrief.callback?'Mobile number':'Email or mobile number';
   field('contact').inputMode=activeBrief.callback?'tel':'text';
   field('arrival').checked=false;
   review.querySelector('.orbit-company').textContent=hi?'Company ka naam (optional)':'Company (optional)';
   review.querySelector('#orbit-source').hidden=!window.vcArrival;
   review.querySelector('#orbit-source span').textContent=(hi?'Main website par kaise aaya, share karein · ':'Share my arrival source · ')+(window.vcArrival||'');
   field('agree').checked=false;
   review.querySelector('h3').textContent=activeBrief.callback?(hi?'Callback ki request':'Request a callback'):(hi?'Apni enquiry check karein':'Review your enquiry');
   review.querySelector('.orbit-consent').textContent=hi?'Meri details VarahaCraft ko bhejein aur is enquiry par mujhse contact karein.':'I agree to share these details with VarahaCraft so the team can contact me about this enquiry.';
   sendButton.textContent=hi?'Enquiry bhejein':'Send enquiry';
   back.textContent=hi?'Chat par wapas':'Back to chat';
   status.textContent='';
   for(const b of panel.querySelectorAll('#bot-tools button,#bot-reset'))b.disabled=true;
   stream.hidden=form.hidden=true;review.hidden=false;review.scrollTop=0;
   review.querySelector('h3').focus({preventScroll:true});
  }
  reviewButton.onclick=openReview;
  review.addEventListener('input',e=>{if(e.target!==field('agree'))field('agree').checked=false});
  back.onclick=()=>{if(!busy){hideReview();input.focus()}};
  review.onsubmit=async event=>{
   event.preventDefault();
   if(busy||review.hidden||!field('agree').checked)return;
   if(document.body.hasAttribute('data-draft')||top!==self){status.textContent='Please use the live website to send an enquiry.';return}
   const name=field('client').value.trim(),contact=field('contact').value.trim(),message=field('summary').value.trim();
   const isPhone=/^\+?[\d ()-]+$/.test(contact)&&/^\d{7,15}$/.test(contact.replace(/\D/g,''));
   if(!name||!message){status.textContent='Please add your name and project details.';return}
   if(!isPhone&&(activeBrief.callback||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact))){status.textContent=activeBrief.callback?'Enter a valid phone number for your callback.':'Check your phone number or email address.';field('contact').focus();return}
   const payload=leadPayload(activeBrief,name,contact,message,isPhone);
   payload.company=field('company').value.trim();
   payload.share=field('arrival').checked;
   payload.source=payload.share?window.vcArrival:'';
   busy=true;sendButton.disabled=back.disabled=true;review.querySelector('fieldset').disabled=true;
   status.textContent='Sending…';
   try{
    receipt??={};
    const ref=await submitOrbit(payload,receipt,fetch);
    const result=el('div','bot-reply',activeBrief.hindi?'Enquiry team ko mil gayi. Reference '+ref:'Your enquiry reached the studio. Reference '+ref);
    const row=el('div','bot-actions',''),follow=el('a','','Follow up on WhatsApp');
    follow.href='https://wa.me/'+info.number+'?text='+encodeURIComponent('Hi, I’m following up on enquiry '+ref);
    follow.target='_blank';follow.rel='noopener noreferrer';row.append(follow);result.append(row);
    review.reset();delete review.dataset.last;receipt=null;hideReview();start();log.append(result);stream.scrollTop=stream.scrollHeight;
   }catch(err){
    status.textContent=err.message||'Could not confirm delivery. Please retry.';
   }finally{busy=false;sendButton.disabled=back.disabled=false;review.querySelector('fieldset').disabled=false}
  };
  const start=()=>{
   review.reset();delete review.dataset.last;receipt=null;
   mode(false);
   guide=getGuide();input.value='';
   while(log.childElementCount>1)log.lastElementChild.remove();
   showOptions(guide.basic.concat(info.custom.slice(0,3).map(i=>i.question)));
   stream.scrollTop=0;
  };
  function ask(text){
   if(!text.trim())return;
   if(text==='Find a page')mode(false);
   if(aiMode&&/quote|call ?back|enquir|quotation|contact|whatsapp/i.test(text))mode(false);
   if(aiMode)return brainstorm(text);
   const res=guide.converse(text),msg=el('div','bot-user',/@|(?:\d[\s.()+-]*){9}|password|passcode|\botp\b|cvv/i.test(text)?'Private details hidden':text);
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
     if(url.startsWith('https:')||title==='3D preview'){a.target='_blank';a.rel='noopener noreferrer'}
     row.append(a);
    }
    bubble.append(row);
   }
   if(res.active){
    const row=el('div','bot-actions',''),reviewLink=el('button','bot-choice',guide.context().hindi?'Team ko bhejein →':'Review & send →');
    reviewLink.type='button';reviewLink.onclick=openReview;
    for(const old of log.querySelectorAll('button'))old.remove();
    row.append(reviewLink);bubble.append(row);
   }
   log.append(msg,bubble);
   while(log.childElementCount>31)log.children[1].remove();
   showOptions(res.options);input.value='';
   stream.scrollTop=Math.max(0,msg.offsetTop-12);
   if(res.review){openReview();return}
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
   if(res.review){openReview();return}
   if(!review.hidden)review.querySelector('h3').focus();
   else if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});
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
