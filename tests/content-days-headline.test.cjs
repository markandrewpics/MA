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

test('casting call uses a separate paid destination and uses its own quiz and keeps the shared videos', () => {
  for (const dir of ['content-days','content-days-2']) {
    const original = readFileSync(dir + '/index.html','utf8');
    const html = readFileSync(dir + '/casting-call/index.html','utf8');
    const top = html.slice(0,html.indexOf('</section>'));
    assert.doesNotMatch(top, /price|pricing|\$[0-9]|chalk-x/i);
    assert.match(top, /data-headline="casting"><span>Michiana Boudoir<\/span> <b>Casting Call<\/b>/);
    assert.equal(top.match(/<li>/g).length,4);
    assert.match(top, /Professional wardrobe styling.*Full pose coaching.*Same-day viewing.*own personal glam squad/s);
    assert.match(top, /Limited to 5 Women/);
    assert.deepEqual(html.match(/<video[^>]*>/g),original.match(/<video[^>]*>/g));
    assert.match(html, /data-form-id="1KJC3LgtTtFisib5aaY9"/);
    assert.doesNotMatch(original, /1KJC3LgtTtFisib5aaY9|casting-call\/quiz/);
    assert.doesNotMatch(html, /jT2zQKCHCvFvNbdhFY3U|\$499|Only \$99|Regularly|Apply Now/i);
    assert.match(html, /We’re looking for <em>5 women<\/em>/);
    assert.match(html, /selected and choose to book your photo shoot, a \$99 deposit secures your spot/);
    assert.match(html, /After the photo shoot, you can choose a refund of your deposit or use it toward your purchase/);
    assert.match(html, /Images are purchased separately after the photo shoot/);
    assert.doesNotMatch(html, /aria-label="Close quiz"/);
    assert.match(html,/you can get the \$99 refunded or put it toward any images/);
    assert.doesNotMatch(html,/goes toward any images you purchase/);
    assert.equal(html.match(/<a class="button[^"]*"[^>]*href="#apply"[^>]*><span>I’m Interested!<\/span>/g).length,6);
    assert.match(top,/Limited to 5 Women[\s\S]+aria-describedby="interest-note"[\s\S]+id="interest-note">Answer a few quick questions so we can get to know you\. No commitment required\./);
    assert.doesNotMatch(html.replace(/<[^>]+>/g,''), /\bquiz\b|eligib/i);
    assert.match(html,/<dialog id="apply" aria-label="Let’s get to know you"/);
    assert.match(html, /<dialog id="apply"[^>]+data-clarity-mask="true"/);
    const url = 'https://www.markandrewboudoir.com/'+dir+'/casting-call/';
    assert.equal(visit(url).href,url);
    const paid = url + '?fl_test=dec26_casting_' + (dir.endsWith('-2') ? 'scroll' : 'animated') + '_a1&utm_source=ig';
    assert.equal(visit(paid + '&fl_headline=invite').href,paid+'&fl_headline=casting');
    assert.equal(visit(paid, { doNotTrack:'1' }).href,paid);
  }
});

test('casting quiz is limited to its own form and the CTA rotates with reduced-motion support', () => {
  const js = readFileSync('content-days/casting-call/quiz.js','utf8');
  for (const path of ['/widget/form/jT2zQKCHCvFvNbdhFY3U','/content-days/','/content-days-2/']) {
    runInNewContext(js, {location:{pathname:path}});
  }
  assert.doesNotMatch(js,/localStorage|sessionStorage|XMLHttpRequest|\.checked\s*=[^=]|fl-back|← Back/);
  assert.equal(js.match(/fetch\(/g).length,1);
  assert.match(js,/fetch\(host\+'\/api\/casting-intake'/);
  assert.match(js,/firstName:nameInput.value.trim\(\),email:emailInput.value.trim\(\),preference:preference\(\)/);
  assert.match(js,/GrSqRX2Aa3JbXHOlAiJ0/);
  assert.match(js,/NNeTeDiHRjUDCxyCoFJS/);
  for (const age of ['18–24','25–29','30–55','56–64','65+']) assert.ok(js.includes("'"+age+"':["));
  assert.match(js, /'Let’s get to know you'/);
  assert.match(js, /label\.textContent = 'Submit My Entry'/);
  assert.doesNotMatch(js, /Eligibility quiz|Quiz complete|Close quiz|finish the quiz|Quiz progress/i);
  const css = readFileSync('content-days/casting-call/style.css','utf8');
  assert.match(css, /prefers-reduced-motion:no-preference[\s\S]*casting-nudge 5s ease-in-out 5s infinite/);
  assert.match(css, /@keyframes casting-nudge[\s\S]*rotate:-[\d.]+deg[\s\S]+rotate:[\d.]+deg/);
});

test('the casting entry asks for a native written answer after the contact step and keeps partial saves separate', () => {
  const js = readFileSync('content-days/casting-call/quiz.js','utf8');
  assert.match(js, /row\('HR6YITBtRUKmr725QMii'\)/);
  assert.match(js, /story\?\.querySelector\('textarea'\)/);
  assert.match(js, /\{mode:'details'\}, .*storyStep.*questions\.slice\(3\)/);
  assert.match(js, /Tell us a little about yourself\./);
  assert.match(js, /What makes you want to book a boudoir photo shoot\?/);
  assert.match(js, /storyInput\.value\.trim\(\)/);
  assert.match(js, /if \(checkStory\(\)\) show\(step\+1\)/);
  assert.match(js, /function verifyAnswers\(\) \{\s*if \(!checkStory\(\)\) return false/);
  assert.doesNotMatch(js.match(/const contactPayload=[^;]+/)[0], /story|textarea/);
});

test('the casting quiz draws distinct gold symbols for the six saved shapes and leaves unsure as text', () => {
  const js = readFileSync('content-days/casting-call/quiz.js','utf8');
  assert.match(js,/if \(q===figure\) illustrateFigure\(option,input\.value\)/);
  const drawing = js.slice(js.indexOf('const outlines ='), js.indexOf('function start()'));
  const illustrate = runInNewContext(drawing + '\nillustrateFigure');
  const icons = new Set();
  for (const value of ['Rectangle','Pear','Inverted triangle','Triangle','Hourglass','Diamond']) {
    const button = {innerHTML:value, setAttribute(key, label) { this[key] = label; }};
    illustrate(button,value);
    assert.ok(button['aria-label'].startsWith(value+' — '));
    assert.match(button.innerHTML,/^<svg [^>]*aria-hidden="true".*<path .*<\/svg>$/);
    assert.equal(button.innerHTML.replace(/<[^>]+>/g,''),'');
    const id = 'fl-gold-' + value.replaceAll(' ', '-');
    assert.ok(button.innerHTML.includes('<linearGradient id="' + id + '"'));
    assert.ok(button.innerHTML.includes('stroke="url(#' + id + ') #f6cd62"'));
    const paths = [...button.innerHTML.matchAll(/<path d="([^"]+)"/g)].map(match => match[1]);
    assert.equal(paths.length,2);
    icons.add(paths.join(' '));
  }
  assert.equal(icons.size,6);
  const unsure = {innerHTML:'I’m not sure'};
  illustrate(unsure,unsure.innerHTML);
  assert.equal(unsure.innerHTML,'I’m not sure');
});

test('casting links start on the landing page even with #apply, while original applications keep direct links', () => {
  const launcher = readFileSync('content-days/application.js','utf8');
  for (const casting of [true, false]) {
    const url = new URL(paid.replace('/content-days/', casting ? '/content-days/casting-call/' : '/content-days/'));
    const events = {};
    const link = { setAttribute() {}, addEventListener(type, fn) { events[type] = fn; } };
    const dialog = {
      querySelector(key) {
        if (key === 'iframe') return {src: 'https://example.com/form'};
        if (key === '.quiz-exit') return casting ? {} : null;
        return {addEventListener() {}};
      },
      addEventListener() {},
      open: false,
      showModal() { this.open = true; }
    };
    runInNewContext(launcher, {
      URL, location: url, setTimeout() {},
      history: { replaceState(_state, _title, path) { url.href = new URL(path, url).href; } },
      window: { addEventListener(type, fn) { events[type] = fn; } },
      document: {
        getElementById: () => dialog, querySelector: () => link,
        querySelectorAll: key => key === 'video' ? [] : [link]
      }
    });
    assert.equal(dialog.open, !casting);
    if (casting) {
      assert.equal(url.hash, '');
      assert.equal(url.search, new URL(paid).search);
      url.hash = '#apply';
      events.hashchange();
      assert.equal(dialog.open, false);
      events.click({preventDefault() {}});
      assert.equal(dialog.open, true);
    }
  }
});
