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
 /* The photo changes on its own for everyone, and Pause stops it. Reduced-motion visitors get a plain change with no movement (see the CSS). */
 const wait=Number(carousel.dataset.interval)||5500;
 let i=0,timer=null,playing=true,focused=false,inView=true;
 function clear(){if(timer!==null){clearInterval(timer);timer=null;}}
 function sync(){
  clear();
  if(play){play.innerHTML=playing?pauseIcon:playIcon;play.setAttribute('aria-label',playing?'Pause slideshow':'Play slideshow');}
  const running=playing&&!focused&&!document.hidden&&inView;
  carousel.classList.toggle('is-running',running);
  if(running)timer=setInterval(()=>{if(!document.body.classList.contains('modal-open'))show(i+1,false);},wait);
 }
 function show(n,announce=true){
  i=(n+slides.length)%slides.length;
  slides.forEach((s,j)=>{const active=j===i;s.classList.toggle('active',active);s.setAttribute('aria-hidden',String(!active));});
  dots.forEach((b,j)=>b.setAttribute('aria-current',String(j===i)));
  $('[data-slide-title]',carousel).textContent=slides[i].dataset.title;
  $('[data-slide-caption]',carousel).textContent=slides[i].dataset.caption;
  const text=$('[data-slide-text]',carousel),count=$('[data-slide-count]',carousel),strip=$('[data-slide-thumbs]',carousel);
  if(text)text.textContent=slides[i].dataset.text;
  if(count)count.textContent=(i+1)+' of '+slides.length;
  if(strip)strip.scrollLeft=dots[i].offsetLeft-(strip.clientWidth-dots[i].offsetWidth)/2;
  if(status&&announce)status.textContent='Slide '+(i+1)+' of '+slides.length+': '+slides[i].dataset.title;
  sync();
 }
 dots.forEach((b,j)=>b.addEventListener('click',()=>show(j)));
 $('[data-slide-prev]',carousel)?.addEventListener('click',()=>show(i-1));
 $('[data-slide-next]',carousel)?.addEventListener('click',()=>show(i+1));
 if(play)play.addEventListener('click',()=>{playing=!playing;sync();});
 /* Keyboard focus pauses the change so the photo does not move under the visitor. A mouse click does not. */
 carousel.addEventListener('focusin',e=>{const held=e.target.matches(':focus-visible')&&e.target!==play;if(held!==focused){focused=held;sync();}});
 carousel.addEventListener('focusout',e=>{if(focused&&!carousel.contains(e.relatedTarget)){focused=false;sync();}});
 carousel.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(i+(e.key==='ArrowRight'?1:-1));}});
 document.addEventListener('visibilitychange',sync);
 if('IntersectionObserver'in window)new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync();},{threshold:.15}).observe(carousel);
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
/* Visit calendar: pick a day, or a first and last day. Unavailable days stay visible but cannot be chosen. */
function bookingCalendar(box,input){
 const rules={...cfg.booking,closedDates:[...(cfg.booking.closedDates||[])],today:core.businessToday()};
 const body=$('[data-days]',box),title=$('[data-month]',box),prev=$('[data-month-prev]',box),next=$('[data-month-next]',box),status=$('[data-dates-status]',box),clearButton=$('[data-dates-clear]',box),hint=status.textContent;
 const last=core.addDays(rules.today,rules.windowDays);
 let start='',end='',focus=core.addDays(rules.today,rules.minNoticeDays),month='';
 const reason=day=>core.dayBlocked(day,rules);
 while(reason(focus)&&focus<last)focus=core.addDays(focus,1);
 function choose(day){
  if(reason(day))return;
  if(start&&!end&&day>start)end=day;else{start=day===start&&!end?'':day;end='';}
  focus=day;update();
 }
 function update(){
  input.value=start?start+(end?'/'+end:''):'';
  status.textContent=start?core.describeDates(input.value,rules)+(end?'':'. Pick a later day too if you want a range.'):hint;
  clearButton.hidden=!start;$('#dates-error',box).hidden=true;draw();
 }
 function draw(refocus){
  month=focus.slice(0,7);const first=month+'-01',lead=new Date(first+'T00:00:00Z').getUTCDay();
  title.textContent=new Intl.DateTimeFormat('en-CA',{timeZone:'UTC',month:'long',year:'numeric'}).format(new Date(first+'T00:00:00Z'));
  prev.disabled=month<=rules.today.slice(0,7);next.disabled=month>=last.slice(0,7);
  body.replaceChildren();
  for(let day=core.addDays(first,-lead);day.slice(0,7)<=month;){
   const row=body.insertRow();
   for(let i=0;i<7;i++,day=core.addDays(day,1)){
    const cell=row.insertCell();if(day.slice(0,7)!==month)continue;
    const why=reason(day),picked=day===start||day===end,inside=end&&day>start&&day<end,b=document.createElement('button');
    b.type='button';b.textContent=String(Number(day.slice(8)));b.dataset.day=day;b.tabIndex=day===focus?0:-1;
    b.setAttribute('aria-label',core.longDate(day)+(why?', '+why:'')+(picked||(inside&&!why)?', selected':''));
    if(why)b.setAttribute('aria-disabled','true');else b.setAttribute('aria-pressed',String(Boolean(picked||inside)));
    b.className=[why?'closed':'open',picked?'picked':'',inside?'inside':''].filter(Boolean).join(' ');
    if(day===rules.today)b.setAttribute('aria-current','date');
    cell.append(b);
   }
  }
  if(refocus)$('[tabindex="0"]',body).focus();
 }
 function move(day,refocus){focus=day<rules.today?rules.today:day>last?last:day;draw(refocus);}
 const shift=n=>{const d=new Date(month+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);let day=d.toISOString().slice(0,10);while(reason(day)&&core.addDays(day,1).slice(0,7)===day.slice(0,7))day=core.addDays(day,1);move(day);};
 prev.addEventListener('click',()=>shift(-1));next.addEventListener('click',()=>shift(1));
 body.addEventListener('click',e=>{const b=e.target.closest('[data-day]');if(!b)return;const day=b.dataset.day;if(reason(day)){status.textContent=core.longDate(day)+' is '+reason(day)+'. Please pick another day.';return;}choose(day);$('[data-day="'+day+'"]',body).focus();});
 body.addEventListener('keydown',e=>{
  const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key],day=e.target.dataset.day;if(!step||!day)return;
  e.preventDefault();move(core.addDays(day,step),true);
 });
 function clear(){start=end='';update();}
 clearButton.addEventListener('click',()=>{clear();$('[tabindex="0"]',body).focus();});
 update();
 /* Days the owner has blocked. If this cannot be read, the calendar still works and J&G confirms the visit as usual. */
 fetch('/api/availability').then(r=>r.ok?r.json():null).then(a=>{
  if(!a||!a.closed.length)return;
  rules.closedDates.push(...a.closed);
  const lost=(start&&reason(start))||(end&&reason(end));
  while(!start&&reason(focus)&&focus<last)focus=core.addDays(focus,1);
  if(lost){start=end='';}
  update();if(lost)status.textContent='The day you picked is not available. Please pick another.';
 }).catch(()=>{});
 return {rules,clear};
}
/* Netlify answers a form post with 200 only when it has accepted it, and 404 when it has not. */
async function sendForm(form,data){
 const body=new URLSearchParams({'form-name':form.getAttribute('name'),...data}),controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
 try{
  const response=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:body.toString(),signal:controller.signal});
  if(!response.ok)throw new Error('Rejected');
 }finally{clearTimeout(timeout);}
}
const sendFailed='We could not confirm that this was sent. Your details are still here. Please try again, or call '+cfg.phone+'.';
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
   result.textContent=r.status==='in'?'This postal code is in our service area. Visit times depend on availability.':r.status==='out'?'This postal code is outside the listed service area. You can still ask J&G about availability.':'Send a service request with this postal code and J&G will confirm whether we cover your address.';
   next.href=queryLink(base,{postal:r.code});next.hidden=false;
  });
 });
 const form=$('#request-form');
 if(form){
  const steps=$$('[data-step]',form), tabs=$$('[data-step-tab]'), submit=$('[data-submit]',form), review=$('[data-review]',form), success=$('[data-success]'), status=$('[data-form-status]',form), errorBox=$('[data-form-error]',form);
  const fields=['service','postal','timing','dates','issue','name','preference','phone','email','consent'];
  let step=0,busy=false;
  const booking=bookingCalendar($('[data-booking]',form),form.elements.dates);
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
    fs.forEach(f=>{f.setAttribute('aria-invalid','true');if(el)f.setAttribute('aria-describedby',el.id);});if(!first&&fs.length)first=name==='dates'?$('[data-days] [tabindex="0"]',form):fs[0];
   });
   if(first)first.focus();
  }
  function renderReview(){
   review.replaceChildren();
   core.fields(data(),cfg.serviceLabels,booking.rules).forEach(([k,v])=>{const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;row.append(dt,dd);review.append(row);});
  }
  function setStep(n,focus=true){
   step=n;steps.forEach((s,i)=>s.hidden=i!==n);
   tabs.forEach((t,i)=>{t.classList.toggle('active',i===n);t.classList.toggle('complete',i<n);if(i===n)t.setAttribute('aria-current','step');else t.removeAttribute('aria-current');});
   if(n===2)renderReview();
   if(focus){let legend=$('legend',steps[n]);legend.setAttribute('tabindex','-1');legend.focus();}
  }
  function timing(){$('[data-booking]',form).hidden=form.elements.timing.value!==core.PICK;}
  function advance(){
   if(busy||step>=2)return;clearErrors();const errors=core.validateStep(data(),step,cfg.serviceLabels,booking.rules);if(Object.keys(errors).length){displayErrors(errors);return;}
   if(step===0)form.elements.postal.value=core.postal(form.elements.postal.value);
   setStep(step+1);
  }
  function preference(){
   const pref=form.elements.preference.value;
   form.elements.phone.required=pref==='phone';form.elements.email.required=pref==='email';
  }
  function done(){form.hidden=true;success.hidden=false;success.focus();}
  $$('[data-next]',form).forEach(b=>{b.disabled=false;b.addEventListener('click',advance);});
  $$('[data-back]',form).forEach(b=>b.addEventListener('click',()=>{if(!busy){clearErrors();setStep(Math.max(0,step-1));}}));
  form.addEventListener('input',e=>{const field=e.target;if(field.name){const err=$('#'+field.name+'-error',form);if(err)err.hidden=true;field.removeAttribute('aria-invalid');field.removeAttribute('aria-describedby');}if(field.name==='preference')preference();if(field.name==='timing'){timing();$('#dates-error',form).hidden=true;}});
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(busy)return;if(step<2){advance();return;}clearErrors();
   const raw=data(), all=core.validate(raw,cfg.serviceLabels,booking.rules);
   if(Object.keys(all).length){const failing=[0,1,2].find(n=>Object.keys(core.validateStep(raw,n,cfg.serviceLabels,booking.rules)).length);setStep(failing,false);displayErrors(core.validateStep(raw,failing,cfg.serviceLabels,booking.rules));return;}
   const payload=core.normalize(raw);
   busy=true;submit.disabled=true;$$('[data-back]',form).forEach(b=>b.disabled=true);status.textContent='Sending your request…';
   try{
    await sendForm(form,{...payload,service:cfg.serviceLabels[payload.service],dates:core.describeDates(payload.dates,booking.rules),consent:'yes',subject:raw.subject,'bot-field':raw['bot-field']});
    done();
   }catch(err){errorBox.textContent=sendFailed;errorBox.hidden=false;errorBox.setAttribute('tabindex','-1');errorBox.focus();}
   finally{busy=false;submit.disabled=false;$$('[data-back]',form).forEach(b=>b.disabled=false);status.textContent='';}
  });
  $('[data-reset]',success).addEventListener('click',()=>{form.reset();success.hidden=true;form.hidden=false;clearErrors();booking.clear();timing();preference();setStep(0);});
  const params=new URLSearchParams(location.search), s=params.get('service'), p=core.postal(params.get('postal'));
  if(core.hasService(s,cfg.serviceLabels))form.elements.service.value=s;if(p)form.elements.postal.value=p;
  timing();preference();setStep(0,false);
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
   try{
    await sendForm(contact,Object.fromEntries(body.entries()));
    contact.reset();contact.hidden=true;success.hidden=false;success.focus();
   }catch(err){errorBox.textContent=sendFailed;errorBox.hidden=false;errorBox.focus();}
   finally{busy=false;send.disabled=false;status.textContent='';}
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
