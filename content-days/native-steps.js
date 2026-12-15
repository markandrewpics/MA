// Installed in the First Look HighLevel form's Custom HTML block. HighLevel
// owns the inputs, verification, submit, receipt and confirmation screen.
(() => {
 'use strict';
 const host = 'https://www.markandrewboudoir.com';
 const formId = 'jT2zQKCHCvFvNbdhFY3U';
 if (!location.pathname.endsWith('/widget/form/' + formId)) return;
 const parents = [host, 'https://markandrewboudoir.com'];
 function notify(type) {
  if (parent !== window) parents.forEach(origin => parent.postMessage({type}, origin));
 }
 function start() {
  const root = document.getElementById('_builder-form');
  const fields = root?.querySelector('.fields-container');
  if (!fields) return false;
  if (root.dataset.firstLook) return true;
  const group = key => fields.querySelector('[id^="el_' + formId + '_' + key + '_"]');
  const age = group('ONokN3odThVUyHEuqvKc');
  const share = group('ByYKSuItfhv0U7TbFOJk');
  const concerns = group('xzigOpQONScqanMCOm9r');
  const permission = group('TYNOMamxPJ8BZ8GsgHZ5');
  const story = group('Pwy2f8EnDG1Vf8HYkiEO');
  const offer = group('35uT54D4fMEuOqd0FIt4');
  const submit = fields.querySelector('button[type=submit]');
  const first = group('first_name'), last = group('last_name');
  const email = group('email'), phone = group('phone');
  const steps = [
   {title:'Are you comfortable with us filming and sharing behind-the-scenes footage?', items:[]},
   {title:'Which of these sound familiar?', hint:'Choose all that apply.', items:[concerns]},
   {title:'Name and email to contact', items:[first,last,email,age,permission]},
   {title:'Content day: What makes you want to take part in these sessions?', items:[story]},
   {title:'Collection pricing and offer acknowledgment', items:[offer]},
   {title:'What’s the best number to reach you?', hint:'We have a limited number of First Look Sessions. Spots are first come, first served. We’ll reach out within 24 hours to let you know whether you’ve been selected.', items:[phone,submit?.closest('.form-field-wrapper')]}
  ];
  if (!share || !submit || !age?.querySelector('input[type=checkbox]') || !permission?.querySelector('input[type=checkbox]') || !offer?.querySelector('input[type=checkbox]') || steps.some(step => step.items.some(item => !item))) return false;
  const radios = [...share.querySelectorAll('input[type=radio]')];
  const choices = [
   ['Yes', 'Yes, I’m interested!'], ['Maybe', 'Maybe — let’s talk.'],
   ['Yes, I’m interested', 'Yes, I’m interested!'], ['Maybe, let’s talk', 'Maybe — let’s talk.'],
   ['Probably not', 'Probably not.']
  ].map(([label, fallback]) => ({label, input:radios.find(r => r.value === label) || radios.find(r => r.value === fallback)}));
  if (choices.some(choice => !choice.input) || concerns.querySelectorAll('input[type=checkbox]').length !== 7) return false;
  const message = story.querySelector('textarea');
  const controls = [first,last,email,phone].map(group => group.querySelector('input:not([type=hidden])'));
  if (!message || !controls.every(Boolean)) return false;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = host + '/content-days/native-steps.css';
  document.head.append(css);
  root.dataset.firstLook = 'v5';
  const make = html => {
   const element = document.createElement('div');
   element.innerHTML = html;
   return element;
  };
  const top = make(`
   <div class="fl-status"><span id="fl-stage"></span><span id="fl-count"></span></div>
   <div class="fl-progress" role="progressbar" aria-label="Application progress" aria-valuemin="0" aria-valuemax="6"><div></div></div>
   <h2 id="fl-title" tabindex="-1"></h2>
   <p id="fl-hint"></p>
   <div id="fl-answers"></div>
   <div id="fl-comfort" hidden>
    <p>To have your session fee waived, you’ll need to be comfortable with us filming and sharing some behind-the-scenes footage.</p>
    <p>On our first call, we’ll talk about what feels comfortable for you. After your shoot, you’ll have the final say on what we share. We’ll only share footage you approve in writing.</p>
    <h3 tabindex="-1">Are you still interested?</h3>
    <button type="button" class="fl-action">Yes, let’s talk</button>
    <button type="button" class="fl-decline">No, thank you</button>
   </div>
   <div id="fl-exit" hidden>
    <p>Thanks for letting us know. Your application hasn’t been submitted.</p>
    <button type="button" class="fl-action">Close application</button>
   </div>`);
  const bottom = make(`
   <a id="fl-privacy" href="https://www.markandrewboudoir.com/privacy-policy/" target="_blank" rel="noopener">Read the privacy notice</a>
   <p id="fl-error" role="alert"></p>
   <button type="button" class="fl-action">Continue <span aria-hidden="true">→</span></button>
   <button type="button" id="fl-back">← Back</button>`);
  if (parent === window) {
   const logo = document.createElement('img');
   logo.alt = 'Mark Andrew Boudoir';
   logo.src = host + '/uploads/email/logo-rosegold.png';
   logo.style.cssText = 'display:block;width:116px;margin:0 auto 16px';
   top.prepend(logo);
  }
  fields.before(top);
  fields.after(bottom);
  const get = selector => root.querySelector(selector);
  const heading = get('#fl-title'), hint = get('#fl-hint'), answers = get('#fl-answers');
  const comfort = get('#fl-comfort'), exit = get('#fl-exit'), back = get('#fl-back');
  const next = bottom.querySelector('button'), error = get('#fl-error');
  const progress = get('.fl-progress');
  const labels = ['Behind the scenes','About you','Contact details','Your story','The offer','Last step'];
  controls.forEach((control, i) => { control.autocomplete = ['given-name','family-name','email','tel'][i]; });
  [concerns,story,offer,age,permission].forEach(item => item.classList.add('fl-question'));
  message.maxLength = 4000;
  message.setAttribute('aria-labelledby', heading.id);
  [concerns,offer].forEach(item => {
   item.setAttribute('role','group');
   item.setAttribute('aria-labelledby',heading.id);
  });
  const rows = [share,...steps.flatMap(s => s.items),...fields.querySelectorAll('[id^="el_' + formId + '_html_"]')];
  // Only hide the optional birthday on older cached embeds. Leave any
  // verification or extra platform controls available to HighLevel.
  const birthday = group('date_of_birth');
  if (birthday) rows.push(birthday);
  let step = 0;
  let mode = 'start';
  let selected;
  function render(index, branch = 'start', focus = true) {
   step = index;
   mode = branch;
   const current = steps[step];
   rows.forEach(row => {
    if (current.items.includes(row)) row.style.removeProperty('display');
    else row.style.setProperty('display','none','important');
   });
   root.dataset.step = step;
   get('#fl-stage').textContent = labels[step];
   get('#fl-count').textContent = 'Step ' + (step+1) + ' of ' + steps.length;
   progress.setAttribute('aria-valuenow',step+1);
   progress.firstElementChild.style.width = 100*(step+1)/steps.length + '%';
   heading.textContent = mode === 'exit' ? 'We understand.' : current.title;
   hint.textContent = current.hint || '';
   hint.hidden = !current.hint;
   answers.hidden = step !== 0 || mode !== 'start';
   comfort.hidden = mode !== 'comfort';
   exit.hidden = mode !== 'exit';
   get('#fl-privacy').hidden = step !== 2;
   error.textContent = '';
   next.hidden = step === 0 || step === steps.length-1;
   back.hidden = step === 0 && mode === 'start';
   if (focus) {
    window.scrollTo(0,0);
    heading.focus({preventScroll:true});
   }
   notify('first-look-ready');
  }
  choices.forEach((choice,i) => {
   const button = document.createElement('button');
   button.type = 'button';
   button.textContent = choice.label;
   button.addEventListener('click', () => {
    if (step !== 0 || mode !== 'start') return;
    choice.input.click();
    selected = choice;
    if (i === choices.length-1) render(0,'comfort');
    else render(1);
   });
   answers.append(button);
  });
  comfort.querySelector('.fl-action').onclick = () => render(1);
  comfort.querySelector('.fl-decline').onclick = () => render(0,'exit');
  exit.querySelector('button').onclick = () => {
   if (parent !== window) notify('first-look-close');
   render(0);
  };
  if (parent === window) exit.querySelector('button').textContent = 'Back to the application';
  back.onclick = () => {
   if (mode === 'exit') render(0,'comfort');
   else render(Math.max(0, step-1));
  };
  function validate(index) {
   const fail = (text, field) => {
    if (step !== index) render(index);
    error.textContent = text;
    field?.focus();
    return false;
   };
   if (index === 0 && (!selected?.input.checked || mode !== 'start')) return fail('Please choose a filming preference.');
   if (index === 1 && !concerns.querySelector('input:checked')) return fail('Please select at least one option.',concerns.querySelector('input'));
   if (index === 2) {
    for (const input of controls.slice(0,3)) {
     if (!input.value.trim() || !input.validity.valid) return fail(input.type === 'email' ? 'Please enter a valid email address.' : 'Please enter your first and last name.',input);
    }
    if (!age.querySelector('input:checked')) return fail('Please confirm you’re at least 18 to apply.',age.querySelector('input'));
    if (!permission.querySelector('input:checked')) return fail('Please confirm we can contact you about your application.',permission.querySelector('input'));
   }
   if (index === 3 && !message.value.trim()) return fail('Please tell us what made you want to apply.',message);
   if (index === 4 && !offer.querySelector('input:checked')) return fail('Please acknowledge the offer to continue.',offer.querySelector('input'));
   if (index === 5 && !controls[3].value.trim()) return fail('Please enter a phone number.',controls[3]);
   return true;
  }
  next.onclick = () => { if (step > 0 && step < 5 && validate(step)) render(step+1); };
  root.addEventListener('input', () => { error.textContent = ''; });
  root.addEventListener('keydown', event => {
   if (event.key === 'Escape' && parent !== window) notify('first-look-close');
   if (event.key === 'Enter' && event.target.matches('input') && step < 5) {
    event.preventDefault();
    if (!next.hidden) next.click();
   }
  }, true);
  root.addEventListener('click', event => {
   if (!submit.contains(event.target)) return;
   if (step !== 5 || !steps.every((_,i) => validate(i))) {
    event.preventDefault();
    event.stopImmediatePropagation();
   }
  }, true);
  // Return to any earlier field rejected by HighLevel's own validation.
  new MutationObserver(() => {
   if (step !== 5) return;
   const invalid = steps.slice(1,5).findIndex(s => s.items.some(row =>
    [...row.querySelectorAll('.error,.error-message,[role="alert"]')].some(el => el.textContent.trim())
   ));
   if (invalid >= 0) render(invalid+1);
  }).observe(fields,{childList:true,subtree:true,characterData:true});
  window.addEventListener('message', e => {
   if (e.source === parent && parents.includes(e.origin) && e.data?.type === 'first-look-open') {
    notify('first-look-ready');
    heading.focus({preventScroll:true});
   }
  });
  render(0,'start',false);
  return true;
 }
 if (!start()) {
  const observer = new MutationObserver(() => { if (start()) observer.disconnect(); });
  observer.observe(document.documentElement,{childList:true,subtree:true});
  setTimeout(() => observer.disconnect(), 20000);
 }
})();
