'use strict';
(() => {
 const form = document.getElementById('application-form');
 const status = document.getElementById('form-status');
 const submit = form.querySelector('[type="submit"]');
 const success = document.getElementById('application-success');
 const captureId = crypto.randomUUID();
 const concerns = [...form.querySelectorAll('[name="concerns"]')];
 const checkConcerns = () => concerns[0].setCustomValidity(concerns.some(el => el.checked) ? '' : 'Please select at least one option, including “Something else — or none of these.”');
 concerns.forEach(el => el.addEventListener('change', checkConcerns));
 const date = form.elements.birthday;
 const adultDate = new Date(); adultDate.setFullYear(adultDate.getFullYear() - 18);
 date.max = `${adultDate.getFullYear()}-${String(adultDate.getMonth()+1).padStart(2,'0')}-${String(adultDate.getDate()).padStart(2,'0')}`;
 form.addEventListener('submit', async event => {
  event.preventDefault(); checkConcerns();
  if (!form.reportValidity()) return;
  submit.disabled = true; submit.textContent = 'Saving your application…'; status.textContent = '';
  const data = new FormData(form);
  const payload = Object.fromEntries(data);
  payload.concerns = data.getAll('concerns');
  ['adult','agreement','contactConsent'].forEach(k => payload[k] = data.has(k));
  payload.captureId = captureId;
  try {
   const controller = new AbortController();
   const timeout = setTimeout(() => controller.abort(), 55000);
   let response;
   try { response = await fetch('/api/content-days', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal}); }
   finally { clearTimeout(timeout); }
   const result = await response.json().catch(() => ({error:'We couldn’t confirm your application was saved. Please try again in a moment.'}));
   if (!response.ok || result.ok !== true || result.saved !== 'application') throw new Error(result.error || 'We couldn’t confirm your application was saved. Please try again.');
   form.hidden = true; success.hidden = false; success.focus(); success.scrollIntoView({behavior:'smooth',block:'center'});
  } catch (error) {
   status.textContent = error.name === 'AbortError' ? 'The connection took too long. Your answers are still here. Please try submitting again.' : (error.message === 'Failed to fetch' ? 'We couldn’t connect. Check your connection and try again; your answers are still here.' : error.message);
   status.setAttribute('role','alert');
   submit.disabled = false; submit.textContent = 'Submit application';
  }
 });
 document.querySelectorAll('video').forEach(video => {
  video.addEventListener('play', () => document.querySelectorAll('video').forEach(other => { if (other !== video) other.pause(); }));
 });
})();
