/* GHL owns contact persistence and redirects here only after a successful save.
 * Never infer a successful submission from a click, iframe load or timer.
 * The query also lets a returning visitor reopen their calendar without
 * storing personal details in this page, localStorage or analytics.
 */
(() => {
  if (new URLSearchParams(window.location.search).get('consultation') !== '1') return;
  const lead = document.getElementById('lead-capture');
  const step = document.getElementById('consultation-step');
  const calendar = document.getElementById('mab-consultation-calendar');
  const jump = document.getElementById('campaign-next-step');
  if (!lead || !step || !calendar?.dataset.src) return;
  calendar.src = calendar.dataset.src;
  lead.hidden = true;
  step.hidden = false;
  if (jump) {
    jump.href = '#booking-calendar';
    jump.textContent = 'Schedule a 10-minute consultation';
  }
  if (window.location.hash === '#booking-calendar') {
    const showStep = () => {
      document.getElementById('consultation-title')?.focus({ preventScroll: true });
      step.scrollIntoView({ block: 'start' });
    };
    // Portraits above the calendar can change the layout while loading.
    if (document.readyState === 'complete') showStep();
    else window.addEventListener('load', showStep, { once: true });
  }
})();
