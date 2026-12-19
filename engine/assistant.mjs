import {servicePath} from './services.mjs';
import {esc,scriptJSON} from './editorial.mjs';
const robot=`<svg aria-hidden="true" class="bot-art" width="78" height="86" viewBox="0 0 96 106" fill="none">
 <defs>
 <linearGradient id="shell" x1="0.2" y1="0.04" x2=".78" y2=".93"><stop stop-color="#fff9df"/><stop offset=".27" stop-color="#ffe2a9"/><stop offset=".5" stop-color="#ffbe59"/><stop offset=".84" stop-color="#b76115"/><stop offset="1" stop-color="#ffda93"/></linearGradient>
 <linearGradient id="visor" x1=".36" y1="0" x2=".6" y2="1"><stop stop-color="#505057"/><stop offset=".5" stop-color="#131419"/><stop offset="1" stop-color="#06060a"/></linearGradient>
 <radialGradient id="lamp" cx=".3" cy=".25" r=".8"><stop stop-color="white"/><stop offset=".5" stop-color="#ffdf8c"/><stop offset="1" stop-color="#f48712"/></radialGradient>
 </defs>
 <g stroke="#1a1411" stroke-width="2.4">
 <path d="M29 70Q29 61 48 62T67 70C67 86 57 96 48 96S29 86 29 70Z" fill="url(#shell)"/>
 <path d="M33 69Q48 77 63 69L58 82Q48 88 38 82Z" fill="url(#visor)" stroke-width="1"/>
 <path d="M44 78h8" stroke="#ffd279" stroke-width="3" stroke-linecap="round"/>
 <ellipse cx="21" cy="76" rx="7" ry="13" transform="rotate(26 21 76)" fill="url(#shell)"/>
 <ellipse cx="75" cy="76" rx="7" ry="13" transform="rotate(-26 75 76)" fill="url(#shell)"/>
 <g class="bot-head">
 <path d="M48 20V9" stroke-width="4" stroke="#ffce7b"/><circle cx="48" cy="8" r="5.5" fill="url(#lamp)" stroke-width="1.4"/>
 <rect x="4" y="32" width="88" height="24" rx="9" fill="url(#shell)"/>
 <rect x="11" y="15" width="74" height="53" rx="23" fill="url(#shell)"/>
 <path d="M20 28Q29 16 53 19" stroke="#fff9df" stroke-width="2.5" stroke-linecap="round"/>
 <rect x="17" y="24" width="62" height="37" rx="17" fill="url(#visor)" stroke="#573318"/>
 <path d="M23 35Q26 27 41 27H57" stroke="#fff" stroke-opacity=".3" stroke-linecap="round" stroke-width="2"/>
 <g class="bot-eyes" fill="#ffdb83" stroke="none"><rect x="30" y="35" width="8" height="13" rx="4"/><rect x="58" y="35" width="8" height="13" rx="4"/></g>
 <path d="M43 50Q48 56 53 50" stroke-linecap="round" stroke="#ffe4af" stroke-width="3"/>
 </g></g></svg>`;
 function assistant(state,icon){
  const {studio,services,locations,questions,projects,guideAnswers}=state;
  if(!studio.guideEnabled)return '';
  const info={model:state.theme.stall360&&state.home.some(v=>v.visible&&v.name==='Exhibitions'),brand:studio.name,roam:state.theme.guideRoam,pages:state.pages.map(({id,title})=>({id,title})),number:studio.number,phone:studio.phone,email:studio.email,address:studio.address,hours:studio.hours,reviewUrl:studio.reviewUrl,mapsUrl:studio.mapsUrl,
   services:services.map(({id,name,short,ask,output})=>({id,name,short,ask,output,href:servicePath(id)})),
   locations:locations.map(({id,name,venue})=>({id,name,venue})),questions,custom:guideAnswers,projects:projects.map(({id,title,type})=>({id,title,type}))};
  const name=esc(studio.guideName);
  const welcome=studio.guideGreet?`<aside id="bot-welcome" hidden aria-label="Welcome from ${name}">
   <button type="button" class="bot-dismiss" aria-label="Dismiss welcome">${icon('close',16)}</button>
   <strong>${esc(studio.guideIntro)}</strong>
   <p>I’m ${name}. Where would you like to go?</p>
   <div><a href="/work/">Our work</a><a href="/exhibitions/">Exhibitions</a><button type="button" class="bot-ask">Ask me ${icon('sparkle',13)}</button></div>
  </aside>`:'';
  return `<div id="bot-pilot" hidden><button type="button" class="bot-launch" aria-label="Ask ${name}" aria-haspopup="dialog" aria-controls="bot-chat" aria-expanded="false" aria-description="Drag me anywhere or tap to ask for directions.">${robot}<span>Ask ${name} · Drag to move</span></button>${welcome}</div>
  <dialog id="bot-chat" aria-labelledby="bot-name">
    <div class="bot-top"><div class="bot-symbol">${icon('sparkle',19)}</div><div><h2 id="bot-name">${name}</h2><small>${esc(studio.name)} · Virtual assistant</small></div>
    <button type="button" id="bot-reset" aria-label="Start over" title="Start over">${icon('rotate',21)}</button>
    <button type="button" id="bot-close" aria-label="Close chat">${icon('close',22)}</button></div>
    <div id="bot-tools"><button type="button" id="orbit-quote">Send enquiry</button><button type="button" aria-pressed="false" id="bot-ai" data-cloud="${!!studio.aiGuide}" ${studio.aiGuide?'':'hidden'}>Ask AI</button><button id="bot-find" type="button">Find a page</button><button id="bot-pin" type="button" hidden>Pause flying</button></div>
    <div class="bot-stream"><div id="bot-log" role="log" aria-live="polite" aria-label="Conversation"><div class="bot-reply">${esc(studio.guideWelcome)}</div></div>
    <div id="bot-choices"></div></div>
    <form id="orbit-review" method="dialog" hidden>
     <h3 tabindex="-1">Review your enquiry</h3>
     <fieldset>
      <label>Project details<textarea name="summary" rows="4" required maxlength="1800" placeholder="What do you need?"></textarea></label>
      <label>Your name<input name="client" autocomplete="name" required maxlength="65"></label>
      <label><span class="orbit-company">Company (optional)</span><input name="company" maxlength="90" autocomplete="organization"></label>
      <label>Contact<input name="contact" required maxlength="120" autocomplete="off" placeholder="Email or mobile number"></label>
      <label class="orbit-check" id="orbit-source"><input type="checkbox" name="arrival"><span></span></label>
      <label class="orbit-check"><input type="checkbox" name="agree" required><span class="orbit-consent"></span></label>
     </fieldset>
     <output role="status"></output><div><button type="button" class="bot-choice">Back to chat</button><button type="submit" class="bot-choice">Send enquiry</button></div>
     <a class="orbit-wa" target="_blank" rel="noopener noreferrer">Or open a WhatsApp draft ↗</a>
    </form>
    <form id="bot-form" method="dialog"><div><input aria-label="Ask a question" type="text" placeholder="Ask or type “Open our work”" required maxlength="400" autocomplete="off"><button type="submit" aria-label="Send question"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.9"><path d="M3 3l18 9-18 9 3-9zM6 12h15"/></svg></button></div>
    <small>Automated answers · <a href="https://wa.me/${esc(studio.number)}" rel="noopener noreferrer" target="_blank">Talk to the team</a></small></form>
  </dialog><script type="application/json" id="guide-info">${scriptJSON(info)}</script>`;
 }
export {assistant};
