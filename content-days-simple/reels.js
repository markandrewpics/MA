'use strict';

(() => {
  const dialog = document.getElementById('apply');
  const clips = [...document.querySelectorAll('.clip video')];
  let active = null;

  // Preserve the playhead when a reel leaves the screen. Sound requires a tap
  // each time a reel comes into view, including on the way back up.
  function select(video) {
    if (active === video) return;
    if (active) {
      active.pause();
      active.muted = true;
    }
    active = video;
  }

  // The native poster can disappear as soon as play() starts, before a
  // decoded frame reaches the screen. Keep the still above the video until then.
  function coverUntilPainted(video) {
    let still = new Image();
    still.className = 'clip-still';
    still.alt = '';
    still.decoding = 'sync';
    still.src = video.poster;
    video.after(still);

    let generation = 0;
    function holdFrame() {
      generation++;
      // Retain the paused frame on return, even if the browser released the
      // video surface offscreen. Copy once on pause, never on every scroll.
      if (still.hidden && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        if (!(still instanceof HTMLCanvasElement)) {
          const snapshot = document.createElement('canvas');
          snapshot.className = 'clip-still';
          snapshot.setAttribute('aria-hidden', 'true');
          snapshot.width = 540;
          snapshot.height = 960;
          snapshot.hidden = true;
          still.replaceWith(snapshot);
          still = snapshot;
        }
        const ctx = still.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(video, 0, 0, still.width, still.height);
        still.hidden = false;
      }
    }
    video.addEventListener('pause', holdFrame);
    video.addEventListener('waiting', holdFrame);
    video.addEventListener('playing', () => {
      const current = ++generation;
      function reveal() {
        if (current === generation && !video.paused && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
          still.hidden = true;
        }
      }
      // A frame callback can run just before compositing. Give the browser
      // a paint before removing the cover, including on older mobile browsers.
      const painted = () => requestAnimationFrame(() => requestAnimationFrame(reveal));
      if (video.requestVideoFrameCallback) {
        video.requestVideoFrameCallback(painted);
      } else {
        // 'playing' alone can fire before any pixels have reached the screen.
        const start = video.currentTime;
        function waitForProgress() {
          if (current !== generation || video.paused) return;
          if (Math.abs(video.currentTime - start) >= .05) painted();
          else requestAnimationFrame(waitForProgress);
        }
        waitForProgress();
      }
    });
  }

  // Start loading nearby clips without starting playback or resetting a paused one.
  const nearby = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      nearby.unobserve(target);
      if (!target.readyState && target.paused) target.preload = 'metadata';
    }
  }, {rootMargin: '420px 0px'});

  for (const video of clips) {
    const label = video.getAttribute('aria-label');
    const play = document.createElement('button');
    const sound = document.createElement('button');
    play.type = sound.type = 'button';
    play.className = 'play-clip';
    sound.className = 'sound-clip';
    sound.setAttribute('aria-label', 'Sound for ' + label);
    sound.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M3 9h4l5-4v14l-5-4H3zM16 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>' +
      '<path class="slash" d="M2 2l20 20" stroke="#101722" stroke-width="4"/><path class="slash" d="M2 2l20 20"/></svg>';
    // Native controls remain available when JavaScript is disabled.
    video.controls = false;
    video.after(play, sound);
    coverUntilPainted(video);
    if (nearby) nearby.observe(video);

    function update() {
      play.setAttribute('aria-label', (video.paused ? 'Play' : 'Pause') + ' video: ' + label);
      play.classList.toggle('paused', video.paused && active === video);
      sound.setAttribute('aria-pressed', String(!video.muted));
      sound.title = video.muted ? 'Turn sound on' : 'Mute video';
    }
    play.addEventListener('click', () => {
      select(video);
      if (video.paused) video.play().catch(update);
      else video.pause();
    });
    sound.addEventListener('click', () => {
      select(video);
      video.muted = !video.muted;
      if (!video.muted && video.paused) video.play().catch(update);
      update();
    });
    for (const event of ['play', 'pause', 'volumechange']) video.addEventListener(event, update);
    update();
  }

  function followScroll() {
    pending = false;
    let nearest = null;
    let distance = Infinity;
    if (!document.hidden && !dialog.open) {
      const height = window.innerHeight;
      for (const video of clips) {
        const box = video.getBoundingClientRect();
        const visible = Math.min(height, box.bottom) - Math.max(0, box.top);
        if (visible < Math.min(height, box.height) * .4) continue;
        const offset = Math.abs((box.top + box.bottom - height) / 2);
        if (offset < distance) {
          nearest = video;
          distance = offset;
        }
      }
    }
    // Pausing by hand sticks until a different clip takes over.
    if (nearest === active) return;
    select(nearest);
    if (nearest) {
      nearest.muted = true;
      nearest.play().catch(() => {
        // Low Power Mode or browser autoplay restrictions can require a tap.
        if (nearest === active && nearest.paused) nearest.parentElement.querySelector('.play-clip').classList.add('paused');
      });
    }
  }

  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(followScroll);
  }
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', schedule);
  addEventListener('pageshow', schedule);
  addEventListener('pagehide', () => select(null));
  document.addEventListener('visibilitychange', followScroll);
  new MutationObserver(followScroll).observe(dialog, {attributes: true, attributeFilter: ['open']});
  document.fonts.ready.then(schedule);
  schedule();
})();
