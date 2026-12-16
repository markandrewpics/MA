// Runs before the form is parsed so its parent URL has the headline the visitor saw.
(() => {
  const offer = document.querySelector('.hero-offer');
  const url = new URL(location.href);
  const check = url.searchParams.has('mab_tracking_test');
  const end = Date.parse('2026-12-23T00:00:00-08:00');
  if (!offer || (!check && Date.now() >= end)) return;

  const valid = value => value === 'invite' || value === 'waived';
  const marked = url.searchParams.get('fl_headline');
  const key = 'fl_headline_dec26';
  const privateVisit = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  let headline = 'waived';
  if (check) {
    // Review links must not change the browser's actual assignment.
    if (valid(marked)) headline = marked;
  } else if (!privateVisit) {
    // Share one non-identifying choice across both layouts and return visits.
    const read = () => document.cookie.split(/;\s*/).find(item => item.startsWith(key + '='))?.split('=')[1];
    try {
      const saved = read();
      headline = valid(saved) ? saved : Math.random() < 0.5 ? 'invite' : 'waived';
      if (!valid(saved)) {
        document.cookie = key + '=' + headline + '; expires=' + new Date(end).toUTCString() + '; path=/; SameSite=Lax; Secure';
        if (read() !== headline) return;
      }
      if (url.searchParams.has('fl_test') && (marked !== headline || url.searchParams.getAll('fl_headline').length !== 1)) {
        url.searchParams.set('fl_headline', headline);
        history.replaceState(history.state, '', url.href);
      }
    } catch {
      // Restricted browsers get the original offer outside the headline experiment.
      return;
    }
  } else {
    return;
  }
  if (headline === 'invite') {
    offer.querySelector('span').textContent = 'Be part of our';
    offer.querySelector('b').textContent = 'Content Day!';
  }
  offer.dataset.headline = headline;
})();
