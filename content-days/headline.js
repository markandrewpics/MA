// Both layouts now show the invitation in HTML. Keep attribution in the
// parent URL accurate before the embedded application reads it.
(() => {
  const url = new URL(location.href);
  const headline = url.pathname.includes('/casting-call/') ? 'casting' : 'invite';
  const params = url.searchParams;
  const marked = params.getAll('fl_headline');
  const privateVisit = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  if (privateVisit) {
    if (!marked.length) return;
    params.delete('fl_headline');
  } else {
    if (!params.has('fl_test') && !marked.length) return;
    if (marked.length === 1 && marked[0] === headline) return;
    params.set('fl_headline', headline);
  }
  try {
    history.replaceState(history.state, '', url.href);
  } catch {
    // Restricted browsers can still display the invitation and form.
  }
})();
