const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

const source = readFileSync('content-days/headline.js', 'utf8');
const paid = 'https://www.markandrewboudoir.com/content-days/?fl_test=dec26_animated_a1&utm_source=ig&fbclid=example#apply';
function visit({ href = paid, random = 0.1, cookie = '', privacy = {}, blocked = false, now = '2026-12-16T15:00:00Z' } = {}) {
  const parts = { span: { textContent: 'Your $499 session fee' }, b: { textContent: 'waived' } };
  const offer = { dataset: {}, querySelector: selector => parts[selector] };
  let write;
  const location = { href };
  runInNewContext(source, {
    location, URL, navigator: privacy, Math: { random: () => random },
    Date: class extends Date { static now() { return Date.parse(now); } },
    history: { replaceState: (_state, _title, url) => { location.href = url; } },
    document: {
      querySelector: selector => selector === '.hero-offer' ? offer : null,
      get cookie() { if (blocked) throw Error('Storage unavailable'); return cookie; },
      set cookie(value) { write = value; cookie = value.split(';')[0]; },
    },
  });
  return { variant: offer.dataset.headline, title: parts.span.textContent + ' ' + parts.b.textContent, url: new URL(location.href), cookie, write };
}

test('both layouts use the same five spots, headline assignment and form order', () => {
  for (const dir of ['content-days', 'content-days-2']) {
    const html = readFileSync(dir + '/index.html', 'utf8');
    assert.match(html, /Limited to 5 women in Michiana\./);
    assert.match(html, /Your \$499 session fee<\/span> <b>waived<\/b>[\s\S]+<script src="\/content-days\/headline.js"><\/script>[\s\S]+<iframe /);
    assert.match(html, /You get[\s\S]+We cover the full \$499 cost of your session/);
  }
});

test('the split preserves ad parameters and deep links, and follows the browser across layouts', () => {
  for (const [random, variant, title] of [[0.499, 'invite', 'Be part of our Content Day!'], [0.5, 'waived', 'Your $499 session fee waived']]) {
    const first = visit({ random });
    assert.equal(first.variant, variant);
    assert.equal(first.title, title);
    assert.equal(first.url.searchParams.get('fl_headline'), variant);
    first.url.searchParams.delete('fl_headline');
    assert.equal(first.url.href, paid);
    assert.match(first.write, /expires=Wed, 23 Dec 2026 08:00:00 GMT; path=\/; SameSite=Lax; Secure/);
    const next = visit({ random: random < 0.5 ? 0.9 : 0.1, cookie: 'other=1; ' + first.cookie,
      href: paid.replace('content-days/', 'content-days-2/').replace('animated', 'scroll').replace('#apply', '&fl_headline=invite&fl_headline=waived') });
    assert.equal(next.variant, variant);
    assert.equal(next.write, undefined);
    assert.deepEqual(next.url.searchParams.getAll('fl_headline'), [variant]);
  }
});

test('preview overrides are isolated and direct visits preserve the address', () => {
  const href = 'https://www.markandrewboudoir.com/content-days-2/';
  const preview = visit({ href: href + '?mab_tracking_test=headline&fl_headline=invite', cookie: 'fl_headline_dec26=waived' });
  assert.equal(preview.variant, 'invite');
  assert.equal(preview.write, undefined);
  assert.equal(visit({ href }).url.href, href);
  assert.equal(visit({ href: paid.replace('#apply', '&fl_headline=invite'), random: 0.8 }).variant, 'waived');
});

test('no enrollment on opt-out, blocked storage or after the experiment ends', () => {
  for (const opts of [{ privacy: { globalPrivacyControl: true } }, { privacy: { doNotTrack: '1' } }, { blocked: true }, { now: '2026-12-23T08:00:00Z' }]) {
    const page = visit(opts);
    assert.equal(page.title, 'Your $499 session fee waived');
    assert.equal(page.variant, undefined);
    assert.equal(page.write, undefined);
    assert.equal(page.url.href, paid);
  }
});
