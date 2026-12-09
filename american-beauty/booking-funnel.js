/* Save both contact fields and verify them before revealing the fixed campaign
 * calendar. No clicks, timers or URL flags count as a successful save. */
(() => {
  const root = document.getElementById('lead-capture');
  const form = document.getElementById('consultation-details');
  const email = document.getElementById('consultation-email');
  const firstName = document.getElementById('consultation-first-name');
  const progress = document.getElementById('funnel-progress');
  const status = document.getElementById('save-status');
  const next = document.getElementById('funnel-next');
  const calendarStep = document.getElementById('consultation-step');
  const calendar = document.getElementById('mab-consultation-calendar');
  const jump = document.getElementById('campaign-next-step');
  if (!root || !form || !email || !firstName || !calendar?.dataset.src) return;
  next.disabled = false;
  let busy = false;
  // Keep the same receipt key for a retry after a lost response. No answers or
  // identifiers are placed in URLs, analytics, or browser storage.
  let captureId = null;
  let submittedDetails = '';
  const newCaptureId = () => {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    // Older mobile WebViews have getRandomValues but not randomUUID.
    if (!window.crypto?.getRandomValues) return undefined;
    const bytes = window.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    return [hex.slice(0,8), hex.slice(8,12), hex.slice(12,16), hex.slice(16,20), hex.slice(20)].join('-');
  };
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !form.reportValidity()) return;
    const details = JSON.stringify([firstName.value.trim(), email.value.trim().toLowerCase()]);
    if (details !== submittedDetails) {
      captureId = newCaptureId();
      submittedDetails = details;
    }
    busy = true; next.disabled = true; next.textContent = 'Saving…';
    status.textContent = 'Saving your details…'; status.dataset.state = 'saving';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 55000);
    try {
      const response = await fetch('/api/consultation-funnel', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', signal: controller.signal,
        body: JSON.stringify({ step: 'details', campaign: root.dataset.campaign, ...(root.dataset.landingVariant ? { landingVariant: root.dataset.landingVariant } : {}), firstName: firstName.value, email: email.value, captureId, verification: new URLSearchParams(window.location.search).has('mab_tracking_test'), website: document.getElementById('consultation-website')?.value || '' }),
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) throw new Error(result.error || 'We couldn’t confirm your details were saved.');
      if (result.saved !== 'details' || calendar.dataset.src.split('/').pop() !== result.calendar) throw new Error('We couldn’t confirm your details were saved.');
      status.textContent = 'Your details are saved.'; status.dataset.state = 'saved';
      form.hidden = true; calendarStep.hidden = false;
      progress.textContent = 'Step 2 of 2 · Choose a time';
      calendar.src = calendar.dataset.src;
      if (jump) jump.textContent = 'Schedule a 10-minute consultation';
      document.getElementById('consultation-title')?.focus({ preventScroll: true });
      root.scrollIntoView({ block: 'start' });
    } catch (error) {
      const message = error.name === 'AbortError' ? 'Saving is taking longer than expected.' : error.message || 'We couldn’t confirm your details were saved.';
      status.textContent = /try again/i.test(message) ? message : message + ' Please click Next to try again.';
      status.dataset.state = 'error';
    } finally {
      clearTimeout(timeout); busy = false; next.disabled = false; next.textContent = 'Next';
    }
  });
})();
