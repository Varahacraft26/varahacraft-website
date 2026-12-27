'use strict';
(() => {
  const get = sel=>document.querySelector(sel);
  const data=JSON.parse(get('#brief-data').textContent);
  const form=get('#brief-form'), brief=get('#brief');
  const steps=[...form.querySelectorAll('.brief-step')];
  const goalButtons=[...form.querySelectorAll('[data-goal]')];
  const boxes=[...form.querySelectorAll('[name="service"]')];
  const params=new URLSearchParams(location.search);
  const choices = [...data.services,{id:'other',name:'Other', ask:'Describe your goal, your audience and anything you’d like us to create.'}];
  const service = id=>choices.find(s=>s.id===id);
  const getServices=()=>boxes.filter(c=>c.checked).map(c=>service(c.value));
  let reference=data.projects.find(p=>p.id===params.get('project'));
  let goal='',summary='',activeStep=0;
  const nameField = form.elements.namedItem('name'), message=form.elements.namedItem('message');

  function advance(index,focus=true){
    activeStep=index;
    steps.forEach((step,i)=>{step.hidden=i!==index});
    get('#progress').textContent=`Step ${index+1} of 3`;
    get('.meter i').style.width=`${(index+1)*100/3}%`;
    const heading=steps[index].querySelector('h2');
    if(focus){
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
      const top=brief.getBoundingClientRect().top;
      if(top<88||top>190)brief.scrollIntoView({block:'start'});
    }
  }
  function resetError(){
    get('.form-error').textContent='';
    form.querySelectorAll('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));
  }
  function updateHint(){
    const selected=getServices();
    message.placeholder=selected.length===1?selected[0].ask:'What should we create, who is it for and where will it be seen?';
    const hint=get('#recommendation');
    hint.textContent=goal==='other'?'Select any services that fit, or keep Other and describe what you need.':
      `We suggest ${service(goal).name} for this project. Adjust the selection to fit your brief.`;
  }
  function showReference(){
    get('#ref-project').hidden=!reference;
    get('#ref-project span').textContent=reference?`Inspired by ${reference.title}`:'';
  }
  function suggest(id,focus=true){
    resetError();
    if (reference && id!==reference.service) reference=null;
    if (goal!==id) boxes.forEach(b=>b.checked=b.value===id);
    goal=id;
    goalButtons.forEach(b=>b.setAttribute('aria-pressed', String(id===b.dataset.goal)));
    showReference();
    updateHint();
    advance(1,focus);
  }
  get('#ref-project button').onclick=()=>{reference=null;showReference()};
  for (const button of goalButtons) button.onclick=()=>suggest(button.dataset.goal);
  form.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>advance(Number(b.dataset.back)));
  boxes.forEach(b=>b.onchange=updateHint);
  form.addEventListener('input',resetError);
  function invalid(el,text){
    get('.form-error').textContent=text;
    el.setAttribute('aria-invalid','true');
    el.setAttribute('aria-describedby','form-error');
    el.focus({preventScroll:true});
    el.scrollIntoView({block:'center'});
  }
const selectedFiles=[],picker=get('#client-files'),drop=get('#drop-area'),MB=1024*1024;
  const size=n=>n>=MB?(n/MB).toFixed(1)+' MB':Math.ceil(n/1024)+' KB';
  const totalSize=()=>selectedFiles.reduce((n,f)=>n+f.size,0);
  let payload,session;
  function drawFiles(review=false){
    const list=get(review?'#review-files':'#file-list');
    list.replaceChildren();
    get('#file-count').textContent=selectedFiles.length?selectedFiles.length+'/8 · '+size(totalSize()):'';
    for(const [i,f] of selectedFiles.entries()){
      const li=document.createElement('li'),label=document.createElement('span'),info=document.createElement('small');
      label.textContent=f.name;info.textContent=size(f.size);li.append(label,info);
      if(!review){
        const remove=document.createElement('button');remove.type='button';remove.setAttribute('aria-label','Remove '+f.name);remove.textContent='×';
        remove.onclick=()=>{selectedFiles.splice(i,1);get('#file-error').textContent='';drawFiles()};li.append(remove);
      }
      list.append(li);
    }
  }
  function addFiles(items){
    const errors=[];
    for(const file of items){
     let issue='';
     if(!picker.accept.split(',').includes('.'+file.name.split('.').pop().toLowerCase()))issue='Unsupported file type.';
     else if(selectedFiles.some(f=>f.name===file.name&&f.size===file.size&&f.lastModified===file.lastModified))issue='Already added.';
     else if(!file.size||file.size>10*MB)issue='Choose a non-empty file up to 10 MB.';
     else if(selectedFiles.length>=8||totalSize()+file.size>25*MB)issue='The limit is 8 files and 25 MB total.';
     if(issue)errors.push(file.name+' · '+issue);else selectedFiles.push(file);
    }
    get('#file-error').textContent=errors.join(' ');drawFiles();picker.value='';
  }
  picker.onchange=()=>addFiles(picker.files);
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};
  drop.ondragleave=()=>drop.classList.remove('over');
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');addFiles(e.dataTransfer.files)};
  async function transmit(action,body=null,suffix=''){
    const path='/api/enquiries/'+action+'/'+(session?'?id='+session.id+suffix:'');
    const res=await fetch(path,{method:action==='part'?'PUT':'POST',body,headers:{'X-VC-Form':'1','X-VC-Upload':session?.token||'','Content-Type':action==='part'?'application/octet-stream':'application/json'}});
    const out=await res.json().catch(()=>null);
    if(!res.ok||!out){if(res.status===410||res.status===403)session=null;throw Error(out?.error||'Could not send. Check your connection and retry.')}
    return out;
  }
  function followup(text,subject){
    get('#wa-brief').href=`https://wa.me/${data.phone}?text=${encodeURIComponent(text)}`;
    get('#email-brief').href=`mailto:${data.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  }
  const sendBtn=get('#send-brief'),progress=get('#transfer'),sendStatus=get('#send-status'),edit=get('#review [data-back]');
  sendBtn.onclick=async()=>{
    if(!payload||sendBtn.disabled)return;
    sendBtn.disabled=edit.disabled=true;progress.hidden=false;progress.value=2;
    sendStatus.textContent='Sending your enquiry…';
    sendStatus.classList.remove('error');
    try{
      if(!session)session=await transmit('start',JSON.stringify(payload));
      let sent=0;
      for(const [i,f] of selectedFiles.entries()){
       sendStatus.textContent=`Uploading file ${i+1} of ${selectedFiles.length} · ${f.name}`;
       for(let pos=0,n=0;pos<f.size;pos+=session.chunk,n++){
        const chunk=f.slice(pos,pos+session.chunk);
        await transmit('part',chunk,'&file='+i+'&part='+n);
        sent+=chunk.size;progress.value=5+90*sent/totalSize();
       }
      }
      sendStatus.textContent='Confirming receipt…';
      const out=await transmit('finish');
      if(!out.done)throw Error('Please retry.');
      get('#review h2').textContent='Enquiry received.';window.gtag&&gtag('event','generate_lead',{page_path:location.pathname});
      get('#review-note').textContent=`Your reference is ${out.ref}. ${selectedFiles.length?selectedFiles.length+' file'+(selectedFiles.length===1?'':'s')+' received. ':''}We’ll reply using the contact details you shared.`;
      sendBtn.hidden=edit.hidden=true;get('#start-over').hidden=false;sendStatus.textContent='';
      get('#follow-actions').hidden=get('#follow-label').hidden=false;
      get('#follow-label').textContent='Follow up with your reference';
      followup(`Hi ${data.name}, I just submitted project enquiry ${out.ref}. My name is ${payload.name}.`,out.ref+' · Project enquiry');
      advance(2);
    }catch(error){sendStatus.textContent=error.message;sendStatus.classList.add('error');sendBtn.disabled=edit.disabled=false}
    finally{progress.hidden=true}
  };
  form.onsubmit=e=>{
    e.preventDefault();
    if(activeStep!==1)return;
    const selected=getServices();
    if(!selected.length)return invalid(boxes[0],'Choose a service or select Other.');
    if(!message.value.trim())return invalid(message,'Tell us a little about the project.');
    if(!nameField.value.trim())return invalid(nameField,'Add your name so we know who to reply to.');
    const fields=new FormData(form);
    const name=nameField.value.trim(),company=fields.get('company').trim(),deadline=fields.get('timeline').trim(),email=fields.get('reply').trim(),phone=fields.get('phone').trim(),reply=email||phone;
    if(!reply)return invalid(form.elements.namedItem('reply'),'Enter an email address or phone number.');
    if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return invalid(form.elements.namedItem('reply'),'Check your email address.');
    if(phone&&(!/^\+?[\d ()-]+$/.test(phone)||!/^\d{7,15}$/.test(phone.replace(/\D/g,''))))return invalid(form.elements.namedItem('phone'),'Check your phone number.');
    const intro=`Hi ${data.name},\n\nI’m ${name}${company?' from '+company:''}.`;
    const goalName=goalButtons.find(b=>b.dataset.goal===goal).textContent.trim();
    const serviceNames=selected.map(s=>s.name).join(', ');
    summary=[intro,goal!=='other'?`My goal is to ${goalName.charAt(0).toLowerCase()+goalName.slice(1)}.`:'',
      serviceNames!=='Other'?`I’m interested in ${serviceNames}.`:'',
      reference?`I liked your ${reference.title} project.`:'',
      message.value.trim(),deadline?`Preferred timeline\n${deadline}`:'',
      reply?`You can reach me at ${[email,phone].filter(Boolean).join(" or ")}.`:'',
      'Could you share the next steps and an estimate?'].filter(Boolean).join('\n\n');
session=null;
    const share=get('#share-journey').checked&&!get('#share-pages').hidden;
    payload={name,reply,phone,summary,service:serviceNames,company,website:fields.get('website'),files:selectedFiles.map(({name,size})=>({name,size})),share,source:share?window.vcArrival:'',journey:share?window.studioJourney:[]};
    get('#shared-pages').hidden=!share;get('#shared-pages').textContent=share?'Shared pages · '+payload.journey.join(', '):'';
    sendStatus.textContent='';drawFiles(true);
    get('#summary-text').textContent=summary;
    get('#follow-label').hidden=get('#follow-actions').hidden=selectedFiles.length>0;
    followup(summary,`Project enquiry from ${company||name}`);
    get('#copy-brief span').textContent='Copy brief';
    advance(2);
  };
  get('#copy-brief').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(summary);
      get('#copy-brief span').textContent='Brief copied';
    }catch{
      const range=document.createRange(),sel=window.getSelection();
      range.selectNodeContents(get('#summary-text'));sel.removeAllRanges();sel.addRange(range);
      let copied=false;
      try{copied=document.execCommand('copy')}catch{}
      get('#copy-brief span').textContent=copied?'Brief copied':'Text selected. Choose Copy';
    }
  };
  get('#download-brief').onclick=()=>{
    const url=URL.createObjectURL(new Blob([summary],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url;
    a.download='VarahaCraft-project-brief.txt';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),5000);
  };
  const preset=reference?.service || params.get('service');
  if(service(preset)){
    suggest(preset,false);
    if(preset==='exhibition'&&params.has('plan'))message.value=params.get('plan').slice(0,180);
    if(preset==='exhibition'&&params.has('city')){
     const getParam=key=>(params.get(key)||'').slice(0,120);
     const w=Number(params.get('width')),d=Number(params.get('depth'));
     message.value=[getParam('scope'),getParam('layout'),getParam('city'),getParam('event'),w>0&&d>0?w+' × '+d+' m ('+Number((w*d).toFixed(2))+' m²)':'',getParam('sides')+' open side(s)'].filter(Boolean).join('\n');
    }
    if(matchMedia('(max-width:930px)').matches)requestAnimationFrame(()=>brief.scrollIntoView({behavior:'instant'}));
  }
})();
