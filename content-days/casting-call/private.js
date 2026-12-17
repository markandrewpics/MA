// This inquiry has its own native form and never submits casting answers.
(() => {
 'use strict';
 if (!location.pathname.endsWith('/widget/form/GrSqRX2Aa3JbXHOlAiJ0')) return;
 const site = 'https://www.markandrewboudoir.com';
 const embedded = parent!==window;
 const origins=[site,'https://markandrewboudoir.com'];
 function notify(type) {
  if (embedded) for (const origin of origins) parent.postMessage({type},origin);
 }
 const sheet=document.createElement('link');
 sheet.rel='stylesheet';
 sheet.href=site+'/content-days/casting-call/private.css';
 document.head.append(sheet);
 function start() {
  const root=document.querySelector('#_builder-form');
  if (!root?.querySelector('.private-intro')) return false;
  root.dataset.firstLook = 'private';
  if (embedded) root.querySelector('.private-intro img').hidden=true;
  root.querySelectorAll('input').forEach(input=>{
   if (input.name==='first_name') input.autocomplete='given-name';
   if (input.type==='email') input.autocomplete='email';
   if (input.type==='tel') input.autocomplete='tel';
  });
  root.addEventListener('keydown',event=>{
   if (event.key==='Escape') notify('first-look-close');
  });
  notify('private-inquiry-ready');
  return true;
 }
 if (!start()) {
  const observer=new MutationObserver(()=>{if (start()) observer.disconnect();});
  observer.observe(document.documentElement,{childList:true,subtree:true});
  setTimeout(()=>observer.disconnect(),20000);
 }
})();
