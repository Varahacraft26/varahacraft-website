const entries=new Map([
 ['print',['print-and-installation','Large Format Printing & Signage Installation','How do you prepare graphics for an existing wall?','First measure the visible area and mark doors, switches and panel joints. A printed logo that looks centred on a drawing can land across a seam at full scale. We plan panel splits and review the artwork at print size before fitting.','Send a straight-on photo of the site, finished dimensions, the artwork if you have it, and details of access and installation hours. For an exhibition, include your stand number and handover date.']],
 ['cgi',['3d-product-advertising','3D Product Animation & CGI Advertising in India','When does a product need CGI?','A cutaway can show how a pump works inside a sealed casing. A close-up can show how light moves across glass or metal. For a range of colours, we can plan one camera angle and repeat it for each finish.','Send front, side and back photos, dimensions, label artwork and a list of variants. A CAD model helps if the product has moving parts. Include the screen size and film duration.']],
 ['brand',['brand-identity-design','Brand Identity & Logo Design','Do I need a logo or a full identity?','A logo is enough when your colours, type and layouts already work together. If packaging, sales decks and signage all look different, a shared set of rules gives each supplier the same starting point.','Tell us the exact brand name, what you sell and where customers will see the mark first. Include any existing logos, packaging sizes and elements you want to keep.']],
 ['ugc',['ugc-video-ads','UGC Video Production & Ads in India','What should a short product demo show?','Start with a question, show the product in use and give viewers one clear next step. For a skincare launch, a close-up of texture can explain more than a list of features. Different openings can use the same demo.','Share the product, audience, language, approved claims, preferred creator style and placement. Specify how long the ad will run and how many versions you want.']],
 ['web',['website-design','Website Design & Development in India','Should I choose a landing page or a full website?','A single campaign with one offer can use a landing page. A company selling several services benefits from separate pages where customers can see examples and send a relevant enquiry.','Send your current URL, the pages you need, and what a visitor should do. Tell us who will update the website and which forms, payment tools or catalogues you need to keep.']],
 ['graphics',['graphic-design','Graphic Design for Print & Digital','Can the same design run on a phone and a stall wall?','The idea can stay the same. On a phone the copy needs to work in a narrow crop. On a stall, the main message has to clear furniture and remain readable from the aisle. We plan each layout at its final size.','Share the copy, original logo files, images and the final sizes. For print, include the supplier’s bleed, safe area and colour requirements. For an existing stand, send the wall measurements.']],
 ['motion',['motion-graphics','Motion Graphics & Animated Brand Films','How should we plan motion for an exhibition screen?','Visitors may start watching halfway through a loop. Give each scene a clear visual and a short caption that makes sense with the sound off. Check how the final frame returns to the first.','Send the screen resolution and orientation, running time, brand artwork and any sound restrictions. Include the exact text that needs to appear on screen.']]
 ]);
 function servicePath(id){
  if(id==='exhibition')return '/exhibitions/';
  return '/services/'+(entries.get(id)?.[0]||id)+'/';
 }
 const advice={
  web:['Can I update the website after launch?', 'For a business website with an admin panel, decide who will edit services, upload images and receive enquiries. We can build those controls into the site. For an online store, also list the products, payment methods and delivery options you need.', 'brand','Plan your brand identity'],
  ugc:['How many UGC videos do I need for a campaign?', 'Start with one product demonstration. For Instagram Reels and Meta ads, try a question in one opening and a close-up of the product in another. Keep the offer and length the same so you can compare the two versions. Confirm where and how long you can run each ad.', 'cgi','Add a CGI product shot'],
  cgi:['What does a 3D product animation cost depend on?', 'A single rotating product needs a different brief from a film with moving parts and multiple scenes. A ready 3D model, the number of finishes, the shot list and the output resolution all affect the quote.', 'motion','Explore animated graphics'],
  graphics:['How do you design exhibition stall graphics?', 'Send the visible size of each panel, a photo of the frame and the position of the counter. We align the artwork across joints, keep key text above the furniture and prepare print files to the fabricator’s specifications.', 'print','Plan printing and installation'],
  motion:['Can you adapt a brand film for different screens?', 'For a vertical social ad we reframe the product and captions. For a wide exhibition LED wall we use the actual pixel dimensions and plan a loop that visitors can follow without audio.', 'exhibition','Plan your exhibition stall'],
  print:['Can you install graphics on a stall built by another contractor?', 'Yes. Share the panel layout, printed sizes, venue, surface type and access window. We can quote for printing and fitting separately from the stand structure.', 'exhibition','Compare full stall fabrication'],
  brand:['Which logo files will my suppliers need?', 'For a shop sign or printed stall, ask for a vector logo and colour references. For your website and social profiles, plan for small screens, square crops and a version that reads clearly on a dark background.', 'web','Plan your website']
 };
 function servicePages({services,projects,heading,workGrid,page,cta,label,studio}){
  for(const s of services.filter(v=>v.id!=='exhibition')){
   const [,title,question,answer,brief]=entries.get(s.id)||[null,s.name,'How can we help?',s.goal,s.ask||s.summary];
   const [extra,detail,target,anchor]=advice[s.id]||[];
   const more=extra?`<h3>${extra}</h3><p>${detail}</p>${services.some(other=>other.id===target)?`<p><a class="textlink" href="${servicePath(target)}">${anchor}</a></p>`:''}`:'';
   const related=projects.filter(p=>p.service===s.id).sort((a,b)=>Number(b.id===s.ref)-Number(a.id===s.ref)).slice(0,2);
   page(servicePath(s.id).slice(1,-1),`${title} | ${studio.name}`,s.summary,
    heading('Creative services',({web:'Website design & development',ugc:'UGC video production',cgi:'3D product animation & CGI ads',print:'Large format printing & installation',brand:'Brand identity & logo design'})[s.id]||s.name,s.summary)+`<section class="wrap local-grid">
    <div><img src="${s.photo}" alt="${s.alt||s.name}" style="object-position:${s.focus||'center'}" fetchpriority="high"></div>
    <div>${label("Project scope")}<h2>What we <em>deliver.</em></h2><p>${s.output}.</p>${s.skills?`<p>${s.skills}</p>`:""}
    <h3>${question}</h3><p>${answer}</p>${more}${({
 ugc:'<h3>What should a UGC video production agency quote separately?</h3><p>Ask for the number of hooks, languages, creator fees, editing rounds and paid ad usage period. For a test campaign, compare two opening lines against the same product demo and call to action.</p>',
 cgi:'<h3>Can CGI production start without a CAD file?</h3><p>Share front, side and back photos, measurements and label artwork. Ask for modelling as a separate item so you can reuse the approved model across product films and social ads.</p>',
 web:'<h3>What should a lead generation website include?</h3><p>Give each service a clear page, show relevant examples and let visitors share a brief on mobile. Track submitted enquiries separately from WhatsApp clicks to see which campaigns bring actual requests.</p>'
 })[s.id]||''}<h3>What to send for a quote</h3><p>${brief}</p>
    ${cta("Start a brief","/contact/?service="+s.id)}</div></section>`+
    `<section class="wrap studio-work block-space"><div class="section-head"><h2>${related.length?'Related <em>work.</em>':'Our <em>services.</em>'}</h2><a class="btn outline" href="/services/">All services</a></div>${related.length?workGrid(related):''}</section>`,
    {cover:s.photo,service:s.id});
  }
 }
export {servicePath,servicePages};
