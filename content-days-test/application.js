'use strict';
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
