'use strict';

// Keep the native player available if scripting is off. Nothing plays on scroll.
const clips = document.querySelectorAll('.clip video');
for (const clip of clips) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'play-clip';
  button.setAttribute('aria-label', 'Play video: ' + clip.getAttribute('aria-label'));
  clip.after(button);
  clip.controls = false;

  button.addEventListener('click', () => {
    button.hidden = true;
    clip.controls = true;
    clip.focus({preventScroll:true});
    // If the browser blocks playback, the native controls are still usable.
    clip.play().catch(() => {});
  });
  clip.addEventListener('play', () => {
    for (const other of clips) if (other !== clip) other.pause();
  });
  clip.addEventListener('ended', () => {
    clip.controls = false;
    button.hidden = false;
    clip.load();
  });
}
