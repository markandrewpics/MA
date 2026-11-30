/* Each Next waits for a verified GoHighLevel save. No timers, clicks or query
 * flags count as a saved answer. Contact details stay out of the page URL. */
(() => {
  const root = document.getElementById('lead-capture');
  const form = document.getElementById('consultation-details');
  const emailPanel = document.getElementById('email-step');
  const namePanel = document.getElementById('name-step');
  const email = document.getElementById('consultation-email');
  const firstName = document.getElementById('consultation-first-name');
  const progress = document.getElementById('funnel-progress');
  const status = document.getElementById('save-status');
  const next = document.getElementById('funnel-next');
  const calendarStep = document.getElementById('consultation-step');
  const calendar = document.getElementById('mab-consultation-calendar');
  const jump = document.getElementById('campaign-next-step');
  if (!root || !form || !email || !firstName || !calendar?.dataset.src) return;
  let step = 'email', session = '', busy = false;
  const campaign = root.dataset.campaign;
  function showError(message) {
    status.textContent = message;
    status.dataset.state = 'error';
  }
  function openCalendar() {
    form.hidden = true;
    calendarStep.hidden = false;
    progress.textContent = 'Step 3 of 3 · Choose a time';
    calendar.src = calendar.dataset.src;
    if (jump) jump.textContent = 'Schedule a 10-minute consultation';
    document.getElementById('consultation-title')?.focus({ preventScroll: true });
    root.scrollIntoView({ block: 'start' });
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    const input = step === 'email' ? email : firstName;
    if (!input.reportValidity()) return;
    busy = true; next.disabled = true; next.textContent = 'Saving…';
    status.textContent = 'Saving your answer…'; status.dataset.state = 'saving';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 55000);
    try {
      const response = await fetch('/api/consultation-funnel', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', signal: controller.signal,
        body: JSON.stringify({ step, campaign, ...(step === 'email' ? { email: email.value } : { session, firstName: firstName.value }), website: document.getElementById('consultation-website')?.value || '' }),
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) throw new Error(result.error || 'We couldn’t confirm your answer was saved. Please click Next to try again.');
      if (step === 'email') {
        if (result.saved !== 'email' || typeof result.session !== 'string' || !result.session) throw new Error('We couldn’t confirm your email was saved. Please click Next to try again.');
        session = result.session; step = 'name'; emailPanel.hidden = true; namePanel.hidden = false;
        email.disabled = true; firstName.disabled = false;
        progress.textContent = 'Step 2 of 3 · Your first name';
        status.textContent = 'Your email is saved.'; status.dataset.state = 'saved';
        firstName.focus({ preventScroll: true }); root.scrollIntoView({ block: 'start' });
      } else {
        if (result.saved !== 'firstName' || !calendar.dataset.src.endsWith('/' + result.calendar)) throw new Error('We couldn’t confirm your name was saved. Please click Next to try again.');
        status.textContent = 'Your details are saved.'; status.dataset.state = 'saved';
        openCalendar();
      }
    } catch (error) {
      const message = error.name === 'AbortError' ? 'Saving is taking longer than expected.' : error.message || 'We couldn’t confirm your answer was saved.';
      showError(/try again/i.test(message) ? message : message + ' Please click Next to try again.');
    } finally {
      clearTimeout(timeout); busy = false; next.disabled = false; next.textContent = 'Next';
    }
  });
})();
