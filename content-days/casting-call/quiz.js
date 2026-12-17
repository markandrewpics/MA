// Loaded by the casting-call form only. HighLevel owns all answer fields,
// validation, submission and the success message. No answers leave the form.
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
  const questions = [
   {id:'wj7GSreUaAGwEd260dKS',title:'Have you ever modeled before?',hint:'Five quick questions to see if our casting call is a fit.',count:3},
   {id:'kQc2wKS1MB7llkaLe5Dl',title:'How old are you?',count:5},
   {id:'X2QP5dk3FjX8aUOlhsEd',title:'Can we share photos and behind-the-scenes footage from your shoot?',hint:'We’d love to show other women what it’s like in the studio. You approve what we post.',count:3},
   {id:'ChmT8OVlhvrl5pCxXe4Y',title:'What style would you love to try?',hint:'Pick the look that feels most like you.',count:6},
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
  if (!submit || !nameInput || (email && !emailInput) || !tel || !check || preferences?.length !== 2) return false;

  const panel = document.createElement('div');
  panel.innerHTML = '<div class="fl-status"><span id="fl-stage"></span><span id="fl-count"></span></div>'+
   '<div class="fl-progress" role="progressbar" aria-label="Quiz progress" aria-valuemin="0" aria-valuemax="6"><div></div></div>'+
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
  bottom.innerHTML = '<button type="button" class="fl-action">Continue <span aria-hidden="true">→</span></button><button type="button" id="fl-back">← Back</button>';
  const legal = document.createElement('div');
  legal.innerHTML = '<p class="quiz-notice">Mark Andrew Boudoir may call or text with your results. Promotions are optional. <a id="fl-privacy" href="'+host+'/privacy-policy/" target="_blank" rel="noopener">Privacy notice</a></p><p id="fl-error" role="alert"></p>';
  fields.before(panel);
  fields.after(bottom);
  // Keep the native submit control last, including in keyboard navigation.
  // The native editor can append new fields after the submit button.
  if (email) first.after(email);
  fields.append(legal,send);
  root.dataset.firstLook = 'casting';
  const get = selector => root.querySelector(selector);
  const title = get('#fl-title'), hint = get('#fl-hint'), answers = get('#fl-answers');
  const back = get('#fl-back'), progress = get('.fl-progress'), error = get('#fl-error');
  const next = bottom.querySelector('.fl-action');
  nameInput.autocomplete = 'given-name';
  if (emailInput) emailInput.autocomplete = 'email';
  tel.autocomplete = 'tel';
  contact.classList.add('fl-question');
  hold.classList.add('fl-question');
  contact.setAttribute('role','radiogroup');
  contact.setAttribute('aria-label','What would you like to hear about?');
  // Four is the contact break. The other five slides each map to one native answer.
  const slides = [...questions.slice(0,3), null, ...questions.slice(3)];
  const details = [first,email].filter(Boolean);
  const finalRows = [phone,contact,hold,send];
  const hiddenRows = [...fields.querySelectorAll('[id^="el_'+form+'_html_"]'),...questions.map(q=>row(q.id))];
  for (const el of hiddenRows) el.style.setProperty('display','none','important');
  let step = 0, mode, pending, timer, statusTimer;
  const chosen = q => q.inputs.findIndex(i=>i.checked);
  const replies = {
   'No, never':['That’s exactly who we’re looking for!', 'Don’t worry. We’ll pose you from head to toe, right down to where to put your hands.'],
   'A little':['You’ve got a head start!', 'We’ll build on what felt good last time and guide you through each pose.'],
   'Yes, often':['That’s perfect!', 'You’re already one step ahead of the curve.'],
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
   if (index===1) return ['You’re in the right place.', 'We photograph women ages 18 and up. We’ll plan your shoot around what you love.'];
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
   mode = state || (index===3 ? 'details' : 'ask');
   step = index;
   const done = mode==='contact', stopped = mode==='exit', waiting = mode==='loading';
   const q = slides[index];
   visibility(details,mode==='details');
   visibility(finalRows,done);
   visibility([legal],done || mode==='details');
   legal.querySelector('p').hidden = !done;
   answers.replaceChildren();
   error.textContent = '';
   back.hidden = (index===0 && mode==='ask') || waiting;
   next.hidden = mode!=='feedback' && mode!=='details';
   const count = Math.min(index+1,slides.length);
   get('#fl-stage').textContent = stopped ? 'Casting call' : done ? 'One last step' : 'Eligibility quiz';
   get('#fl-count').textContent = stopped ? '' : done || waiting ? 'Quiz complete' : count+' of '+slides.length;
   progress.hidden = stopped;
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
     button(label,()=>{
      if (index===2 && i!==0) { pending=input; show(2,'permission'); return; }
      advance(input);
     },chosen(q)===i);
    });
    if (index===1) {
     button('I’m under 18',()=>show(1,'exit'));
     answers.lastChild.className = 'leave';
    }
   } else if (mode==='feedback') {
    [title.textContent,hint.textContent] = feedback(index,answer);
   } else if (mode==='permission') {
    title.textContent = 'You have the final say.';
    hint.textContent = 'After your shoot, you’ll review the photos and behind-the-scenes clips with us. We’ll only share what you approve in writing. Are you comfortable with that?';
    button('Yes, that’s okay',()=>advance(pending));
    button('I’m no longer interested',()=>show(2,'exit'));
   } else if (mode==='details') {
    title.textContent = 'Let’s put a name to your entry.';
    hint.textContent = emailInput ? 'Add your first name and email, then we’ll get back to your quiz.' : 'Add your first name, then we’ll get back to your quiz.';
   } else if (stopped) {
    title.textContent = index===1 ? 'This casting call is for adults 18+.' : 'Thanks for letting us know.';
    hint.textContent = 'Your entry hasn’t been sent.';
    if (parent!==window) button('Close quiz',()=>notify('first-look-close'));
   } else if (waiting) {
    title.textContent = 'Gathering your results…';
    hint.textContent = replies[answer] || 'We’ll plan your look together.';
    statusTimer=setTimeout(()=>{
     title.textContent = 'Checking your answers…';
     // Validate locally. The team receives the answers only after submission.
     verifyAnswers();
    },1800);
    timer=setTimeout(()=>{if (verifyAnswers()) show(slides.length,'contact');},6000);
   } else if (done) {
    title.textContent = 'Congrats! Your entry looks great.';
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
   if (!nameInput.value.trim()) {
    invalid = nameInput;
    message = 'Please enter your first name.';
   } else if (emailInput && (!emailInput.validity.valid || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailInput.value.trim()))) {
    invalid = emailInput;
    message = 'Please enter a valid email address.';
   } else return true;
   if (mode!=='details') show(3);
   error.textContent = message;
   invalid.focus();
   return false;
  }
  function verifyAnswers() {
   const missing = slides.findIndex(q=>q && chosen(q)<0);
   if (missing!==-1) {show(missing); return false;}
   return checkDetails();
  }
  next.onclick = ()=>{
   if (mode==='feedback' || (mode==='details' && checkDetails())) show(step+1);
  };
  back.onclick = ()=>show(['ask','details','contact'].includes(mode) ? step-1 : step);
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
   else if (![...preferences].some(r=>r.checked)) stop('Please choose what you’d like to hear about.',preferences[0]);
   else if (!check.checked) stop('Please confirm you understand the holding deposit.',check);
  }
  root.addEventListener('click',e=>{if(submit.contains(e.target))validate(e);},true);
  root.addEventListener('submit',validate,true);
  window.addEventListener('message',e=>{
   if (e.source!==parent || !parents.includes(e.origin) || e.data?.type!=='first-look-open') return;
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
