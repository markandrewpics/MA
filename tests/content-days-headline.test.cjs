const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

const source = readFileSync('content-days/headline.js', 'utf8');
const paid = 'https://www.markandrewboudoir.com/content-days/?fl_test=dec26_animated_a1&utm_source=ig&fbclid=example#apply';
function visit(href, privacy = {}, blocked = false) {
  const location = { href };
  // No DOM or storage access is required, even on a return visit.
  runInNewContext(source, {
    location, URL, navigator: privacy,
    history: { replaceState: (_state, _title, url) => {
      if (blocked) throw Error('History unavailable');
      location.href = url;
    } },
  });
  return new URL(location.href);
}

test('both pages serve the invitation before scripts run and keep pricing in the offer', () => {
  for (const dir of ['content-days', 'content-days-2']) {
    const html = readFileSync(dir + '/index.html', 'utf8');
    const hero = html.match(/<section class="hero"[^>]*>([\s\S]*?)<\/section>/)[1];
    assert.match(hero, /class="hero-offer" data-headline="invite"><span>Be a Part of Our<\/span> <b>Content Day!<\/b><\/strong>\s*<p class="hero-limit">Limited to 5 Women<\/p>/);
    assert.match(hero, /<li>See your edited pictures same day<\/li>[\s\S]*class="button hero-apply" href="#apply">Apply Now/);
    assert.doesNotMatch(hero, /Michiana|deposit|\$99|\$499/i);
    assert.match(html, /<script src="\/content-days\/headline\.js\?v=invite"><\/script>[\s\S]+<iframe /);
    assert.match(html, /id="session-offer">Your \$499 session fee <em>is on us<\/em>/);
    assert.match(html, /class="terms-note">A \$99 deposit secures your date/);
    assert.match(html, /You get[\s\S]+We cover the full \$499 cost of your session/);
  }
});

test('both paid layouts always attribute the invitation and preserve ad parameters and deep links', () => {
  for (const original of [paid, paid.replace('content-days/', 'content-days-2/').replace('animated', 'scroll')]) {
    for (const extra of ['', '&fl_headline=waived', '&fl_headline=invite&fl_headline=waived']) {
      const result = visit(original.replace('#apply', extra + '#apply'));
      assert.deepEqual(result.searchParams.getAll('fl_headline'), ['invite']);
      result.searchParams.delete('fl_headline');
      assert.equal(result.href, original);
    }
  }
});

test('direct links stay clean and old preview links cannot restore price-first attribution', () => {
  const direct = 'https://www.markandrewboudoir.com/content-days-2/';
  assert.equal(visit(direct).href, direct);
  const preview = visit(direct + '?mab_tracking_test=headline&fl_headline=waived');
  assert.equal(preview.searchParams.get('fl_headline'), 'invite');
  assert.equal(preview.searchParams.get('mab_tracking_test'), 'headline');
});

test('privacy choices and restricted history still work', () => {
  for (const privacy of [{ globalPrivacyControl: true }, { doNotTrack: '1' }]) {
    assert.equal(visit(paid, privacy).href, paid);
    assert.equal(visit(paid.replace('#apply', '&fl_headline=waived#apply'), privacy).href, paid);
  }
  assert.equal(visit(paid, {}, true).href, paid);
});
