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

test('both invitations show the booking price above the limit and keep credit terms in the form', () => {
  for (const dir of ['content-days', 'content-days-2']) {
    const html = readFileSync(dir + '/index.html', 'utf8');
    const hero = html.match(/<section class="hero"[^>]*>([\s\S]*?)<\/section>/)[1];
    assert.match(hero, /class="hero-offer" data-headline="invite"><span>Be a Part of Our<\/span> <b>Content Day!<\/b><\/strong>\s*<a class="button hero-apply" href="#apply">Apply Now[\s\S]*?<\/a>\s*<p class="hero-pricing"/);
    const price = hero.match(/<p class="hero-pricing"[^>]*>[\s\S]*?<\/p>\s*<p class="hero-limit">Limited to 5 Women<\/p>/)[0];
    assert.match(price, /<s>\$499<svg class="chalk-x"[\s\S]*class="price-arrow"[\s\S]*<strong>\$99<\/strong> <span class="book-label">to book<\/span>/);
    assert.equal((hero.match(/href="#apply"/g) || []).length, 1);
    assert.match(hero, /<p class="hero-intro">Exclusive pricing in exchange for us filming behind-the-scenes content\.<\/p>/);
    assert.match(hero, /<li>See your edited pictures same day<\/li>/);
    assert.doesNotMatch(hero, /Michiana|deposit/i);
    assert.doesNotMatch(html, /credit|goes toward|returned as|money back/i);
    assert.match(html, /<p>Only \$99 to book your shoot<\/p>/);
    const faq = html.slice(html.indexOf('What’s included, and what do I pay for?')).split('</details>')[0];
    assert.match(faq, /no charge to apply.*\$99 instead of the usual \$499 to book your shoot.*Images and products are sold separately/);
    assert.doesNotMatch(html, /waiv|on us|we cover|complimentary|free (session|shoot)|deposit/i);
    assert.match(html, /If you decide to book, it’s \$99 to secure your date/);
    assert.match(html, /Choose your favorites to purchase for yourself or as a gift/);
    assert.match(html, /<script src="\/content-days\/headline\.js\?v=invite"><\/script>[\s\S]+<iframe /);
    assert.match(html, /id="session-offer">Regularly <s>\$499<\/s> <em>\$99 to book<\/em>/);
    assert.match(html, /class="terms-note">Only \$99 to book your shoot\./);
    assert.match(html, /You get[\s\S]+Book your shoot for \$99 instead of the usual \$499/);
  }
});

test('the chalk cross waits 1.5 seconds, draws two strokes and respects both motion opt-outs', () => {
  const shared = readFileSync('content-days/style.css','utf8');
  const simple = readFileSync('content-days-2/style.css','utf8');
  assert.match(shared, /@media\(prefers-reduced-motion:no-preference\)\{\s*\.hero-pricing \.chalk-x path\{[^}]*animation:draw-chalk [^}]* 1\.5s backwards/);
  assert.match(shared, /\.chalk-x g\+g path\{animation-delay:1\.84s/);
  assert.match(simple, /\*,\*::before,\*::after\{animation:none!important/);
  assert.match(readFileSync('content-days/landing.js','utf8'), /hero\.querySelector\('\.hero-pricing'\)/);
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
