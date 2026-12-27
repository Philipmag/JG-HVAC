/* J&G: no network dependencies, no tracking, progressive enhancement. */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const cfg=window.JG_CONFIG||{}, core=window.JGCore, motion=window.matchMedia('(prefers-reduced-motion: reduce)');
const svg=path=>'<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">'+path+'</svg>';
const pauseIcon=svg('<path d="M9 5v14M15 5v14"/>'),playIcon=svg('<path d="m8 5 12 7-12 7z"/>');
document.documentElement.classList.add('js');
const header=$('.site-header'), progress=$('.top-progress'), back=$('.backtop');
let queued=false;
function scrollUpdate(){
  const y=window.scrollY||0, height=document.documentElement.scrollHeight-innerHeight;
  if(header)header.classList.toggle('scrolled',y>30);
  if(progress)progress.style.width=(height>0?Math.min(100,y/height*100):0)+'%';
  if(back){back.classList.toggle('visible',y>600);back.hidden=y<=600;}
  queued=false;
}
scrollUpdate();
window.addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(scrollUpdate);}},{passive:true});
window.addEventListener('resize',scrollUpdate,{passive:true});
if(back)back.addEventListener('click',()=>window.scrollTo({top:0,behavior:motion.matches?'auto':'smooth'}));
const toggle=$('.menu-toggle'), menu=$('#mobile-nav');
function closeNav(restore=false){
 if(!toggle||!menu)return;
 menu.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Open menu');
 if(restore)toggle.focus();
}
if(toggle&&menu){
 toggle.addEventListener('click',()=>{if(!menu.hidden){closeNav();return;}menu.hidden=false;toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-label','Close menu');});
 $$('a',menu).forEach(a=>a.addEventListener('click',()=>closeNav()));
 document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!toggle.contains(e.target))closeNav();});
 window.addEventListener('resize',()=>{if(innerWidth>900)closeNav();});
}
const dropdowns=$$('.nav-dropdown');
dropdowns.forEach(d=>d.addEventListener('toggle',()=>{if(d.open)dropdowns.forEach(other=>{if(other!==d)other.open=false;});}));
document.addEventListener('click',e=>dropdowns.forEach(d=>{if(!d.contains(e.target))d.open=false;}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(menu&&!menu.hidden)closeNav(true);dropdowns.forEach(d=>{if(d.open){d.open=false;$('summary',d).focus();}});}});
/* Carousel: manual selection, controlled rotation, keyboard and swipe. */
function swipe(el,fn){
 let start=null;
 el.addEventListener('touchstart',e=>{if(e.touches.length===1)start={x:e.touches[0].clientX,y:e.touches[0].clientY};},{passive:true});
 el.addEventListener('touchcancel',()=>start=null,{passive:true});
 el.addEventListener('touchend',e=>{if(!start)return;const t=e.changedTouches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;start=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)fn(dx<0?1:-1);},{passive:true});
}
$$('[data-carousel]').forEach(carousel=>{
 const slides=$$('[data-slide]',carousel), dots=$$('[data-slide-to]',carousel), play=$('[data-slide-play]',carousel), status=$('[data-slide-status]',carousel);
 if(!slides.length)return;
 let i=0,timer=null,playing=!motion.matches,hover=false,focused=false,inView=true;
 function clear(){if(timer!==null){clearInterval(timer);timer=null;}}
 function sync(){
  clear();
  if(play){play.innerHTML=playing?pauseIcon:playIcon;play.setAttribute('aria-label',playing?'Pause slideshow':'Play slideshow');play.setAttribute('aria-pressed',String(!playing));}
  if(playing&&!hover&&!focused&&!document.hidden&&inView&&!motion.matches)timer=setInterval(()=>show(i+1,false),5500);
 }
 function show(n,announce=true){
  i=(n+slides.length)%slides.length;
  slides.forEach((s,j)=>{const active=j===i;s.classList.toggle('active',active);s.setAttribute('aria-hidden',String(!active));});
  dots.forEach((b,j)=>b.setAttribute('aria-current',String(j===i)));
  $('[data-slide-title]',carousel).textContent=slides[i].dataset.title;
  $('[data-slide-caption]',carousel).textContent=slides[i].dataset.caption;
  if(status&&announce)status.textContent='Slide '+(i+1)+' of '+slides.length+': '+slides[i].dataset.title;
  sync();
 }
 dots.forEach((b,j)=>b.addEventListener('click',()=>show(j)));
 $('[data-slide-prev]',carousel)?.addEventListener('click',()=>show(i-1));
 $('[data-slide-next]',carousel)?.addEventListener('click',()=>show(i+1));
 if(play){play.addEventListener('click',()=>{playing=!playing;sync();});if(motion.matches){play.disabled=true;play.setAttribute('aria-label','Autoplay disabled by reduced motion preference');}}
 carousel.addEventListener('mouseenter',()=>{hover=true;sync();});
 carousel.addEventListener('mouseleave',()=>{hover=false;sync();});
 carousel.addEventListener('focusin',()=>{focused=true;sync();});
 carousel.addEventListener('focusout',e=>{if(!carousel.contains(e.relatedTarget)){focused=false;sync();}});
 carousel.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(i+(e.key==='ArrowRight'?1:-1));}});
 document.addEventListener('visibilitychange',sync);
 if('IntersectionObserver'in window)new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync();},{threshold:.15}).observe(carousel);
 const motionChange=()=>{playing=!motion.matches;if(play)play.disabled=motion.matches;sync();};
 if(motion.addEventListener)motion.addEventListener('change',motionChange);else if(motion.addListener)motion.addListener(motionChange);
 swipe(carousel,d=>show(i+d));show(0,false);
});
/* Filter service and project cards. */
$$('[data-filter-for]').forEach(group=>{
 const key=group.dataset.filterFor, grid=$('[data-filter-grid="'+key+'"]'),status=$('[data-filter-status="'+key+'"]');
 if(!grid)return;
 const items=$$('[data-category]',grid),filters=$$('[data-filter]',group);
 function filter(selected,animate){
  const kind=selected.dataset.filter.toLowerCase();
  filters.forEach(f=>f.setAttribute('aria-pressed',String(f===selected)));
  let count=0;
  items.forEach(item=>{
   const categories=item.dataset.category.toLowerCase().split(/\s*&\s*|\s*,\s*/);
   const visible=kind==='all'||categories.includes(kind)||item.dataset.category.toLowerCase()===kind;
   item.hidden=!visible;
   if(visible){count++;item.classList.remove('waiting');if(animate&&!motion.matches&&item.animate)item.animate([{opacity:.15,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:250,easing:'ease-out'});}
  });
  if(status)status.textContent=count+' '+(key==='services'?'service'+(count===1?'':'s'):'photo'+(count===1?'':'s'))+' shown';
 }
 filters.forEach(f=>f.addEventListener('click',()=>filter(f,true)));
 if(filters.length)filter(filters.find(f=>f.getAttribute('aria-pressed')==='true')||filters[0],false);
});
/* Gallery: use an actual modal dialog, restore focus when dismissed. */
const dialog=$('#lightbox'), gallery=$$('[data-lightbox]');
if(dialog&&gallery.length){
 let current=0,origin=null,visible=[];
 function render(n){
  current=(n+visible.length)%visible.length;const item=visible[current];
  const img=$('#lightbox-img');img.src=item.dataset.src;img.alt=item.dataset.alt;
  $('#lightbox-title').textContent=item.dataset.title;
  $('#lightbox-caption').textContent=item.dataset.description+' ('+(current+1)+' of '+visible.length+')';
  $$('[data-lightbox-prev],[data-lightbox-next]',dialog).forEach(b=>b.disabled=visible.length<=1);
 }
 function finish(){document.body.classList.remove('modal-open');if(origin)origin.focus();origin=null;}
 function close(){if(typeof dialog.close==='function')dialog.close();else{dialog.removeAttribute('open');finish();}}
 gallery.forEach(item=>item.addEventListener('click',e=>{
  e.preventDefault();
  visible=gallery.filter(b=>!b.hidden&&!b.closest('[hidden]'));origin=item;render(visible.indexOf(item));
  if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
  document.body.classList.add('modal-open');$('.dialog-close',dialog).focus();
 }));
 $('.dialog-close',dialog).addEventListener('click',close);
 $('[data-lightbox-prev]',dialog).addEventListener('click',()=>render(current-1));
 $('[data-lightbox-next]',dialog).addEventListener('click',()=>render(current+1));
 dialog.addEventListener('close',finish);
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});
 dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();render(current+(e.key==='ArrowRight'?1:-1));}else if(e.key==='Escape'&&typeof dialog.close!=='function')close();});
 swipe(dialog,d=>render(current+d));
}
/* Native, keyboard-accessible FAQ. */
$$('[data-accordion]').forEach(group=>{const items=$$('details',group);items.forEach(d=>d.addEventListener('toggle',()=>{if(d.open)items.forEach(o=>{if(o!==d)o.open=false;});}));});
/* Form tools. */
function queryLink(base,params){
 const url=new URL(base,location.href);Object.entries(params).forEach(([k,v])=>url.searchParams.set(k,v));return url.href;
}
if(core){
 $$('[data-quick-form]').forEach(form=>{
  const service=form.elements.service, postal=form.elements.postal, err=$('[data-quick-error]',form);
  form.noValidate=true;
  function clear(){err.hidden=true;[service,postal].forEach(f=>f.removeAttribute('aria-invalid'));}
  form.addEventListener('input',clear);
  form.addEventListener('submit',e=>{
   e.preventDefault();clear();const code=core.postal(postal.value);
   let f,msg;
   if(!core.hasService(service.value,cfg.serviceLabels)){f=service;msg='Please choose a service.';}
   else if(!code){f=postal;msg='Enter a valid Canadian postal code, such as K9J 1A1.';}
   if(f){err.textContent=msg;err.hidden=false;f.setAttribute('aria-invalid','true');f.focus();return;}
   location.href=queryLink(form.action,{service:service.value,postal:code});
  });
 });
 $$('[data-area-form]').forEach(form=>{
  const postal=form.elements.postal, result=$('[data-area-result]',form),next=$('[data-area-continue]',form),base=next.getAttribute('href');
  postal.addEventListener('input',()=>{result.hidden=true;next.hidden=true;postal.removeAttribute('aria-invalid');});
  form.addEventListener('submit',e=>{
   e.preventDefault();const r=core.checkPostal(postal.value,cfg);
   result.hidden=false;result.className='area-result '+(r.status==='invalid'?'error':r.status==='in'?'success':'');
   if(r.status==='invalid'){result.textContent='Enter a valid Canadian postal code, such as K9J 1A1.';postal.setAttribute('aria-invalid','true');postal.focus();next.hidden=true;return;}
   postal.value=r.code;postal.removeAttribute('aria-invalid');
   result.textContent=r.status==='in'?'This postal code is in the configured service area. A visit is still subject to availability.':r.status==='out'?'This postal code is outside the listed service area. You can still ask J&G about availability.':'Postal code format looks good. Exact service-area coverage has not yet been confirmed; you can prepare a request to ask about availability.';
   next.href=queryLink(base,{postal:r.code});next.hidden=false;
  });
 });
 const form=$('#request-form');
 if(form){
  const steps=$$('[data-step]',form), tabs=$$('[data-step-tab]'), submit=$('[data-submit]',form), review=$('[data-review]',form), success=$('[data-success]'), download=$('[data-download]'), status=$('[data-form-status]',form), errorBox=$('[data-form-error]',form);
  const fields=['service','postal','timing','issue','name','preference','phone','email','consent'];
  let step=0,busy=false,prepared=null;
  const live=cfg.launchReady===true&&core.endpointValid(cfg.bookingEndpoint);
  function data(){const obj=Object.fromEntries(new FormData(form).entries());obj.consent=form.elements.consent.checked;return obj;}
  function clearErrors(){
   fields.forEach(name=>{let el=$('#'+name+'-error',form);if(el){el.hidden=true;el.textContent='';} $$('[name="'+name+'"]',form).forEach(f=>{f.removeAttribute('aria-invalid');f.removeAttribute('aria-describedby');});});
   errorBox.hidden=true;status.textContent='';
  }
  function displayErrors(errors){
   let first=null;
   Object.entries(errors).forEach(([name,msg])=>{
    const el=$('#'+name+'-error',form), fs=$$('[name="'+name+'"]',form);
    if(el){el.hidden=false;el.textContent=msg;}
    fs.forEach(f=>{f.setAttribute('aria-invalid','true');if(el)f.setAttribute('aria-describedby',el.id);});if(!first&&fs.length)first=fs[0];
   });
   if(first)first.focus();
  }
  function renderReview(){
   review.replaceChildren();
   core.fields(data(),cfg.serviceLabels).forEach(([k,v])=>{const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;row.append(dt,dd);review.append(row);});
  }
  function setStep(n,focus=true){
   step=n;steps.forEach((s,i)=>s.hidden=i!==n);
   tabs.forEach((t,i)=>{t.classList.toggle('active',i===n);t.classList.toggle('complete',i<n);if(i===n)t.setAttribute('aria-current','step');else t.removeAttribute('aria-current');});
   if(n===2)renderReview();
   if(focus){let legend=$('legend',steps[n]);legend.setAttribute('tabindex','-1');legend.focus();}
  }
  function advance(){
   if(busy||step>=2)return;clearErrors();const errors=core.validateStep(data(),step,cfg.serviceLabels);if(Object.keys(errors).length){displayErrors(errors);return;}
   if(step===0)form.elements.postal.value=core.postal(form.elements.postal.value);
   setStep(step+1);
  }
  function preference(){
   const pref=form.elements.preference.value;
   form.elements.phone.required=pref==='phone';form.elements.email.required=pref==='email';
  }
  function done(text){
   prepared=live?null:text;form.hidden=true;success.hidden=false;download.hidden=live;
   $('[data-success-title]',success).textContent=live?'Your service request was received.':'Your request is prepared.';
   $('[data-success-message]',success).textContent=live?'Your request was accepted by the service intake system. This is not a confirmed appointment; J&G must confirm the next steps.':'Nothing was sent to J&G in this preview. Download your request if you would like to keep a copy. No appointment has been booked.';
   success.focus();
  }
  $$('[data-next]',form).forEach(b=>{b.disabled=false;b.addEventListener('click',advance);});
  $$('[data-back]',form).forEach(b=>b.addEventListener('click',()=>{if(!busy){clearErrors();setStep(Math.max(0,step-1));}}));
  form.addEventListener('input',e=>{const field=e.target;if(field.name){const err=$('#'+field.name+'-error',form);if(err)err.hidden=true;field.removeAttribute('aria-invalid');field.removeAttribute('aria-describedby');}if(field.name==='preference')preference();});
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(busy)return;if(step<2){advance();return;}clearErrors();
   const raw=data(), all=core.validate(raw,cfg.serviceLabels);
   if(Object.keys(all).length){const failing=[0,1,2].find(n=>Object.keys(core.validateStep(raw,n,cfg.serviceLabels)).length);setStep(failing,false);displayErrors(core.validateStep(raw,failing,cfg.serviceLabels));return;}
   const payload=core.normalize(raw);
   if(!live){done(core.formatRequest(payload,cfg.serviceLabels));return;}
   busy=true;submit.disabled=true;$$('[data-back]',form).forEach(b=>b.disabled=true);status.textContent='Sending your request…';
   const controller=new AbortController(), timeout=setTimeout(()=>controller.abort(),15000);
   try{
    const response=await fetch(cfg.bookingEndpoint,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({...payload,serviceLabel:cfg.serviceLabels[payload.service]}),credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal});
    if(!response.ok)throw new Error('Rejected');
    const type=response.headers.get('content-type')||'';
    if(type.includes('application/json')){const body=await response.json();if(body&&body.ok===false)throw new Error('Rejected');}
    done();
   }catch(err){errorBox.textContent='We could not confirm receipt. Your details remain here. Please check your connection before trying again, or contact J&G directly.';errorBox.hidden=false;errorBox.setAttribute('tabindex','-1');errorBox.focus();}
   finally{clearTimeout(timeout);busy=false;submit.disabled=false;$$('[data-back]',form).forEach(b=>b.disabled=false);status.textContent='';}
  });
  download.addEventListener('click',()=>{if(!prepared)return;const url=URL.createObjectURL(new Blob([prepared],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='JG-service-request.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  $('[data-reset]',success).addEventListener('click',()=>{prepared=null;form.reset();success.hidden=true;form.hidden=false;clearErrors();preference();setStep(0);});
  const params=new URLSearchParams(location.search), s=params.get('service'), p=core.postal(params.get('postal'));
  if(core.hasService(s,cfg.serviceLabels))form.elements.service.value=s;if(p)form.elements.postal.value=p;
  preference();setStep(0,false);
 }
 /* Contact form: Netlify Forms receives the URL-encoded post. Without JavaScript the browser posts it natively. */
 const contact=$('#contact-form');
 if(contact){
  const send=$('[type="submit"]',contact),status=$('[data-contact-status]',contact),errorBox=$('[data-contact-error]',contact),success=$('[data-contact-success]');
  let busy=false;
  contact.noValidate=true;
  function mark(name,msg){
   const field=contact.elements.namedItem(name),el=$('#contact-'+name+'-error',contact);if(!field||!el)return;
   el.textContent=msg||'';el.hidden=!msg;
   if(msg){field.setAttribute('aria-invalid','true');field.setAttribute('aria-describedby',el.id);}else{field.removeAttribute('aria-invalid');field.removeAttribute('aria-describedby');}
  }
  contact.addEventListener('input',e=>mark(e.target.name));
  contact.addEventListener('submit',async e=>{
   e.preventDefault();if(busy)return;
   const body=new FormData(contact),errors=core.validateContact(Object.fromEntries(body.entries())),failing=Object.keys(errors);
   errorBox.hidden=true;['name','email','phone','message'].forEach(n=>mark(n,errors[n]));
   if(failing.length){contact.elements.namedItem(failing[0]).focus();return;}
   busy=true;send.disabled=true;status.textContent='Sending your message…';
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
   try{
    const response=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(body).toString(),signal:controller.signal});
    if(!response.ok)throw new Error('Rejected');
    contact.reset();contact.hidden=true;success.hidden=false;success.focus();
   }catch(err){errorBox.textContent='We could not confirm that your message was sent. Your details remain here. Please check your connection and try again.';errorBox.hidden=false;errorBox.focus();}
   finally{clearTimeout(timeout);busy=false;send.disabled=false;status.textContent='';}
  });
  $('[data-contact-reset]',success).addEventListener('click',()=>{success.hidden=true;contact.hidden=false;contact.elements.namedItem('name').focus();});
 }
}
/* Reveal only enhanced pages; all page content is present in HTML. */
if('IntersectionObserver'in window&&!motion.matches){
 const io=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.remove('waiting');entry.target.classList.add('revealed');io.unobserve(entry.target);}}),{threshold:0,rootMargin:'0px 0px -8% 0px'});
 document.documentElement.classList.add('reveal-ready');
 $$('.reveal').forEach(el=>{if(el.getBoundingClientRect().top>innerHeight+30&&!el.hidden){el.classList.add('waiting');io.observe(el);}});
 const showAll=()=>{if(motion.matches){io.disconnect();$$('.waiting').forEach(el=>el.classList.remove('waiting'));}};
 if(motion.addEventListener)motion.addEventListener('change',showAll);
}
})();
