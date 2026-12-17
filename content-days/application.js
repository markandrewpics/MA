'use strict';
(() => {
 const dialog = document.getElementById('apply');
 const application = () => dialog.querySelector('iframe');
 const origin = new URL(application().src).origin;
 const casting = !!dialog.querySelector('.quiz-exit');
 const loading = dialog.querySelector('.form-loading');
 const fallback = dialog.querySelector('.required-note');
 let ready = false;
 let timer;
 let opener;
 function open(link) {
  if (dialog.open) return;
  opener = link;
  document.querySelectorAll('video').forEach(video => video.pause());
  dialog.showModal();
  if (!ready) timer = setTimeout(() => {
   fallback.hidden = false;
   loading.hidden = true;
  }, 6000);
  application()?.contentWindow?.postMessage({type:'first-look-open'}, origin);
 }
 for (const link of document.querySelectorAll('a[href="#apply"]')) {
  link.setAttribute('aria-haspopup', 'dialog');
  link.setAttribute('aria-controls', dialog.id);
  link.addEventListener('click', e => {
   e.preventDefault();
   open(link);
  });
 }
 dialog.querySelector('button').addEventListener('click', () => dialog.close());
 dialog.addEventListener('close', () => {
  clearTimeout(timer);
  if (casting) application()?.contentWindow?.postMessage({type:'casting-exit'},origin);
  opener?.focus({preventScroll:true});
  if (location.hash === '#apply') history.replaceState(history.state, '', location.pathname + location.search);
 });
 window.addEventListener('message', e => {
  if (e.origin !== origin || e.source !== application()?.contentWindow) return;
  if (casting && e.data?.type === 'private-inquiry-ready') {
   dialog.setAttribute('aria-label','Private photo shoot inquiry');
   dialog.querySelector('.quiz-exit').textContent='Close';
   application().title='Private photo shoot inquiry';
   application().style.height='730px';
   dialog.scrollTop=0;
   return;
  }
  if (e.data?.type === 'first-look-close' && dialog.open) dialog.close();
  if (e.data?.type !== 'first-look-ready') return;
  ready = true;
  clearTimeout(timer);
  fallback.hidden = loading.hidden = true;
  dialog.scrollTop = 0;
 });
 const visit = () => {
  if (location.hash !== '#apply') return;
  // Older preview links included #apply. Only a visitor action opens a quiz.
  if (casting) {
   history.replaceState(history.state, '', location.pathname + location.search);
   return;
  }
  open(document.querySelector('.hero-apply'));
 };
 window.addEventListener('hashchange', visit);
 visit();
})();
