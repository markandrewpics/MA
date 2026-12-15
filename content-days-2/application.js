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
