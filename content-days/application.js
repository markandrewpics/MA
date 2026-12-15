'use strict';
(() => {
 const reels = document.getElementById('bts-reels');
 const reelButtons = [...document.querySelectorAll('[data-reel-direction]')];
 const updateReelButtons = () => {
  const end = reels.scrollWidth - reels.clientWidth;
  reelButtons.forEach(button => { button.disabled = Number(button.dataset.reelDirection) < 0 ? reels.scrollLeft <= 2 : reels.scrollLeft >= end - 2; });
 };
 const moveReels = direction => {
  const card = reels.querySelector('figure');
  const step = card.getBoundingClientRect().width + parseFloat(getComputedStyle(reels).columnGap);
  const count = Math.max(1, Math.floor(reels.clientWidth / step));
  reels.scrollBy({left:direction * step * count,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
 };
 reelButtons.forEach(button => button.addEventListener('click', () => moveReels(Number(button.dataset.reelDirection))));
 reels.addEventListener('scroll', updateReelButtons, {passive:true});
 window.addEventListener('resize', updateReelButtons);
 reels.addEventListener('keydown', event => {
  if (event.target !== reels || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault(); moveReels(event.key === 'ArrowLeft' ? -1 : 1);
 });
 updateReelButtons();
 document.querySelectorAll('video').forEach(video => {
  video.addEventListener('play', () => document.querySelectorAll('video').forEach(other => { if (other !== video) other.pause(); }));
 });
})();

(() => {
 const dialog = document.getElementById('apply');
 const application = () => dialog.querySelector('iframe');
 const origin = new URL(application().src).origin;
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
  opener?.focus({preventScroll:true});
  if (location.hash === '#apply') history.replaceState(history.state, '', location.pathname + location.search);
 });
 window.addEventListener('message', e => {
  if (e.origin !== origin || e.source !== application()?.contentWindow) return;
  if (e.data?.type === 'first-look-close' && dialog.open) dialog.close();
  if (e.data?.type !== 'first-look-ready') return;
  ready = true;
  clearTimeout(timer);
  fallback.hidden = loading.hidden = true;
  dialog.scrollTop = 0;
 });
 const visit = () => { if (location.hash === '#apply') open(document.querySelector('.hero-apply')); };
 window.addEventListener('hashchange', visit);
 visit();
})();
