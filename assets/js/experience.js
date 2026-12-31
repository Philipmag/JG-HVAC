/* J&G local 3D motion, anime-style panel cuts and accessible swipe service chooser. */
(function(root){
'use strict';
// A small, testable state machine. A swipe never submits or books anything.
const stateCore={
 create(count){return {count:Math.max(0,Number(count)||0),index:0,selected:null,history:[]};},
 advance(state,action,service){
  if(state.index>=state.count||!['skip','choose'].includes(action))return state;
  return {...state,index:state.index+1,selected:action==='choose'?service:state.selected,history:[...state.history,{index:state.index,selected:state.selected}]};
 },
 undo(state){if(!state.history.length)return state;const last=state.history[state.history.length-1];return {...state,...last,history:state.history.slice(0,-1)};},
 clear(state){return {...state,selected:null};},
 reset(state){return stateCore.create(state.count);}
};
if(typeof module==='object'&&module.exports){module.exports=stateCore;return;}
if(typeof document==='undefined')return;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const reduce=root.matchMedia('(prefers-reduced-motion: reduce)');
const duration=()=>reduce.matches?0:290;
const icon=(path)=>'<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">'+path+'</svg>';
// Original Blender-rendered silent product motion. A still image remains underneath.
$$('[data-equipment-video]').forEach(video=>{
 const slide=video.closest('[data-slide]'),carousel=video.closest('[data-carousel]'),button=$('[data-motion-toggle]',carousel);
 if(!button||!slide)return;
 let autoTried=false,inView=true,failed=false;
 const shown=()=>slide.getAttribute('aria-hidden')!=='true';
 function sync(){
  button.hidden=!shown()||failed;
  const playing=!video.paused&&!video.ended;
  button.setAttribute('aria-pressed',String(playing));
  button.setAttribute('aria-label',playing?'Pause 3D equipment animation':'Play 3D equipment animation');
  button.title=playing?'Pause 3D equipment animation':'Play 3D equipment animation';
  button.innerHTML=(playing?icon('<path d="M9 5v14M15 5v14"/>'):icon('<path d="m8 5 12 7-12 7z"/>'))+'<span>3D</span>';
 }
 function play(){
  if(!shown())return;
  if(video.ended)video.currentTime=0;
  const promise=video.play();if(promise&&promise.catch)promise.catch(()=>{video.classList.remove('has-played');sync();});
 }
 function maybeAuto(){
  if(!autoTried&&shown()&&inView&&!reduce.matches&&!(navigator.connection&&navigator.connection.saveData)&&!document.hidden){
   autoTried=true;play();
  }
 }
 button.addEventListener('click',()=>{autoTried=true;if(video.paused||video.ended)play();else video.pause();});
 video.addEventListener('playing',()=>{video.classList.add('has-played');sync();});
 ['play','pause','ended','error'].forEach(evt=>video.addEventListener(evt,sync));
 video.addEventListener('error',()=>{failed=true;button.hidden=true;video.classList.remove('has-played');});
 if('MutationObserver'in root)new MutationObserver(()=>{if(!shown())video.pause();sync();maybeAuto();}).observe(slide,{attributes:true,attributeFilter:['aria-hidden']});
 if('IntersectionObserver'in root){inView=false;new IntersectionObserver(([entry])=>{inView=entry.isIntersecting&&entry.intersectionRatio>.3;if(!inView)video.pause();else maybeAuto();},{threshold:[0,.31]}).observe(carousel);}
 else maybeAuto();
 document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause();else maybeAuto();});
 const motionChange=()=>{if(reduce.matches)video.pause();};if(reduce.addEventListener)reduce.addEventListener('change',motionChange);else if(reduce.addListener)reduce.addListener(motionChange);
 sync();
});
$$('[data-motion-toggle]').forEach(b=>{if(!$('[data-equipment-video]',b.closest('[data-carousel]')))b.hidden=true;});
// Service deck: horizontal drag with pointer events, explicit skip/choose, undo and reset.
$$('[data-swipe-panel]').forEach(panel=>{
 const cards=$$('[data-swipe-card]',panel),stack=$('[data-swipe-stack]',panel),skip=$('[data-swipe-skip]',panel),choose=$('[data-swipe-choose]',panel),undo=$('[data-swipe-undo]',panel),reset=$('[data-swipe-reset]',panel),restart=$('[data-swipe-restart]',panel),end=$('[data-swipe-end]',panel),selected=$('[data-swipe-selected]',panel),selectedTitle=$('[data-selected-title]',panel),selectedRequest=$('[data-selected-request]',panel),clear=$('[data-clear-selection]',panel),progress=$('[data-swipe-progress]',panel),status=$('[data-swipe-status]',panel);
 if(!cards.length||!stack||!skip||!choose||!undo||!reset||!restart||!end||!selected||!selectedTitle||!selectedRequest||!clear||!progress||!status)return;
 let state=stateCore.create(cards.length),drag=null,busy=false;
 function wipe(card){
  if(!card)return;card.classList.remove('dragging');card.style.transform='';card.style.opacity='';
  const l=$('.swipe-mark.skip',card),r=$('.swipe-mark.choose',card);if(l)l.style.opacity='';if(r)r.style.opacity='';
 }
 function active(){return cards[state.index]||null;}
 function render(message='',animate=false){
  const finished=state.index===state.count;
  cards.forEach((card,i)=>{card.hidden=i!==state.index;card.classList.remove('arrive');wipe(card);});
  if(animate&&!reduce.matches&&active())active().classList.add('arrive');
  end.hidden=!finished;stack.classList.toggle('finished',finished);
  progress.textContent=finished?'All '+state.count+' services viewed':'Service '+(state.index+1)+' of '+state.count;
  skip.disabled=choose.disabled=finished;undo.disabled=!state.history.length;
  selected.hidden=!state.selected;
  if(state.selected){selectedTitle.textContent=state.selected.title;selectedRequest.href=state.selected.link;}
  else{selectedTitle.textContent='';}
  if(message)status.textContent=message;
  if(finished&&[skip,choose].includes(document.activeElement))restart.focus();
 }
 function decision(action){
  const card=active();
  if(busy||!card)return;
  busy=true;drag=null;
  const current={id:card.dataset.service,title:card.dataset.title,link:card.dataset.link};
  const direction=action==='choose'?1:-1;
  const finish=()=>{
   wipe(card);state=stateCore.advance(state,action,current);busy=false;
   render(action==='choose'?current.title+' selected. You can request this service or keep browsing.':current.title+' skipped.',true);
  };
  const time=duration();
  if(time&&card.animate){
   const from=getComputedStyle(card).transform;
   const shift=Math.min(560,Math.max(340,stack.clientWidth*1.25))*direction;
   const fly=card.animate([{transform:from==='none'?'translateX(0)':from,opacity:1},{transform:'translateX('+shift+'px) rotate('+(18*direction)+'deg)',opacity:0}],{duration:time,easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'});fly.finished.then(()=>{fly.cancel();finish();},finish);
  }else finish();
 }
 function resetDeck(){if(busy)return;state=stateCore.reset(state);render('Service picker reset.',false);stack.focus({preventScroll:true});}
 skip.addEventListener('click',()=>decision('skip'));choose.addEventListener('click',()=>decision('choose'));
 undo.addEventListener('click',()=>{if(!busy&&state.history.length){state=stateCore.undo(state);render('Previous card restored.',true);if(document.activeElement===undo&&undo.disabled)stack.focus({preventScroll:true});}});
 reset.addEventListener('click',resetDeck);restart.addEventListener('click',resetDeck);
 clear.addEventListener('click',()=>{if(busy)return;state=stateCore.clear(state);render('Selection cleared.');stack.focus({preventScroll:true});});
 stack.addEventListener('keydown',e=>{if(e.target!==stack||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();decision(e.key==='ArrowRight'?'choose':'skip');}});
 stack.addEventListener('pointerdown',e=>{
  const card=active();if(busy||!card||!e.isPrimary||e.button!==0||!card.contains(e.target)||e.target.closest('a,button'))return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,card,locked:false};
 });
 stack.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.locked&&Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)*1.15){drag=null;return;}
  if(!drag.locked&&Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)){drag.locked=true;drag.card.classList.add('dragging');try{stack.setPointerCapture(e.pointerId);}catch{}}
  if(!drag.locked)return;
  drag.dx=dx;const tilt=Math.max(-14,Math.min(14,dx*.06));
  drag.card.style.transform='translateX('+dx+'px) rotate('+tilt+'deg)';
  const left=$('.swipe-mark.skip',drag.card),right=$('.swipe-mark.choose',drag.card);
  left.style.opacity=dx<0?String(Math.min(1,-dx/70)):'0';
  right.style.opacity=dx>0?String(Math.min(1,dx/70)):'0';
 });
 function cancelDrag(){if(drag){wipe(drag.card);drag=null;}}
 stack.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const d=drag;drag=null;const threshold=Math.min(100,Math.max(58,stack.clientWidth*.2));
  if(d.locked&&Math.abs(d.dx)>=threshold){decision(d.dx>0?'choose':'skip');}
  else wipe(d.card);
  try{if(stack.hasPointerCapture(e.pointerId))stack.releasePointerCapture(e.pointerId);}catch{}
 });
 stack.addEventListener('pointercancel',cancelDrag);
 stack.addEventListener('lostpointercapture',cancelDrag);
 stack.addEventListener('pointerleave',()=>{if(drag&&!drag.locked)cancelDrag();});
 panel.hidden=false;render();
});
// One anime-style diagonal image reveal per selected panel, no repeating movement.
if('IntersectionObserver'in root&&!reduce.matches){
 const elements=$$('.hero-visual,.service-card-image,.photo-card,.split-image,.page-img,.project-stage');
 const io=new IntersectionObserver(entries=>{
  let stagger=0;
  entries.forEach(entry=>{
   if(entry.isIntersecting){
    const el=entry.target;el.style.setProperty('--stagger',Math.min(150,stagger++*45)+'ms');el.classList.add('anime-cut');io.unobserve(el);
   }
  });
 },{threshold:.12});
 elements.forEach(el=>{el.classList.add('panel-motion');io.observe(el);});
 if(reduce.addEventListener)reduce.addEventListener('change',()=>{if(reduce.matches){io.disconnect();elements.forEach(el=>el.classList.remove('anime-cut'));}});
}
})(typeof window!=='undefined'?window:globalThis);
