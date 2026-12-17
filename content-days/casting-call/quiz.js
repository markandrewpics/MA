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
  const first = row('first_name'), phone = row('phone'), contact = row('NOLOXQqKgDF2caEJbzfA');
  const hold = row('gXb9Ys0aOrlxA3Y0kjE7'), send = row('button');
  const submit = send?.querySelector('button[type=submit]');
  const nameInput = first?.querySelector('input'), tel = phone?.querySelector('input[type=tel]');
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
  if (!submit || !nameInput || !tel || !check || preferences?.length !== 2) return false;

  const panel = document.createElement('div');
  panel.innerHTML = '<div class="fl-status"><span id="fl-stage"></span><span id="fl-count"></span></div>'+
   '<div class="fl-progress" role="progressbar" aria-label="Quiz progress" aria-valuemin="0" aria-valuemax="5"><div></div></div>'+
   '<h2 id="fl-title" tabindex="-1"></h2><p id="fl-hint"></p><div id="fl-answers"></div>';
  if (parent === window) {
   const logo = document.createElement('img');
   logo.src = host + '/uploads/email/logo-rosegold.png';
   logo.alt = 'Mark Andrew Boudoir';
   logo.style.cssText = 'display:block;width:128px;margin:0 auto 16px';
   panel.prepend(logo);
  }
  const bottom = document.createElement('div');
  bottom.innerHTML = '<button type="button" id="fl-back">← Back</button>';
  const legal = document.createElement('div');
  legal.innerHTML = '<p class="quiz-notice">Mark Andrew Boudoir may call or text with your results. Promotions are optional. <a id="fl-privacy" href="'+host+'/privacy-policy/" target="_blank" rel="noopener">Privacy notice</a></p><p id="fl-error" role="alert"></p>';
  fields.before(panel);
  fields.after(bottom);
  // Keep the native submit control last, including in keyboard navigation.
  fields.append(legal,send);
  root.dataset.firstLook = 'casting';
  const get = selector => root.querySelector(selector);
  const title = get('#fl-title'), hint = get('#fl-hint'), answers = get('#fl-answers');
  const back = get('#fl-back'), progress = get('.fl-progress'), error = get('#fl-error');
  nameInput.autocomplete = 'given-name';
  tel.autocomplete = 'tel';
  contact.classList.add('fl-question');
  hold.classList.add('fl-question');
  contact.setAttribute('role','radiogroup');
  contact.setAttribute('aria-label','What would you like to hear about?');
  const finalRows = [first,phone,contact,hold,legal,send];
  const hiddenRows = [...fields.querySelectorAll('[id^="el_'+form+'_html_"]'),...questions.map(q=>row(q.id))];
  for (const el of hiddenRows) el.style.setProperty('display','none','important');
  let step = 0, mode, pending, timer;
  const chosen = q => q.inputs.findIndex(i=>i.checked);
  function button(text, action, selected=false) {
   const b = document.createElement('button');
   b.type = 'button';
   b.textContent = text;
   if (selected) b.className = 'picked';
   b.onclick = action;
   answers.append(b);
  }
  function show(index, state='ask', focus=true) {
   clearTimeout(timer);
   mode = state;
   step = index;
   const done = state === 'contact';
   const stopped = state === 'exit';
   const q = questions[index];
   for (const el of finalRows) {
    if (done) el.style.removeProperty('display');
    else el.style.setProperty('display','none','important');
   }
   answers.replaceChildren();
   error.textContent = '';
   back.hidden = (index === 0 || state === 'loading');
   const count = Math.min(index+1,questions.length);
   get('#fl-stage').textContent = stopped ? 'Casting call' : done ? 'One last step' : 'Eligibility quiz';
   get('#fl-count').textContent = stopped ? '' : index === 5 ? '5 of 5 complete' : count+' of 5';
   progress.hidden = stopped;
   progress.setAttribute('aria-valuenow',count);
   progress.firstElementChild.style.width = count*20+'%';
   root.dataset.quiz = state;
   if (state === 'ask') {
    title.textContent = q.title;
    hint.textContent = index === 1
     ? (questions[0].inputs.find(input=>input.checked)?.value === 'No, never'
      ? 'That’s perfect! We’re looking for women with little or no experience so we can show how we guide every pose.'
      : 'We’ll guide every pose, no matter how much experience you have.')
     : q.hint || '';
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
   } else if (state === 'permission') {
    title.textContent = 'You have the final say.';
    hint.textContent = 'After your shoot, you’ll review the photos and behind-the-scenes clips with us. We’ll only share what you approve in writing. Are you comfortable with that?';
    button('Yes, that’s okay',()=>advance(pending));
    button('I’m no longer interested',()=>show(2,'exit'));
   } else if (stopped) {
    title.textContent = index===1 ? 'This casting call is for adults 18+.' : 'Thanks for letting us know.';
    hint.textContent = 'Your entry hasn’t been sent.';
    if (parent!==window) button('Close quiz',()=>notify('first-look-close'));
   } else if (state === 'loading') {
    title.textContent = 'Gathering your results…';
    hint.textContent = '';
    timer=setTimeout(()=>show(5,'contact'),950);
   } else if (done) {
    title.textContent = 'Congrats! Your entry looks great.';
    hint.textContent = 'Our team will take one last look and contact you within 24 hours. What’s the best number to reach you?';
   }
   // Put feedback about modeling before the age question.
   if (index===1 && state==='ask') title.before(hint);
   else title.after(hint);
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
   show(step+1,step===4?'loading':'ask');
  }
  back.onclick = ()=>show(mode==='ask'||mode==='contact' ? step-1 : step);
  root.addEventListener('input',()=>{error.textContent='';});
  root.addEventListener('keydown',e=>{
   if (e.key==='Escape') notify('first-look-close');
   if (e.key==='Enter' && e.target===nameInput) {e.preventDefault();tel.focus();}
  },true);
  function validate(e) {
   const missing = questions.findIndex(q=>chosen(q)<0);
   function stop(message, input) {
    e.preventDefault();
    e.stopImmediatePropagation();
    error.textContent = message;
    input?.focus();
   }
   if (mode!=='contact' || missing!==-1) {
    stop('');
    if (mode==='contact') show(missing);
   } else if (!nameInput.value.trim()) stop('Please enter your first name.',nameInput);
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
