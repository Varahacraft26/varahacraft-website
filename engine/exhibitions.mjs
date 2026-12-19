import {venues} from './venues.mjs';
function exhibitions({studio,locations,gallery,questions,page,cta,label,icon,theme,showModel}){
 const citylinks=`<section class="wrap territory block-space">${label("Service areas")}<h2>Where we <em>build.</em></h2><div class="city-list">${locations.map(l=>`<a href="/exhibitions/${l.id}/">${l.name}${icon("sparkle",18)}</a>`).join("")}</div></section>`;
 const guideLinks=`<section class="wrap territory block-space">${label('Exhibitor guides')}<h2>Plan by <em>venue.</em></h2><div class="city-list">${venues.map(([id,name])=>`<a href="/exhibitions/${id}/">${id==='biec'?'BIEC':name}${icon('sparkle',18)}</a>`).join('')}</div></section>`;
 const planner=(id="",venue="")=>`<section class="wrap plan block-space" id="planner">
 <div><div>${label("Stall planner")}<h2>Plan your <em>space.</em></h2><p>Enter your booked dimensions to start an enquiry. You can add dates, product details and a budget before you send it.</p>${id==='guide'?'':'<a class="textlink" href="/exhibitions/stall-cost-guide/">How to compare stall quotes</a>'}</div>
 <div class="layout-card" data-layout="${theme.planner3D?'3d':'plan'}"><div class="layout-bar"><output id="layout-size" aria-live="polite">6 × 4 m · 24 m²</output><button type="button" hidden id="layout-switch">Floor plan</button></div><div class="plot" aria-hidden="true"><div id="diagram"><b id="area">24 m²</b></div></div><small id="layout-note">Gold lines show closed sides. The aisle is at the front.</small></div></div>
 <form action="/contact/" method="get" id="stall-form">
 <input type="hidden" name="service" value="exhibition">
 <label class="field">City<select name="city">${locations.map(l=>`<option${l.id===id?" selected":""}>${l.name}</option>`).join("")}</select></label>
 <label class="field">What do you need?<select name="scope"><option>Design, fabrication and branding</option><option>Stall design only</option><option>Fabrication from an existing design</option><option>Branding and graphics only</option></select></label>
 <div class="field-row"><label class="field">Front width (m)<input required name="width" type="number" min="0.5" step="0.1" max="200" value="6"></label><label class="field">Depth (m)<input required name="depth" type="number" min="0.5" step="0.1" max="200" value="4"></label></div>
 <label class="field">Open sides<select name="sides"><option value="1">One · Front</option><option value="2" selected>Two · Corner</option><option value="3">Three · Peninsula</option><option value="4">Four · Island</option></select></label>
 <label class="field">Display layout<select name="layout"><option>Meeting table and reception</option><option>Product display plinths</option><option>Machine demonstration</option><option>Open floor</option></select></label>
 <label class="field">Show and dates (optional)<input name="event" value="${venue}" maxlength="120" placeholder="Event, hall and dates"></label>
 <label class="field">Budget calculator · optional total in ₹<input id="budget-total" type="number" min="1" max="999999999" step="1" inputmode="numeric" placeholder="Your stall budget" autocomplete="off"></label>
 <output id="budget-result" aria-live="polite">Enter a budget to see your allowance per m². This is for planning only.</output>
 <div class="plan-send"><button class="btn gold">Request a quote ${icon("sparkle",16)}</button><a class="btn outline" id="plan-wa" hidden rel="noopener noreferrer" target="_blank" href="https://wa.me/${studio.number}">${icon('wa',17)} Quote on WhatsApp</a></div></form>
 </section>`;
 const views=`<div class="gallery wrap">
 <div class="gallery-stage">${gallery.map((v,i)=>`<figure data-view="${i}" ${i?"hidden":""}>${v.video?`<video controlslist="nodownload" src="${v.video}" controls playsinline preload="none" poster="${v.photo}" aria-label="${v.alt}"></video>`:`<img src="${v.photo}" alt="${v.alt}" ${i?'loading="lazy"':'fetchpriority="high"'}>`}</figure>`).join("")}</div>
 <div class="view-control"><p>VarahaCraft pavilion · 3D design concept</p><div class="choices">${gallery.map((v,i)=>`<button type="button" data-view-select="${i}" aria-pressed="${!i}">${v.name}</button>`).join("")}</div></div></div>`;
 const main=`<section class="wrap exhibit-intro">${label("Exhibitions")}<h1>Exhibition stall design<br> <em>&amp; fabrication.</em></h1><div><p>Our exhibition stall design and fabrication team in India works in ${locations.map(l=>l.name).join(", ").replace(/, ([^,]+)$/," and $1")}. See your stand in 3D before we build it on the show floor.</p><span class="model-links">${showModel?'<a href="/#exhibition-stalls" class="btn gold">'+icon('rotate',21)+'View 360° stall</a>':''}${cta("Plan your stall","#planner",showModel?'outline':'gold')}</span></div></section>`;
 const shows=[
  ['2027-01-21','SATTE','19–21 January 2027','Yashobhoomi, New Delhi','https://www.satte.in/','Delhi NCR','Plan space for travel presentations and separate seating for buyer meetings.'],
  ['2027-01-27','IMTEX','21–27 January 2027','BIEC, Bengaluru','https://www.imtex.in/about-the-event.php','Bengaluru','Send machinery weights, power requirements and a loading plan before finalising the platform.'],
  ['2027-02-24','ELECRAMA','20–24 February 2027','India Expo Mart, Greater Noida','https://elecrama.com/press-media/','Greater Noida','Electrical equipment · Mark panel access, cable routes and demonstration space on the floor plan.'],
  ['2027-04-30','electronica India','28–30 April 2027','Greater Noida','https://electronica-india.com/en/trade-fair/','Greater Noida','Electronics · Group components by application and allow a seated bench for product tests.'],
  ['2027-09-24','electronica India','22–24 September 2027','Bengaluru','https://electronica-india.com/en/trade-fair/','Bengaluru','Electronics · Send screen sizes, powered demo stations and the number of sample cases.']
 ].filter(([date])=>Date.now()<=Date.parse(date+'T23:59:59+05:30'));
 const events=shows.length&&studio.showEvents?`<section class="wrap upcoming block-space">${label('Exhibitor calendar')}<h2>Exhibiting in <em>2027?</em></h2>${shows.map(([,name,date,venue,url,city,tip])=>`<article><div><h3>${name}</h3><p>${date} · ${venue}</p></div><p>${tip}</p><div><a class="textlink" href="${url}" target="_blank" rel="noopener noreferrer">Official dates ↗</a><a class="textlink" href="?city=${encodeURIComponent(city)}&amp;event=${encodeURIComponent(name+' · '+date+' · '+venue)}#planner">Request a quote ↓</a></div></article>`).join('')}</section>`:'';
 const steps=`<section class="wrap build-story block-space"><div class="stage-images">${gallery.slice(0,3).map((item,i)=>`<img loading="lazy" decoding="async" width="900" height="600" src="${item.photo}" alt="${item.alt}" class="${i===0?'current':''}">`).join('')}<small>3D concept</small></div><div class="story-copy">
  <div><small>Design</small><h3>Plan the layout</h3><p>We work from your floor plan and open sides. Review a 3D design with product positions, meeting space, storage and fascia sightlines.</p></div>
  <div><small>Fabrication</small><h3>Build the stand</h3><p>Once the design and finishes are approved, we fabricate the walls, counters and display units and coordinate assembly at the venue.</p></div>
  <div><small>Branding</small><h3>Fit the graphics</h3><p>We size the signage, wall graphics and screen content to the finished stall. If your stand is already built, book just the branding work.</p></div>
 </div></section>`;
 const faq=`<section class="wrap faq block-space">${label("Common questions")}<h2>Before the <em>show.</em></h2>${questions.map(q=>`<details><summary>${q.question}${icon('plus',23)}</summary><p>${q.answer}</p></details>`).join("")}</section>`;
 page("exhibitions","Exhibition Stall Design & Fabrication in India | VarahaCraft","Plan a custom exhibition stall in Delhi NCR, Mumbai, Hyderabad or Bengaluru. Get 3D stall design, fabrication, graphics and installation, or branding for an existing stand.",'<div class="wrap exhibition-lead">'+main+views+'</div>'+(studio.showConcept?'<div class="wrap concept-link"><a class="textlink" href="/work/#stall-concept">Explore a 6 × 4 m lighting stall concept ↗</a></div>':'')+steps+citylinks+planner()+events+guideLinks+faq,{cover:gallery[0].photo,exhibition:true});
page("exhibitions/stall-cost-guide","Exhibition Stall Cost per m² in India | Budget Calculator","Compare exhibition stall quotations for a 6 × 4 m space. Check the scope for design, fabrication, lighting, graphics, transport, installation and dismantling.",
 `<section class="wrap exhibit-intro"><a class="textlink" href="/exhibitions/">All exhibitions</a><h1>Exhibition stall<br><em>costs in India.</em></h1><div><p>Two stalls with the same floor area can cost different amounts. First compare the build, materials and services each supplier has included.</p>${cta("Request a quote","#planner")}</div></section>
 <section class="wrap local-grid"><div><img src="${gallery[0].photo}" alt="${gallery[0].alt}"><small>Illustrative stall design</small></div>
 <div>${label("Worked example")}<h2>A 6 × 4 m stall</h2><p>A 6 m frontage and 4 m depth give you 24 m² of floor space. If the front and one side open onto aisles, a full back wall and one side wall add up to 10 running metres. With only the front open, three full walls add up to 14 metres.</p>
 <h3>How do I calculate stall fabrication cost per m²?</h3><p>Divide the fabrication subtotal by the booked floor area. For this 24 m² corner stall, divide by 24. Compare design, lighting, graphics, freight and installation separately if a contractor excludes them. Keep venue rental outside the fabrication subtotal.</p><a class="textlink" href="#planner">Calculate my budget per m² ↓</a>
 <h3>What does that change?</h3><p>At an example wall height of 3 m, the two layouts have 30 m² and 42 m² of inside wall surface before doors and cutouts. The extra 12 m² may affect framing, finishing and printing. Check the permitted height in your organiser’s manual.</p>
 <h3>Already have a stand?</h3><p>If the organiser supplies the structure, ask for a graphics and installation quote using the visible panel sizes. If you have an approved custom design, share its drawings and finishes for a fabrication quote.</p></div></section>
 <section class="wrap build-story block-space"><div class="stage-images">${gallery.slice(0,3).map((item,i)=>`<img loading="lazy" decoding="async" width="900" height="600" src="${item.photo}" alt="${item.alt}" class="${i===0?'current':''}">`).join('')}<small>3D concept</small></div><div class="story-copy"><div><small>01</small><h3>Structure and finishes</h3><p>Compare the raised floor, wall heights, paint or laminate, overhead fascia and storage. Ask for the quantities and finish of each counter and display unit.</p></div>
 <div><small>02</small><h3>Branding and equipment</h3><p>List each graphic by size. Check illuminated logos, screens, power points and furniture separately. Confirm which items are rented and who pays the venue for electricity.</p></div>
 <div><small>03</small><h3>Show floor costs</h3><p>Confirm transport, handling, assembly, on-site support and dismantling. Ask whether taxes, deposits and organiser fees appear in the quoted total or are payable separately.</p></div></section>`+planner("guide")+citylinks,{cover:gallery[0].photo});
 for(const [id,name,place,region,url,title,lead,q1,a1,q2,a2] of venues){
  const local=locations.find(l=>l.id===region);
  const short=id==='biec'?'BIEC':name;
  page('exhibitions/'+id,short+' Exhibition Stall Planning Guide | VarahaCraft','Plan an exhibition stall at '+name+' in '+place+'. '+lead.split('. ')[0]+'.',
   `<section class="wrap exhibit-intro">${label(place)}<h1>${short}<br><em>Stall planning guide.</em></h1><div><p>${name} · ${place}. Check your event manual for the current deadlines and permitted dimensions.</p>${cta('Request a quote','#planner')}</div></section>
   <section class="wrap local-grid"><div><img fetchpriority="high" src="${local?.photo||gallery[0].photo}" alt="Illustrative exhibition stand concept"><small>3D concept · Illustrative layout</small></div><div>${label('Planning checklist')}<h2>${title}</h2><p>${lead}</p><a class="textlink" href="${url}" target="_blank" rel="noopener noreferrer">Venue website ↗</a></div></section>
   <section class="wrap faq block-space"><h2>Before you <em>book.</em></h2><details open><summary>${q1}${icon('plus',23)}</summary><p>${a1}</p></details><details><summary>${q2}${icon('plus',23)}</summary><p>${a2}</p></details>${local?`<a class="textlink" href="/exhibitions/${region}/">Stall design and fabrication in ${local.name} ↗</a>`:''}</section>`+planner(region,short)+guideLinks,{cover:local?.photo||gallery[0].photo});
 }
 for(const city of locations){
 const {id,name,photo,area,venue,link,tip,example,layout,request}=city;
 page(`exhibitions/${id}`,`Exhibition Stall Design & Fabrication in ${name} | VarahaCraft`,`VarahaCraft designs, fabricates and brands exhibition stalls in ${name}. See planning guidance for ${venue} and send your stand dimensions for a quote.`,
 `<section class="wrap exhibit-intro"><a class="textlink" href="/exhibitions/">All exhibitions</a><h1>Exhibition stall design<br>in <em>${name}.</em></h1><div><p>VarahaCraft handles custom stall fabrication, 3D layouts, branding and on-site installation across ${area}.</p>${cta("Start a brief","#planner")}</div></section>
 <section class="wrap local-grid">
 <div><img src="${photo}" alt="VarahaCraft exhibition stall concept"><small>Illustrative 3D stall design</small></div>
 <div>${label("Venue planning")}<h2>${venue}</h2><p>${tip}</p>${link?`<a class="textlink" rel="noopener noreferrer" target="_blank" href="${link}">Venue information</a>`:""}
 <h3>What should a stall contractor in ${name} quote for?</h3><p>${({
 'greater-noida':'For India Expo Mart, give the hall, stand number and unloading window. Separate freight and handling from the cost of the walls, fascia and product displays.',
 'noida':'Share the actual venue pin and delivery hours. For a reusable display, ask for separate prices for storage, reprinting and reassembly at the next event.',
 'delhi-ncr':'Identify the Delhi venue and hall before pricing transport. Ask who submits the drawings and which electrical and rigging charges the organiser bills directly.',
 'mumbai':'For a Mumbai build, compare the cost of delivery, overnight installation and removal. Show the largest display and access route on the plan so the fabricator can size modular sections.',
 'hyderabad':'For live demonstrations, list the equipment footprint and electrical load. Check whether the quote includes cable covers, a lockable store and a screen mount.',
 'bengaluru':'For BIEC machinery exhibits, confirm which team unloads and places the equipment. Price platform cutouts, cable routes and dismantling separately.'
 })[id]||'Share the hall plan, installation window and product dimensions for an itemised build quote.'}</p><a class="textlink" href="/exhibitions/stall-cost-guide/?city=${encodeURIComponent(name)}#planner">Check your budget per m²</a>
 <h3>${example}</h3><p>${layout}</p><h3>What to send us</h3><p>${request}</p>${id==='delhi-ncr'?`<h3>Delhi, Noida and Greater Noida</h3><p>For Bharat Mandapam at Pragati Maidan or Yashobhoomi in Dwarka, mark the hall entrance and aisle direction on your plan so the fascia faces approaching visitors. For India Expo Mart in Greater Noida, send the loading slot and dimensions of the largest product. If dispatching from Noida, include the pickup address and packing size in your brief.</p>`:''}</div></section>`+planner(id)+guideLinks+citylinks,{cover:photo,exhibition:true,city:id});
 }
 const model=`<figure class="model" data-pavilion>
  <div class="model-view" data-spin aria-label="Rotate the VarahaCraft exhibition stall" aria-description="Drag or use the arrow keys to turn the model. Home returns to the front.">
   <img src="/assets/pavilion.png" width="1200" height="800" loading="lazy" decoding="async" alt="VarahaCraft exhibition stall concept with navy fascia, gold trim and two open sides">
  </div>
  <figcaption class="model-controls" hidden>
   <button type="button" data-run aria-label="Pause stall rotation">${icon('pause',16)}${icon('play',16)}</button>
   <button type="button" data-turn="-45" aria-label="Rotate stall left"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m15 5-7 7 7 7"/></svg></button>
   <output aria-live="off">028°</output>
   <button type="button" data-turn="45" aria-label="Rotate stall right"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m9 5 7 7-7 7"/></svg></button>
   <button type="button" data-front>Front view</button>
  </figcaption>
 </figure>`;
 return `<section id="exhibition-stalls" class="wrap expo-feature block-space">${theme.stall360?model:`<a href="/exhibitions/"><img loading="lazy" src="${gallery[0].photo}" alt="${gallery[0].alt}"></a>`}<div>${label("Exhibitions")}<h2>From 3D design to <em>show floor.</em></h2><p>Exhibition stall design, fabrication and branding across ${locations.map(l=>l.name).join(", ").replace(/, ([^,]+)$/," and $1")}.</p><div class="plan-send">${cta('Plan my stall','/exhibitions/#planner')}<a href="/exhibitions/" class="textlink">Explore stalls ${icon("grid",16)}</a></div><a class="textlink cost-link" href="/exhibitions/stall-cost-guide/">Compare quotes &amp; calculate your budget per m² →</a>${theme.stall360?'<span class="model-hint">'+icon('rotate',20)+'360° concept · Drag to rotate</span>':''}</div></section>`;
}
export {exhibitions};
