/* Campaign-only Clarity measurement. Never send form values or CRM identifiers. */
(() => {
  'use strict';
  const allowedHosts = ['www.markandrewboudoir.com', 'markandrewboudoir.com'];
  const route = window.location.pathname.match(/^\/(american-beauty|birthday-boudoir|50-off-boudoir)(?:\/(experience))?(?:\/(?:index\.html)?)?$/)
    || window.location.pathname.match(/^\/(content-days)(-2)?(?:\/casting-call)?(?:\/(?:index\.html)?)?$/);
  const campaign = route?.[1];
  if (!campaign || !allowedHosts.includes(window.location.hostname)) return;
  if (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return;
  if (window.mabEngagementLoaded) return;
  window.mabEngagementLoaded = true;

  window.clarity = window.clarity || function () {
    (window.clarity.q = window.clarity.q || []).push(arguments);
  };
  const send = (...args) => {
    try { window.clarity(...args); } catch (_) { /* Analytics must never block booking. */ }
  };
  // Use the project's cookie setting and Clarity's regional consent handling.
  // Do not force a consent change on every load: denying after startup restarts
  // the session. Only an actual visitor choice should update consent via a CMP.
  // Never manufacture a consent grant or override the privacy signals above.
  send('set', 'campaign_page', campaign);
  const variant = campaign === 'content-days'
    ? (route[2] ? 'scroll-only' : 'animated')
    : (route[2] ? 'expanded' : 'original');
  send('set', 'landing_variant', variant);
  send('set', 'tracking_version', '2026-12-13');
  send('set', 'traffic_type', new URLSearchParams(window.location.search).has('mab_tracking_test') ? 'verification' : 'visitor');

  const sent = new Set();
  const once = event => {
    if (sent.has(event)) return;
    sent.add(event);
    send('event', event);
  };
  if (campaign === 'content-days') {
    const headline = document.querySelectorAll('.hero-offer')[0]?.dataset.headline;
    if (headline === 'invite' || headline === 'waived' || headline === 'casting') {
      send('set', 'headline_variant', headline);
      send('set', 'first_look_test', variant + '_' + headline);
      // Opening the dialog measures interest. Only a HighLevel receipt counts as an entry.
      for (const link of document.querySelectorAll('a[href="#apply"]')) {
        link.addEventListener('click', () => {
          if (link.classList?.contains('hero-apply')) once('hero_apply');
          once('application_open');
        });
      }
      if (window.location.hash === '#apply') once('application_open');
    }
  }
  once('landing_page_view');
  // A restored page does not execute deferred scripts again. Clarity can start
  // a fresh recording when it returns from the browser's back/forward cache.
  window.addEventListener('pageshow', event => {
    if (event.persisted) send('event', 'landing_page_view');
  });
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.clarity.ms/tag/znrh63cw7y';
  document.head.appendChild(tag);

  const video = document.getElementById('studio-video');
  if (video) {
    let pending = null;
    const clearPending = () => { clearTimeout(pending); pending = null; };
    const attempt = () => {
      clearPending();
      send('event', 'video_play_requested');
      pending = setTimeout(() => {
        pending = null;
        // A slow or suspended attempt is not a proven playback failure.
        if (video.paused || video.readyState < 3) send('event', 'video_start_delayed');
      }, 10000);
    };
    for (const id of ['studio-video-play', 'studio-video-callout']) {
      document.getElementById(id)?.addEventListener('click', () => send('event', 'video_play_clicked'));
    }
    video.addEventListener('play', attempt);
    video.addEventListener('mab:video-play-failed', () => {
      clearPending(); send('event', 'video_play_failed');
    });
    const progress = () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;
      // TimeRanges contains the unique portions actually played. Seeking forward
      // or replaying a portion must not inflate the percentage watched.
      let watched = 0;
      for (let i = 0; i < video.played.length; i++) {
        watched += Math.max(0, video.played.end(i) - video.played.start(i));
      }
      const percent = Math.min(100, 100 * watched / video.duration);
      for (const milestone of [25, 50, 75]) {
        if (percent >= milestone) once('video_watched_' + milestone);
      }
      // Allow the small rounding difference at the natural end of media.
      if (video.ended && percent >= 99) once('video_completed');
    };
    // Report every actual start/resume. Clarity's dashboard deduplicates by
    // session; a page-lifetime once flag loses starts after session restarts.
    video.addEventListener('playing', () => { clearPending(); send('event', 'video_started'); });
    video.addEventListener('timeupdate', progress);
    video.addEventListener('pause', () => { clearPending(); progress(); });
    video.addEventListener('ended', progress);
    video.addEventListener('error', () => { clearPending(); send('event', 'video_error'); });
  }

  const form = document.getElementById('consultation-details');
  if (form) {
    form.addEventListener('input', () => once('form_started'), { once: true });
    form.addEventListener('invalid', () => once('form_validation_error'), true);
    form.addEventListener('submit', () => once('form_submit_attempt'), true);
  }
  for (const cta of document.querySelectorAll('#campaign-next-step, [data-consultation-cta]')) {
    cta.addEventListener('click', () => {
      once('consultation_cta_clicked');
      const placement = cta.dataset.consultationCta;
      if (['after-video', 'planning', 'posing', 'reveal', 'after-gallery'].includes(placement)) {
        once('consultation_cta_' + placement.replaceAll('-', '_'));
      }
    });
  }
  const status = document.getElementById('save-status');
  if (status) {
    // Observe the existing verified-save state; do not replace the submission
    // handler or count a Next click as a captured lead.
    new MutationObserver(() => {
      if (status.dataset.state === 'saved') once('form_saved');
      if (status.dataset.state === 'error') once('form_save_error');
    }).observe(status, { attributes: true, attributeFilter: ['data-state'] });
  }
  const calendarStep = document.getElementById('consultation-step');
  if (calendarStep) {
    new MutationObserver(() => {
      if (!calendarStep.hidden) once('calendar_shown');
    }).observe(calendarStep, { attributes: true, attributeFilter: ['hidden'] });
  }
  const calendar = document.getElementById('mab-consultation-calendar');
  calendar?.addEventListener('load', () => {
    if (calendar.getAttribute('src') && calendarStep && !calendarStep.hidden) once('calendar_frame_loaded');
  });
  // Calendar display/load is not a booking. Actual bookings remain GHL records.
})();
