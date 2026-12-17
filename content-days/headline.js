// Both layouts now show the invitation in HTML. Keep attribution in the
// parent URL accurate before the embedded application reads it.
(() => {
  const url = new URL(location.href);
  const params = url.searchParams;
  const marked = params.getAll('fl_headline');
  const privateVisit = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  if (privateVisit) {
    if (!marked.length) return;
    params.delete('fl_headline');
  } else {
    if (!params.has('fl_test') && !marked.length) return;
    if (marked.length === 1 && marked[0] === 'invite') return;
    params.set('fl_headline', 'invite');
  }
  try {
    history.replaceState(history.state, '', url.href);
  } catch {
    // Restricted browsers can still display the invitation and form.
  }
})();
