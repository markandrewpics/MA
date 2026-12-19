// HighLevel owns the full entry. Save just the contact step separately so
// an abandoned quiz never becomes a completed application.
(() => {
 'use strict';
 const form = '1KJC3LgtTtFisib5aaY9';
 if (!location.pathname.endsWith('/widget/form/' + form)) return;
 const host = 'https://www.markandrewboudoir.com';
 const parents = [host,'https://markandrewboudoir.com'];
 function notify(type) {
  if (parent !== window) for (const origin of parents) parent.postMessage({type},origin);
 }
 const sheet = document.createElement('link');
 sheet.rel = 'stylesheet';
 sheet.href = host + '/content-days/casting-call/quiz.css';
 document.head.append(sheet);
 // Match the symbols to saved values, even if the form options move.
 const outlines = new Map([
  ['Pear', {
   description:'Rounded hips wider than the shoulders, with a defined waist',
   outline:'M50 26 C35 26 36 40 28 50 C22 57 17 62 17 72 C17 88 31 94 44 92 Q50 91 56 92 C69 94 83 88 83 72 C83 62 78 57 72 50 C64 40 65 26 50 26 Z',
   detail:'M50 26 Q50 14 42 7 M49 20 Q55 4 76 7 Q68 23 49 20 M27 71 Q27 82 39 83'
  }],
  ['Diamond', {
   description:'Widest through the middle, tapering toward shoulders and hips',
   outline:'M3 30 L19 14 L50 10 L81 14 L97 30 L50 92 Z',
   detail:'M3 30 L31 34 H69 L97 30 M19 14 L31 34 L50 18 L69 34 L81 14 L50 18 L19 14 M31 34 L50 92 L69 34'
  }],
  ['Hourglass', {
   description:'Similar shoulder and hip widths, with a defined waist',
   outline:'M19 8 H81 V15 H19 Z M19 85 H81 V92 H19 Z M25 15 C25 38 45 43 45 50 C45 57 25 62 25 85 M75 15 C75 38 55 43 55 50 C55 57 75 62 75 85',
   detail:'M34 30 H66 M35 30 L50 44 L65 30 M50 50 V62 M31 78 L50 67 L69 78 Z'
  }],
  ['Triangle', {
   description:'Narrow shoulders, widening gradually toward the hips',
   outline:'M50 10 L95 88 H5 Z',
   detail:'M50 10 V29 L21 79 H79 L50 29 M21 79 L5 88 M79 79 L95 88'
  }],
  ['Inverted triangle', {
   description:'Broad shoulders tapering to narrower hips',
   outline:'M5 12 H95 L50 90 Z',
   detail:'M5 12 L21 21 H79 L50 71 L21 21 M95 12 L79 21 M50 71 V90'
  }],
  ['Rectangle', {
   description:'Similar widths at shoulders, waist and hips',
   outline:'M19 10 H81 V90 H19 Z',
   detail:'M19 10 L28 19 H72 V81 H28 V19 M72 19 L81 10 M19 90 L28 81 M72 81 L81 90'
  }]
 ]);
 function illustrateFigure(button, value) {
  const shape = outlines.get(value);
  if (!shape) return; // Keep the unsure option and any new choices as text.
  button.setAttribute('aria-label',value+' — '+shape.description);
  const gold = 'fl-gold-'+value.replaceAll(' ','-');
  button.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">'+
   '<defs><linearGradient id="'+gold+'" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="90" y2="100">'+
    '<stop stop-color="#d5a038"/><stop offset=".38" stop-color="#ffeb9e"/>'+
    '<stop offset=".72" stop-color="#e5b347"/><stop offset="1" stop-color="#ffdc76"/>'+
   '</linearGradient></defs><g stroke="url(#'+gold+') #f6cd62">'+
    '<path d="'+shape.outline+'"/><path d="'+shape.detail+'" stroke-width="3"/>'+
   '</g></svg>';
 }
 function start() {
  const root = document.querySelector('#_builder-form');
  const fields = root?.querySelector('.fields-container');
  if (!fields) return false;
  if (root.dataset.firstLook) return true;
  const row = id => fields.querySelector('[id^="el_' + form + '_' + id + '_"]');
  const first = row('first_name'), email = row('email'), phone = row('phone'), contact = row('NOLOXQqKgDF2caEJbzfA');
  const hold = row('gXb9Ys0aOrlxA3Y0kjE7'), send = row('button');
  const submit = send?.querySelector('button[type=submit]');
  const nameInput = first?.querySelector('input'), emailInput = email?.querySelector('input[type=email]');
  const tel = phone?.querySelector('input[type=tel]');
  const story = row('HR6YITBtRUKmr725QMii');
  const storyInput = story?.querySelector('textarea');
  if (story && !storyInput) return false;
  const figure = {id:'NNeTeDiHRjUDCxyCoFJS',title:'How would you describe your figure?',hint:'Choose the closest fit, or tap “I’m not sure.”',count:7};
  // Previously cached copies of the native widget do not have the new field.
  const hasFigure = !!row(figure.id);
  const questions = [
   {id:'wj7GSreUaAGwEd260dKS',title:'Have you ever modeled before?',hint:'No experience needed. We’ll guide you through every pose.',count:3},
   {id:'kQc2wKS1MB7llkaLe5Dl',title:'How old are you?',count:5},
   {id:'X2QP5dk3FjX8aUOlhsEd',title:'Can we share photos and behind-the-scenes footage from your shoot?',hint:'Sharing is required for this casting call. You choose what we share after you see your pictures.',count:3},
   {id:'ChmT8OVlhvrl5pCxXe4Y',title:'What style would you love to try?',hint:'Pick the look that feels most like you.',count:6},
   ...(hasFigure ? [figure] : []),
   {id:'P9wRuHb8N0gRxesxdQbq',title:'How often do you do your hair and makeup?',hint:'Tell us about your everyday routine.',count:4}
  ];
  for (const q of questions) {
   q.inputs = [...(row(q.id)?.querySelectorAll('input[type=radio]') || [])];
   if (q.inputs.length !== q.count) return false;
  }
  // Bind the two follow-up paths by their saved meaning, even if options
  // in the form builder get rearranged.
  const sharing = questions[2];
  sharing.inputs = ['Yes, with my approval after the shoot',
    'Unsure at first, comfortable with final approval',
    'No at first, comfortable with final approval'
  ].map(value=>sharing.inputs.find(input=>input.value===value));
  if (sharing.inputs.some(input=>!input)) return false;
  const check = hold?.querySelector('input[type=checkbox]');
  const preferences = contact?.querySelectorAll('input[type=radio]');
  if (!submit || !nameInput || !emailInput || !tel || !check || preferences?.length !== 2) return false;

  const panel = document.createElement('div');
  panel.innerHTML = '<div class="fl-status"><span id="fl-stage"></span><span id="fl-count"></span></div>'+
   '<div class="fl-progress" role="progressbar" aria-label="Entry progress" aria-valuemin="0" aria-valuemax="6"><div></div></div>'+
   '<div class="fl-dial" hidden aria-hidden="true"><span class="fl-ring"></span><span class="fl-star">✦</span></div>'+
   '<h2 id="fl-title" tabindex="-1" aria-live="polite"></h2><p id="fl-hint"></p><div id="fl-answers"></div>';
  const dial = panel.querySelector('.fl-dial');
  for (let i=0; i<12; i++) {
   const fleck = document.createElement('i');
   fleck.style.setProperty('--angle',i*30+'deg');
   fleck.style.setProperty('--delay',-i*.37+'s');
   dial.append(fleck);
  }
  if (parent === window) {
   const logo = document.createElement('img');
   logo.src = host + '/uploads/email/logo-rosegold.png';
   logo.alt = 'Mark Andrew Boudoir';
   logo.style.cssText = 'display:block;width:128px;margin:0 auto 16px';
   panel.prepend(logo);
  }
  const bottom = document.createElement('div');
  bottom.innerHTML = '<button type="button" class="fl-action">Continue <span aria-hidden="true">→</span></button>';
  const legal = document.createElement('div');
  // Format the original native option without changing its stored value.
  const termsLabel=hold.querySelector('.standard-checkbox-container label');
  const terms=check.value.match(/^(.+?secure my spot\.) (\(.+?\)) (After the photo shoot,.+)$/);
  if (terms && termsLabel) {
   termsLabel.textContent=terms[1];
   const aside=document.createElement('span');
   aside.className='deposit-note';
   aside.textContent=terms[2];
   termsLabel.append(aside,document.createTextNode(terms[3]));
  }
  const permissionNote = document.createElement('p');
  permissionNote.className = 'quiz-notice';
  permissionNote.textContent = 'Mark Andrew Boudoir may contact me by email, phone or text.';
  legal.innerHTML = '<p class="quiz-notice"><a id="fl-privacy" href="'+host+'/privacy-policy/" target="_blank" rel="noopener">Privacy notice</a></p><p id="fl-error" role="alert"></p>';
  fields.before(panel);
  fields.after(bottom);
  // Keep the native submit control last, including in keyboard navigation.
  // The native editor can append new fields after the submit button.
  first.after(email);
  email.after(permissionNote,contact);
  fields.append(legal,send);
  root.dataset.firstLook = 'casting';
  const get = selector => root.querySelector(selector);
  const title = get('#fl-title'), hint = get('#fl-hint'), answers = get('#fl-answers');
  const progress = get('.fl-progress'), error = get('#fl-error');
  const next = bottom.querySelector('.fl-action');
  nameInput.autocomplete = 'given-name';
  emailInput.autocomplete = 'email';
  tel.autocomplete = 'tel';
  contact.classList.add('fl-question');
  hold.classList.add('fl-question');
  contact.setAttribute('role','radiogroup');
  contact.setAttribute('aria-label','What would you like to hear about?');
  // Slide four captures contact details. Only the final button submits a quiz.
  // Keep cached versions of the native form usable until the new field arrives.
  const storyStep = {mode:'story'};
  const slides = [...questions.slice(0,3), {mode:'details'}, ...(story ? [storyStep] : []), ...questions.slice(3)];
  if (story) {
   story.classList.add('fl-question');
   storyInput.setAttribute('aria-labelledby','fl-title fl-hint');
   storyInput.setAttribute('aria-describedby','fl-error');
   storyInput.setAttribute('aria-required','true');
   storyInput.placeholder = 'A sentence or two is plenty.';
  }
  const details = [first,email,permissionNote,contact];
  const finalRows = [phone,hold,send];
  const hiddenRows = [...fields.querySelectorAll('[id^="el_'+form+'_html_"]'),...questions.map(q=>row(q.id))];
  for (const el of hiddenRows) el.style.setProperty('display','none','important');
  let step = 0, mode, pending, timer, statusTimer;
  const chosen = q => q.inputs.findIndex(i=>i.checked);
  const replies = {
   'No, never':['That’s exactly who we’re looking for!', 'Don’t worry. We’ll pose you from head to toe, right down to where to put your hands.'],
   'A little':['You’ve got a head start!', 'We’ll build on what felt good last time and guide you through each pose.'],
   'Yes, often':['That’s perfect!', 'You’re already one step ahead of the curve.'],
   '18–24':['Perfect!', 'We photograph women ages 18 and up.'],
   '25–29':['This is the perfect time for a boudoir shoot.', 'You’re going to love looking back at these pictures over the years.'],
   '30–55':['You’re in the perfect age range.', 'Most of the women we photograph are between 30 and 55.'],
   '56–64':['Fantastic!', 'We photograph women of all ages. There’s no upper age limit for a boudoir shoot.'],
   '65+':['We’d love to photograph you.', 'There’s no upper age limit. We’ll plan the shoot around your style and comfort.'],
   'Soft and romantic':['Soft and romantic.', 'Think window light, soft fabrics and a quiet moment just for you.'],
   'Bold and edgy':['Let’s go bold.', 'We can play with deep shadows, strong poses and a little attitude.'],
   'Cute and flirty':['Let’s have some fun.', 'We’ll give you room to move, laugh and let your playful side show.'],
   'Classic and elegant':['Timeless it is.', 'We’ll keep the styling simple and let your expression take the lead.'],
   'A mix of styles':['Let’s mix it up.', 'We can change the mood with each outfit, from soft and romantic to bold.'],
   'Help me choose':['We’ve got you.', 'We’ll plan your outfits and the feel of each look together.'],
   'Most days':'We’ll start with the look you love and plan the finishing touches together.',
   'Sometimes':'We’ll help you decide how much glam feels right for you.',
   'Only for special occasions':'We’ll help you plan a special look that still feels like you.',
   'I usually go natural':'A natural look photographs beautifully. We’ll keep it true to you.'
  };
  function feedback(index, value) {
   if (slides[index]===figure) return value==='I’m not sure'
    ? ['That’s perfectly fine.', 'You don’t need a label. We work with women of all figures and will help you find outfits and poses you love.']
    : ['Perfect! The more variety, the better.', 'We photograph women of all figures. We’ll help you choose outfits and poses that feel like you.'];
   if (index===2) return ['You have the final say.', 'After the shoot, we’ll only share the photos and clips you approve in writing.'];
   return replies[value] || ['Got it!', 'We’ll keep that in mind as we plan your shoot.'];
  }
  function button(text, action, selected=false) {
   const b = document.createElement('button');
   b.type = 'button';
   b.textContent = text;
   if (selected) b.className = 'picked';
   b.onclick = action;
   answers.append(b);
   return b;
  }
  function visibility(rows, visible) {
   for (const el of rows) {
    if (visible) el.style.removeProperty('display');
    else el.style.setProperty('display','none','important');
   }
  }
  function show(index, state, focus=true, answer) {
   clearTimeout(timer);
   clearTimeout(statusTimer);
   mode = state || slides[index]?.mode || 'ask';
   step = index;
   const done = mode==='contact', stopped = mode==='exit', waiting = mode==='loading';
   const privateOffer = mode==='private';
   const q = slides[index];
   visibility(details,mode==='details');
   visibility(finalRows,done);
   if (story) visibility([story],mode==='story');
   visibility([legal],done || mode==='details' || mode==='story');
   legal.querySelector('p').hidden = mode!=='details';
   answers.replaceChildren();
   error.textContent = '';
   next.hidden = !['feedback','details','story'].includes(mode);
   const count = Math.min(index+1,slides.length);
   get('#fl-stage').textContent = privateOffer ? 'Private sessions' : stopped ? 'Casting call' : done ? 'One last step' : 'Let’s get to know you';
   get('#fl-count').textContent = (privateOffer || stopped) ? '' : count+' of '+slides.length;
   progress.hidden = stopped || privateOffer || done;
   root.toggleAttribute('data-figure',q===figure && mode==='ask');
   progress.setAttribute('aria-valuemax',slides.length);
   progress.setAttribute('aria-valuenow',count);
   progress.firstElementChild.style.width = (100*count/slides.length)+'%';
   root.dataset.quiz = mode;
   dial.hidden = !waiting;
   hint.textContent = '';
   if (mode==='ask') {
    title.textContent = q.title;
    hint.textContent = q.hint || '';
    const labels = ['Yes, with my approval','I’m not sure','No'];
    q.inputs.forEach((input,i)=>{
     const label = index===2 ? labels[i] : input.value;
     const option = button(label,()=>{
      if (index===2 && i!==0) { pending=input; show(2,'permission'); return; }
      advance(input);
     },chosen(q)===i);
     if (q===figure) illustrateFigure(option,input.value);
    });
    if (index===1) {
     button('I’m under 18',()=>show(1,'exit'));
     answers.lastChild.className = 'leave';
    }
   } else if (mode==='feedback') {
    [title.textContent,hint.textContent] = feedback(index,answer);
   } else if (mode==='permission') {
    title.textContent = 'You have the final say.';
    hint.textContent = 'Sharing content from the photo shoot is required for this casting call. After the shoot, you’ll see your images and decide which photos and behind-the-scenes clips we can share. Would you still like to learn more?';
    button('Yes, I’d like to learn more',()=>advance(pending));
    button('No, I’m no longer interested',()=>show(2,'private'));
   } else if (privateOffer) {
    title.textContent = 'Interested in a private photo shoot?';
    hint.textContent = 'Your photos and behind-the-scenes footage stay private. We’ll only share them with you and anyone you approve.';
    button('Yes, tell me about a private shoot',()=>location.replace('https://link.disruptormarketing.io/widget/form/GrSqRX2Aa3JbXHOlAiJ0'));
    button('No, thank you',()=>show(2,'exit'));
   } else if (mode==='details') {
    title.textContent = 'Let’s put a name to your entry.';
    hint.textContent = 'We’ll save your name and email as you go, even if you don’t finish your entry.';
   } else if (mode==='story') {
    title.textContent = 'Tell us a little about yourself.';
    hint.textContent = 'What makes you want to book a boudoir photo shoot?';
   } else if (stopped) {
    title.textContent = index===1 ? 'This casting call is for adults 18+.' : 'Thanks for letting us know.';
    hint.textContent = 'Your entry hasn’t been sent.';
    if (parent!==window) button('Close',()=>notify('first-look-close'));
   } else if (waiting) {
    title.textContent = 'Gathering your results…';
    hint.textContent = replies[answer] || 'We’ll plan your look together.';
    statusTimer=setTimeout(()=>{
     title.textContent = 'Checking your answers…';
     // Only the final native submission sends the complete answers.
     verifyAnswers();
    },1800);
    timer=setTimeout(()=>{if (verifyAnswers()) show(slides.length,'contact');},6000);
   } else if (done) {
    // Keep HighLevel’s submit button, validation and loading indicator intact.
    const label = submit.querySelector('p');
    if (label) label.textContent = 'Submit My Entry';
    title.textContent = 'Congrats, your entry looks great!';
    hint.textContent = 'Our team will take one last look and contact you within 24 hours. What’s the best number to reach you?';
   }
   hint.hidden = !hint.textContent;
   answers.hidden = !answers.childElementCount;
   if (focus) {
    window.scrollTo(0,0);
    title.focus({preventScroll:true});
   }
   notify('first-look-ready');
  }
  function advance(input) {
   if (!input.checked) input.click();
   if (!input.checked) return;
   if (mode==='permission') return show(3);
   // HighLevel clears the old radio on its next render. Use the actual tap for this reply.
   show(step,step===slides.length-1 ? 'loading' : 'feedback',true,input.value);
  }
  function checkDetails() {
   let invalid, message;
   if (!validName()) {
    invalid = nameInput;
    message = 'Please enter your first name.';
   } else if (!validEmail()) {
    invalid = emailInput;
    message = 'Please enter a valid email address.';
   } else if (preference()==='pending') {
    invalid = preferences[0];
    message = 'Please choose which updates you’d like.';
   } else return true;
   error.textContent = message;
   invalid.focus();
   return false;
  }
  function checkStory() {
   if (!storyInput || storyInput.value.trim()) return true;
   if (mode!=='story') show(slides.indexOf(storyStep));
   error.textContent = 'Please share a few words about why you’d love to do this shoot.';
   storyInput.focus();
   return false;
  }
  function verifyAnswers() {
   if (!checkStory()) return false;
   const missing = slides.findIndex(q=>q.inputs && chosen(q)<0);
   if (missing!==-1) {show(missing); return false;}
   return checkDetails();
  }
  const validName=()=>/^[^<>\x00-\x1f]{1,80}$/.test(nameInput.value.trim());
  const validEmail=()=>emailInput.validity.valid && emailInput.value.trim().length<=254 &&
   /^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(emailInput.value.trim());
  function preference() {
   const input=[...preferences].find(r=>r.checked);
   if (!input) return 'pending';
   return /promotions/i.test(input.value) ? 'offers' : 'results';
  }

  // Save only completed contact fields. Serialize edits so a previous choice
  // cannot overwrite a newer one. Nothing is stored in the URL or browser storage.
  const contactPayload=()=>JSON.stringify({firstName:nameInput.value.trim(),email:emailInput.value.trim(),preference:preference()});
  let saved='', pendingSave=null, idle, continuing=false;
  function scheduleSave(event) {
   clearTimeout(idle);
   if (mode==='details') idle=setTimeout(saveDetails,event?.type==='input'?1800:450);
  }
  async function saveDetails() {
   clearTimeout(idle);
   if (mode!=='details' || !validName() || !validEmail()) return false;
   const payload=contactPayload();
   if (pendingSave) {
    if (pendingSave.payload===payload) return pendingSave.task;
    await pendingSave.task;
    return saveDetails();
   }
   if (saved===payload) return true;
   const task=fetch(host+'/api/casting-intake',{
    method:'POST',headers:{'Content-Type':'application/json'},body:payload,credentials:'omit',
    keepalive:true,referrerPolicy:'no-referrer',signal:AbortSignal.timeout?.(16000)
   }).then(async response=>{
    if (!response.ok || (await response.json()).ok!==true) return false;
    saved=payload;
    return true;
   }).catch(()=>false).finally(()=>{pendingSave=null;});
   pendingSave={payload,task};
   return task;
  }
  function flush() { if (mode==='details') void saveDetails(); }
  // Leaving the email field, choosing a preference or leaving the page can
  // all finish this step. Do not transmit an address on every keystroke.
  for (const el of [nameInput,emailInput]) {
   el.addEventListener('input',scheduleSave);
   el.addEventListener('blur',scheduleSave);
   el.addEventListener('change',scheduleSave);
  }
  contact.addEventListener('change',scheduleSave);
  window.addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',()=>{if (document.hidden) flush();});
  next.onclick = async ()=>{
   if (mode==='feedback') return show(step+1);
   if (mode==='story') {
    if (checkStory()) show(step+1);
    return;
   }
   if (mode!=='details' || continuing) return;
   if (!checkDetails()) { flush(); return; }
   continuing=true;
   next.disabled=true;
   next.textContent='Saving…';
   const ok=await saveDetails();
   continuing=false;
   next.disabled=false;
   next.textContent='Continue →';
   if (!checkDetails()) return;
   if (!ok) {
    error.textContent='We couldn’t confirm your details were saved. Please try again.';
    return;
   }
   if (saved!==contactPayload()) {
    return next.click();
   }
   show(step+1);
  };
  root.addEventListener('input',()=>{error.textContent='';});
  root.addEventListener('keydown',e=>{
   if (e.key==='Escape') notify('first-look-close');
   if (mode==='details' && e.key==='Enter' && (e.target===nameInput || e.target===emailInput)) {
    e.preventDefault();
    if (e.target===nameInput && emailInput) emailInput.focus();
    else next.click();
   }
  },true);
  function validate(e) {
   function stop(message, input) {
    e.preventDefault();
    e.stopImmediatePropagation();
    error.textContent = message;
    input?.focus();
   }
   if (mode!=='contact' || !verifyAnswers()) {
    e.preventDefault();
    e.stopImmediatePropagation();
   }
   else if (!tel.value.trim()) stop('Please enter your phone number.',tel);
   else if (!check.checked) stop('Please confirm you understand the holding deposit.',check);
  }
  root.addEventListener('click',e=>{if(submit.contains(e.target))validate(e);},true);
  root.addEventListener('submit',validate,true);
  window.addEventListener('message',e=>{
   if (e.source!==parent || !parents.includes(e.origin)) return;
   if (e.data?.type==='casting-exit') return flush();
   if (e.data?.type!=='first-look-open') return;
   notify('first-look-ready');
   title.focus({preventScroll:true});
  });
  show(0,'ask',false);
  return true;
 }
 if (!start()) {
  const observer = new MutationObserver(()=>{if(start())observer.disconnect();});
  observer.observe(document.documentElement,{childList:true,subtree:true});
  setTimeout(()=>observer.disconnect(),20000);
 }
})();
