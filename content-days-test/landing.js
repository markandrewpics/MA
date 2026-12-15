'use strict';
(() => {
 const rail=document.querySelector('.walkthrough'),screen=rail.querySelector('.story-screen');
 const dialog=document.getElementById('apply'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const hero=document.querySelector('.hero');
 const bullets=hero.querySelectorAll('.hero-list li');
 // Horizontal and vertical travel, rotation, start and finish for each part of the opening.
 const pieces=[
  [hero.querySelector('h1'),             -.52,-.26,-8, .00,.52],
  [hero.querySelector('.hero-logo'),      .46,-.31, 8, .02,.54],
  [hero.querySelector('.hero-offer span'),-.11,-.49,-3, .02,.45],
  [hero.querySelector('.hero-offer b'),  -.83,-.09,-5, .00,.41],
  [hero.querySelector('.hero-intro'),     .79, .04, 4, .03,.45],
  [bullets[0],                          -.72, .09,-6, .05,.48],
  [bullets[1],                           .74, .19, 6, .07,.51],
  [bullets[2],                          -.51, .38,-4, .09,.54],
  [hero.querySelector('.hero-apply'),     .42, .46, 5, .08,.52],
  [hero.querySelector('.deposit-fine'),  -.12, .53,-3, .055,.51]
 ];
 const cover=hero.querySelector('.hero-photo img');
 let previousOpening=null,openingTouch=null;
 rail.closest('main').classList.add('opening-ready');
 const floral=document.querySelector('.floral'),portrait=floral.querySelector('img');
 const confidence=document.querySelector('.confidence p');
 const [upper,lower]=confidence.querySelectorAll('.confidence-lead span');
 const closingLine=confidence.querySelector('strong');
 let quoteTravel=0,quotePhase=null;
 const words=floral.querySelectorAll('#expect-title > *');
 let reveal=null,covered=null;
 const films=Array.from(screen.querySelectorAll('.scene'),(node,i)=>{
  const video=node.querySelector('video'),button=node.querySelector('button');
  const points=node.querySelector('.stage-points');
  const f={i,node,video,button,heading:document.getElementById('step-'+node.dataset.step),points,rows:Array.from(points.children),
   blocked:false,paused:false,manual:false,playing:false,pending:false,visible:null,live:null};
  video.defaultMuted=video.muted=true;
  video.controls=false;
  video.addEventListener('pause',()=>button.setAttribute('aria-pressed','false'));
  video.addEventListener('play',()=>button.setAttribute('aria-pressed','true'));
  video.addEventListener('loadedmetadata',()=>{
   if(video.paused && !video.currentTime && video.seekable.length)video.currentTime=.001;
  });
  button.onclick=()=>{
   if(i!==active||Math.abs(pos-i)>.16){moveTo(i);return}
   if(video.paused){
    f.blocked=f.paused=false;f.manual=true;f.playing=true;play(f);
   }else{
    f.paused=true;f.manual=false;f.playing=false;video.pause();
   }
  };
  return f;
 });
 const last=films.length-1;
 rail.style.setProperty('--travel',last);
 const clamp=u=>Math.min(1,Math.max(0,u));
 const smooth=u=>u*u*(3-2*u);
 let active=-1,raf=0,timer=0,previousTime=0,lastScroll=scrollY,direction=0;
 let pos=0,filtered=0,destination=0,aligned=false,touching=false,travel=null,scheduled=0;
 let width=0,height=0,stride=0,frameHeight=0,frameWidth=0;
 function measure(){
  const rect=screen.getBoundingClientRect();
  const frame=getComputedStyle(films[0].button);
  width=rect.width;height=rect.height;
  quoteTravel=parseFloat(getComputedStyle(floral).marginTop);
  quotePhase=covered=null;
  frameHeight=parseFloat(frame.height);frameWidth=parseFloat(frame.width);
  stride=(rail.getBoundingClientRect().height-height)/last;
  hero.style.setProperty('--hero-height',hero.getBoundingClientRect().height+'px');
  previousOpening=null;
  queue();
 }
 function play(f){
  if(f.pending||f.blocked||!f.video.paused||f.paused)return;
  f.pending=true;
  Promise.resolve(f.video.play()).catch(err=>{
   if(err.name!=='AbortError') f.blocked=true;
  }).finally(()=>{
   f.pending=false;
   if(!f.playing||dialog.open||document.hidden) f.video.pause();
   else if(f.video.paused&&!f.blocked)queue();
  });
 }
 function hide(f){
  if(f.visible!==false){
   f.node.style.visibility='hidden';f.node.setAttribute('aria-hidden','true');f.button.tabIndex=-1;
   f.button.style.willChange='auto';f.button.style.opacity='0';f.button.style.transform='translate3d(-50%,-50%,0) scale(0)';
   f.visible=f.live=f.blocked=f.playing=f.manual=false;
   if(!f.video.paused)f.video.pause();
  }
 }
 function slide(node,opacity,x){
  node.style.opacity=opacity.toFixed(4);
  node.style.transform=x===0?'none':'translate3d('+x.toFixed(2)+'px,0,0)';
 }
 // Keep one heading on screen across all the reels that belong to a step.
 let currentHeading=films[0].heading;
 function showStep(heading,mix,side){
  if(heading!==currentHeading){
   if(currentHeading)currentHeading.style.visibility='hidden';
   currentHeading=heading;
  }
  const title=smooth(clamp(side*(mix-.5)/(side<0 ? .38 : .285)));
  heading.style.visibility=title?'visible':'hidden';
  slide(heading,title,-side*Math.min(width*.16,108)*(1-title));
 }
 function captions(f,mix,side){
  // Each reel has its own features, even when the step stays the same.
  const progress=side*(mix-.5);
  const list=smooth(clamp(progress/(side<0 ? .285 : .38)));
  const distance=side*Math.min(width*.16,108);
  slide(f.points,list,distance*.75*(1-list));
  // Each successive line trails the first, including its icon.
  for(let j=1;j<f.rows.length;j++){
   const lag=Math.pow(list,j*.65);
   slide(f.rows[j],lag,distance*.75*list*(1-lag));
  }
 }
 function scatter(progress){
  if(previousOpening===progress)return;
  previousOpening=progress;
  hero.style.visibility=progress>=.55?'hidden':'';
  if(progress>=.55)return;
  const veil=smooth(clamp(progress/.45));
  hero.style.setProperty('--veil',(1-veil).toFixed(4));
  cover.style.opacity=1-veil;
  cover.style.transform=progress?'translate3d('+9*veil+'%,'+(-12*veil)+'%,0) scale('+(1+.28*veil)+')':'';
  for(const [node,x,y,angle,start,end] of pieces){
   const t=smooth(clamp((progress-start)/(end-start)));
   node.style.opacity=1-smooth(clamp((t-.13)/.87));
   node.style.transform=t?'translate3d('+x*width*t+'px,'+y*height*t+'px,0) rotate('+angle*t+'deg)':'';
  }
 }
 function render(position,top){
  const motion=!reduced.matches;
  const opening=clamp(position+1);
  const q=Math.max(0,position);
  scatter(motion?opening:0);
  const inView=(motion?opening>.04 && destination>-1:top<innerHeight) && top+height+stride*last>0;
  const canPlay=inView && !document.hidden && !dialog.open;
  const screenY=top>0?Math.max(0,top-(motion?stride:0)):Math.min(0,top+stride*last);
  const stageCenter=screenY+height*.4965;
  const left=Math.min(Math.floor(q),last-1),right=left+1,u=q-left;
  const phase=u*(.64+.36*u*(3-2*u));
  const now=phase<.5?left:right;
  const refocus=active!==now&&films[active]?.button===document.activeElement;
  active=now;
  // Complementary weights. Both clips move every frame all the way to the endpoints.
  const mix=motion?phase:Number(now===right);
  const intro=.5+.5*clamp((opening-.53)/.47);
  const heading=films[now].heading;
  if(opening<1)showStep(heading,intro,1);
  else if(films[left].heading!==films[right].heading)showStep(heading,mix,now===left?-1:1);
  else showStep(heading,1,1);
  const dx=Math.min(.434*width,.535*height);
  for(const f of films){
   const {i,node,button,video}=f;
   const ahead=Math.abs(i-q)<1.48 || Math.abs(i-destination)<1.2;
   if(ahead && (i===0||opening>.35) && top<innerHeight*1.6 && top+height+last*stride>-height*.5 && video.preload==='none'){
    video.preload='auto';
   }
   const weight=i===left?1-mix:i===right?mix:0;
   if(weight<=0){hide(f);continue}
   const live=now===i && opening>.55;
   if(!f.visible){
    f.visible=true;node.style.visibility='visible';button.style.willChange='transform,opacity';
   }
   if(f.live!==live){
    f.live=live;button.tabIndex=live?0:-1;
    node.setAttribute('aria-hidden',String(!live));
   }
   if(live&&refocus)button.focus({preventScroll:true});
   const dist=(i===left?-1:1)*(1-weight);
   const x=dist*dx,y=dist*height*.249;
   if(opening<1){
    // Grow this same video from one CSS pixel at viewport center into its normal frame.
    const grow=smooth(clamp((opening-.20)/.72));
    const sx=grow+(1-grow)/frameWidth,sy=grow+(1-grow)/frameHeight;
    const centerOffset=height*.0035*(1-grow);
    button.style.transform='translate3d(-50%,calc(-50% + '+centerOffset+'px),0) scale('+sx+','+sy+')';
    button.style.opacity=smooth(clamp((opening-.12)/.08));
    captions(f,intro,1);
   }else{
    button.style.transform='translate3d(calc(-50% + '+x.toFixed(3)+'px),calc(-50% + '+y.toFixed(3)+'px),0) scale('+weight.toFixed(6)+')';
    button.style.opacity=smooth(clamp(weight/.135)).toFixed(4);
    captions(f,mix,i===left?-1:1);
   }
   const center=stageCenter+y;
   const onscreen=center+frameHeight*weight*.5>0 && center-frameHeight*weight*.5<innerHeight;
   f.playing=canPlay && onscreen && !f.paused && (motion||f.manual);
   if(f.playing)play(f);
   else if(!video.paused)video.pause();
  }
 }
 function queue(){if(!raf)raf=requestAnimationFrame(paint)}
 // Allow for browser rounding to an integer scroll pixel, and keep both videos
 // moving until the nearest reachable position of the next reel.
 function atStop(index,target=Math.round(index)){
  return Math.abs(index-target)*stride<.55;
 }
 function animateQuote(photoTop,dt){
  if(reduced.matches||!quoteTravel){
   if(quotePhase!==0){
    for(const node of [upper,lower,closingLine])node.removeAttribute('style');
    quotePhase=0;
   }
   return;
  }
  // Enter as the panel rises, then use the space before the photo for the exchange.
  const leadIn=height*.5;
  const target=clamp(1-(photoTop-height)/(quoteTravel+leadIn));
  if(quotePhase===target)return;
  if(quotePhase===null||Math.abs(quotePhase-target)<.0002)quotePhase=target;
  else {
   quotePhase+=(target-quotePhase)*(1-Math.exp(-dt/54));
   queue();
  }
  const t=quotePhase;
  // Opposite paths with a gentle, continuous drift through the reading position.
  const enter=clamp(1-t/.33);
  const exit=clamp((t-.52)/.25);
  const x=.10*(t-.42)-Math.pow(enter,2.6)+1.12*Math.pow(exit,2.25);
  const opacity=1-smooth(clamp((Math.abs(x)-.42)/.52));
  const zoom=1+.18*exit*exit;
  for(const line of [upper,lower]){
   line.style.opacity=opacity;
   line.style.transform='translate3d('+(line===upper?x:-x)*width+'px,0,0) scale('+zoom+')';
  }
  // Grow the last phrase into the gap as the two lines clear the center.
  const show=clamp((t-.681)/.17);
  closingLine.style.opacity=smooth(clamp(show*5));
  closingLine.style.transform=show===1?'none':'scale('+(1-.88*Math.pow(1-show,3))+')';
 }
 function revealPortrait(dt){
  const rect=floral.getBoundingClientRect();
  // Start the portrait during the last few reels, before it scrolls into view.
  if(rect.top<height*3.25 && portrait.loading==='lazy')portrait.loading='eager';
  animateQuote(rect.top,dt);
  // Center the quote in the space above the rising portrait, then let it fade away.
  const rise=reduced.matches?0:clamp((height-rect.top)/height);
  if(covered!==rise){
   covered=rise;
   const scale=1-.34*smooth(clamp(rise/.72));
   confidence.style.transform=rise?'translate3d(0,'+(-height*rise*.48)+'px,0) scale('+scale+')':'';
   confidence.style.opacity=1-smooth(clamp((rise-.63)/.14));
  }
  const shown=(height-rect.top)/rect.height;
  const target=reduced.matches?1:clamp(shown/1.04);
  if(reveal===target)return;
  if(reveal===null||reduced.matches||shown<0||shown>1.25||Math.abs(target-reveal)<.0003){
   reveal=target;
  }else{
   reveal+=(target-reveal)*(1-Math.exp(-dt/58));
   queue();
  }
  // Let the portrait settle before the two halves of the heading come in.
  const zoom=1-smooth(clamp(reveal/.70));
  portrait.style.transform=zoom?'translate3d(0,'+(-2.6*zoom)+'%,0) scale('+(1+.08*zoom)+')':'none';
  const title=smooth(clamp((reveal-.71)/.29));
  const remaining=1-title;
  words.forEach((word,i)=>{
   word.style.opacity=smooth(clamp(title*1.45)).toFixed(4);
   const from=(i===0?-1:1)*remaining*(12+44*remaining);
   word.style.transform=remaining?'translate3d('+from+'%,0,0) scale('+(1-.56*remaining)+')':'none';
  });
 }
 function paint(time){
  raf=0;
  if(!stride)return;
  const dt=Math.max(1,Math.min(60,time-previousTime||16.6));previousTime=time;
  let top=rail.getBoundingClientRect().top;
  const swiping=travel?.swipe;
  if(travel){
   let target=travel.to,finished;
   if(swiping){
    // Follow slow drags directly. Limit fast flicks to a comfortable reveal speed.
    const raw=-top/stride,step=Math.min(dt,32)/980;
    finished=Math.abs(target-raw)<=step;
    if(!finished)target=raw+Math.sign(target-raw)*step;
   }else{
    const t=clamp((time-travel.start)/travel.ms);
    target=travel.from+(travel.to-travel.from)*smooth(t);
    finished=t===1;
   }
   const current=scrollY;
   window.scrollTo({top:current+top+target*stride,behavior:'instant'});
   top-=scrollY-current;
   lastScroll=scrollY;
   if(!finished)queue();
   else if(!swiping||!touching){
    const done=travel.done;
    travel=null;direction=0;
    if(done)done();
   }
  }
  destination=Math.max(reduced.matches?0:-1,Math.min(last,-top/stride));
  if(atStop(destination))destination=Math.round(destination);
  // A time-based two-stage filter softens coarse mouse ticks without layering CSS transitions.
  if(!aligned||reduced.matches||Math.abs(destination-pos)>2.5||top>stride+height*.4||top+stride*last<-height*.4){
   filtered=pos=destination;aligned=true;
  }else{
   const gain=1-Math.exp(-dt/(swiping?15:37));
   filtered+=(destination-filtered)*gain;
   pos+=(filtered-pos)*gain;
   if(Math.abs(pos-destination)>.00006||Math.abs(filtered-destination)>.00006)queue();
   else pos=filtered=destination;
  }
  revealPortrait(dt);
  render(pos,top);
 }
 function interrupt(){
  clearTimeout(scheduled);scheduled=0;clearTimeout(timer);travel=null;openingTouch=null;lastScroll=scrollY;
 }
 function jump(index){
  interrupt();
  const top=rail.getBoundingClientRect().top;
  window.scrollTo({top:scrollY+top+stride*index,behavior:'instant'});
  direction=0;lastScroll=scrollY;aligned=false;queue();
 }
 function moveTo(index,duration,done){
  interrupt();
  if(reduced.matches){jump(index);return}
  const raw=-rail.getBoundingClientRect().top/stride;
  if(atStop(raw,index))return;
  travel={from:raw,to:index,start:performance.now(),ms:duration||Math.min(910,290+Math.abs(index-raw)*600),done};
  queue();
 }
 function settle(){
  if(travel||touching||reduced.matches||dialog.open||document.hidden)return;
  const raw=-rail.getBoundingClientRect().top/stride;
  if(raw<=-1||raw>=last||atStop(raw))return;
  const bias=direction*.18;
  const next=Math.max(-1,Math.min(last,Math.round(raw+bias)));
  moveTo(next);
 }
 function scheduleRest(){
  clearTimeout(timer);
  if(!travel&&!touching&&!reduced.matches)timer=setTimeout(settle,195);
 }
 function onScroll(){
  const delta=scrollY-lastScroll;
  if(!travel&&Math.abs(delta)>.25){direction=Math.sign(delta);scheduleRest()}
  lastScroll=scrollY;queue();
 }
 function route(){
  measure();
  const m=location.hash.match(/^#reel-([1-9])$/);
  if(m)jump(Number(m[1])-1);
  else if(location.hash==='#opening'&&!reduced.matches){
   interrupt();
   window.scrollTo({top:0,behavior:'instant'});
   aligned=false;queue();
   // Give the review link a chance to buffer the first frame. Touch or wheel cancels it.
   const video=films[0].video,deadline=performance.now()+5000;
   function preview(){
    if(video.readyState<2&&!video.error&&performance.now()<deadline){
     scheduled=setTimeout(preview,100);
    }else moveTo(0,2150);
   }
   scheduled=setTimeout(preview,850);
  }else if(location.hash==='#transition'){
   jump(0);
   scheduled=setTimeout(()=>moveTo(1,1550),850);
  }else if(location.hash==='#floral'){
   // Only the review shortcut plays the reveal automatically. Normal scrolling stays native.
   const quote=last+height/stride;
   if(reduced.matches){jump(quote);return}
   portrait.loading='eager';
   jump(last);
   scheduled=setTimeout(async()=>{
    const preview=scheduled;
    try{await portrait.decode()}catch{ /* Keep the page usable if the image is unavailable. */ }
    if(preview!==scheduled)return;
    const photo=floral.offsetHeight;
    const visiblePhoto=Math.min(height*.61,photo*.92);
    // Offsets past the quote, travel time, then reading time for this preview only.
    const steps=[
     [0,1850,0],
     [quoteTravel,3500,1050],
     [quoteTravel+photo*.735,1520,660],
     [quoteTravel+photo*1.05,1000,750],
     [quoteTravel+photo+height-visiblePhoto,1450,0]
    ];
    function advance(){
     const [offset,duration,hold]=steps.shift();
     moveTo(quote+offset/stride,duration,()=>{
      if(steps.length)scheduled=setTimeout(advance,hold);
     });
    }
    advance();
   },700);
  }
 }
 function release(){touching=false;scheduleRest()}
 addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'){interrupt();touching=true}},{passive:true});
 addEventListener('pointerup',e=>{if(e.pointerType!=='touch') release()},{passive:true});
 addEventListener('pointercancel',e=>{if(e.pointerType!=='touch') release()},{passive:true});
 // Own only a single upward swipe that starts on the opening offer. Native
 // momentum can otherwise carry the page several reels beyond the planning film.
 addEventListener('touchstart',e=>{
  interrupt();touching=true;
  if(!stride||reduced.matches||dialog.open||e.touches?.length!==1||
     !hero.contains(e.target)||window.visualViewport?.scale>1.01)return;
  const from=-rail.getBoundingClientRect().top/stride;
  if(from>=0)return;
  const finger=e.touches[0];
  openingTouch={from,x:finger.clientX,y:finger.clientY,start:e.timeStamp};
 },{passive:true});
 hero.addEventListener('touchmove',e=>{
  if(!openingTouch||!e.cancelable||e.touches.length!==1)return;
  const {x,y,from}=openingTouch,finger=e.touches[0];
  const dy=y-finger.clientY;
  if(!travel?.swipe&&(dy<6||dy<=Math.abs(x-finger.clientX)))return;
  e.preventDefault();
  const to=Math.min(0,from+Math.max(0,dy)/stride);
  travel={swipe:true,to};
  queue();
 },{passive:false});
 function endTouch(e){
  if(openingTouch&&travel?.swipe){
   const distance=(travel.to-openingTouch.from)*stride;
   const flick=distance>40&&distance/Math.max(1,e.timeStamp-openingTouch.start)>.45;
   // Preserve access to the fine print when the offer is taller than the phone.
   if(e.type==='touchcancel')travel.to=openingTouch.from;
   else if(travel.to>-1)travel.to=(travel.to>=-.68||flick)?0:-1;
   queue();
  }
  openingTouch=null;
  release();
 }
 addEventListener('touchend',endTouch,{passive:true});
 addEventListener('touchcancel',endTouch,{passive:true});
 addEventListener('wheel',interrupt,{passive:true});
 addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||dialog.open)return;
  const direction=e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0;
  if(direction&&!reduced.matches){
   const top=rail.getBoundingClientRect().top;
   if(top>=-2&&top<=stride+2&&(direction>0?top>2:top<stride-2)){
    e.preventDefault();moveTo(direction>0?0:-1);return;
   }
  }
  if(direction && films[active+direction]){
   const top=rail.getBoundingClientRect().top;
   if(top<=2 && top+last*stride>=-2){e.preventDefault();moveTo(active+direction);return}
  }
  if(['Home','End','PageUp','PageDown','ArrowDown','ArrowUp',' '].includes(e.key))interrupt();
 });
 addEventListener('scroll',onScroll,{passive:true});
 addEventListener('resize',measure);
 addEventListener('hashchange',route);
 addEventListener('load',()=>document.fonts.ready.then(route));
 addEventListener('pageshow',measure);
 addEventListener('pagehide',()=>{interrupt();films.forEach(f=>f.video.pause())});
 document.addEventListener('visibilitychange',queue);
 reduced.addEventListener('change',()=>{interrupt();aligned=false;measure()});
 new MutationObserver(queue).observe(dialog,{attributes:true,attributeFilter:['open']});
 new ResizeObserver(measure).observe(rail);
 new ResizeObserver(measure).observe(screen);
 new ResizeObserver(measure).observe(hero);
 new ResizeObserver(queue).observe(document.body);
 measure();
})();

(() => {
 const dialog = document.getElementById('apply');
 const find = selector => dialog.querySelector(selector);
 const form = find('form');
 const panels = [...form.querySelectorAll('section')];
 const next = find('#next'), back = find('#back'), error = find('#error');
 let active = 0, opener, reviewed = false;
 function show(i) {
  active = i;
  panels.forEach((section, index) => section.hidden = index !== i);
  const step = Math.min(6, Math.max(1, i));
  find('#stage-name').textContent = panels[i].dataset.title;
  find('#count').textContent = 'Step ' + step + ' of 6';
  find('progress').value = step;
  next.hidden = i < 2 || i > 6;
  next.textContent = i === 6 ? 'Submit application' : 'Continue →';
  back.hidden = i === 0 || i === 7;
  error.textContent = '';
  dialog.scrollTop = 0;
  panels[i].querySelector('h2').focus({preventScroll:true});
 }
 function close() { dialog.close(); }
 function open(trigger) {
  opener = trigger;
  document.querySelectorAll('video').forEach(v => v.pause());
  dialog.showModal();
  show(0);
 }
 document.querySelectorAll('a[href="#apply"]').forEach(link => {
  link.setAttribute('aria-haspopup','dialog');
  link.setAttribute('aria-controls',dialog.id);
  link.addEventListener('click',e => {e.preventDefault(); open(link);});
 });
 find('.application-bar button').addEventListener('click',close);
 find('#done').addEventListener('click',close);
 dialog.addEventListener('close', () => {
  form.reset();
  reviewed = false;
  opener?.focus({preventScroll:true});
 });
 dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
 });
 form.querySelectorAll('[data-choice]').forEach(button => button.addEventListener('click',()=>{
  reviewed = ['unsure','talk'].includes(button.dataset.choice);
  show(button.dataset.choice === 'unsure' ? 1 : 2);
 }));
 back.addEventListener('click',() => show(active === 2 ? (reviewed ? 1 : 0) : active - 1));
 form.addEventListener('input', () => {error.textContent = '';});
 function fail(field, message) {
  error.textContent = message;
  field.focus();
  field.scrollIntoView({block:'nearest'});
 }
 form.addEventListener('submit', e => {
  e.preventDefault();
  if (active < 2 || active > 6) return;
  if (active === 2 && !find('.options input:checked')) return fail(find('.options input'), 'Choose at least one option to continue.');
  for (const field of panels[active].querySelectorAll('[required]')) {
   if (field.type === 'checkbox') {
    if (!field.checked) return fail(field,'Please confirm this item to continue.');
   } else if (!field.value.trim()) return fail(field, 'Please fill in this field to continue.');
   else if (!field.validity.valid) return fail(field,field.validationMessage);
  }
  if (active === 6) {
   const value = find('#phone').value.trim();
   if (!/^\+?[\d\s().-]+$/.test(value) || !/^1?\d{10}$/.test(value.replace(/\D/g,''))) return fail(find('#phone'),'Enter a 10-digit phone number, including the area code.');
   form.reset();
  }
  show(active+1);
 });
 if (location.hash === '#apply') open(document.querySelector('.hero-apply'));
})();
