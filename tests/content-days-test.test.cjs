'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync, existsSync} = require('node:fs');
const {join} = require('node:path');
const site = join(__dirname, '..');
const preview = name => readFileSync(join(site, 'content-days-test', name), 'utf8');
const html = preview('index.html');
const application = preview('application.js');
const script = preview('landing.js') + application;
const simple = name => readFileSync(join(site, 'content-days-simple', name), 'utf8');
const plain = simple('index.html');

test('the First Look test page is unlisted and keeps all answers in the browser', () => {
  assert.match(html, /name="robots" content="noindex,nofollow"/);
  assert.match(html, /http-equiv="Content-Security-Policy"[^>]*form-action 'none'[^>]*connect-src 'none'/);
  assert.match(html, /Test preview · Use sample details/);
  assert.match(html, /Nothing was sent or saved/);
  assert.match(script, /form\.addEventListener\('submit', e => \{\s*e\.preventDefault\(\)/);
  assert.match(script, /form\.reset\(\)/);
  assert.doesNotMatch(html+script, /<iframe|engagement\.js|<form[^>]+action=|\/api\/|fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|document\.cookie|disruptormarketing/i);
  assert.deepEqual([...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m=>m[1]), ['/content-days-test/landing.js','/content-days-test/application.js']);
});

test('the preview has the six-step application and nine inline reels with site assets', () => {
  assert.match(html, /<progress value="1" max="6"/);
  assert.match(html, /href="\/content-days-test\/landing.css"/);
  assert.equal((html.match(/<video muted playsinline loop/g)||[]).length,9);
  assert.doesNotMatch(html, /<video[^>]+controls|file:|\/Users\//);
  for (const [,url] of html.matchAll(/(?:src|srcset|href)="([^"#][^"]*)"/g)) {
    if (url === 'data:,') continue;
    assert.match(url, /^\/(?!\/)/);
    assert.ok(existsSync(join(site,url)),url);
  }
});

test('the nine reels share four headings, with six clips in The Photoshoot', () => {
  const titles = [...html.matchAll(/<h2 class="stage-heading" id="step-(\d)">(.+?)<\/h2>/g)];
  assert.deepEqual(titles.map(([,id,heading])=>[id,heading.replace(/<[^>]+>/g,' ').trim().replace(/\s+/g,' ')]), [
    ['1','Step 01 Planning the Photoshoot'], ['2','Step 02 The Photoshoot'],
    ['3','Step 03 Your same-day Reveal'], ['4','Step 04 · Optional Your Album']
  ]);
  const scenes = [...html.matchAll(/<article class="scene" data-step="(\d)"[^>]*>([\s\S]*?)<\/article>/g)];
  assert.deepEqual(scenes.map(([,step])=>step), ['1','2','2','2','2','2','2','3','4']);
  assert.match(scenes[6][2], /From the studio to a finished photograph/);
  assert.match(scenes[7][2], /Seeing the photographs for the first time/);
});

test('the confidence quote, floral portrait and $499 offer lead straight into applicant selection', () => {
  const hero = html.match(/<ul class="hero-list">([\s\S]*?)<\/ul>/)[1];
  assert.match(hero, /See the pictures we created that day\./);
  assert.match(html, /<p>See the artwork we created, same day of the photo shoot<\/p>/);
  assert.doesNotMatch(html, /see(?:ing)? your (?:edited )?(?:pictures|photos|photographs)|your same-day image reveal/i);
  assert.doesNotMatch(hero, /deposit/i);
  assert.match(html, /class="deposit-fine">A \$99 deposit holds your date/);
  assert.doesNotMatch(html, /Picture yourself here|Be (a )?part of the story|have to arrive knowing/i);
  assert.match(html, /href="#what-to-expect" class="skip-stage"/);
  assert.doesNotMatch(html, /your-turn|application-gallery|Your Turn|You bring yourself/i);
  const quote=html.match(/<div class="confidence">\s*<p>(.*?)<\/p>/)[1];
  assert.equal(quote.replace(/<[^>]+>/g,''), 'You don’t have to show up confident, you just have to show up.');
  assert.match(quote, /<span>You don’t have to<\/span> <span>show up confident,<\/span>/);
  const offer=html.slice(html.indexOf('<div class="offer">'),html.indexOf('<section class="how"'));
  assert.doesNotMatch(offer,/laughing between poses|purchased separately/i);
  assert.match(offer,/Apply Now<\/a>\s*<p class="terms-note">A \$99 deposit secures your date and goes toward any images you purchase\.<\/p>\s*<p class="artist-note">Hair and makeup can be arranged with one of our incredible artists\.<\/p>\s*<\/div>/);
  const order = [
    '</video>', 'id="what-to-expect"', 'show up confident,', 'you just have to <span>show up.',
    'floral-backdrop', '<span>What</span> <em>to Expect</em>', 'Your $499 session <em>is on us</em>',
    'class="terms-note"', 'class="artist-note"', 'id="how-title"'
  ].map(text=>html.lastIndexOf(text));
  assert.ok(order.every((n,i)=>n>=0 && (i===0 || n>order[i-1])));
});

test('applicants can read how selection works and what the shoot includes', () => {
  const selection=html.match(/<section class="how"[^>]*>([\s\S]*?)<\/section>/)[1];
  const content=selection.replace(/<[^>]+>/g,'').trim().replace(/\s+/g,' ');
  assert.equal(content, "How We Are Selecting Applicants Tell us a little bit about yourself. There's no payment to apply. If your entry looks like a good fit, we'll let you know within 24 hours of your entry and arrange a phone consultation to go over all the details: collection pricing, your comfort level for behind the scenes, and available dates. If you decide to book, your $99 deposit will secure your date. You approve all images and footage before we share it. Apply Now");
  assert.doesNotMatch(selection,/red-lace-lingerie-kneeling/);
  assert.match(html, /id="included-title">Here's what's included <span>with your photo shoot\.<\/span><\/h2>\s*<div class="included-grid">/);
  assert.doesNotMatch(html, /How it works|The experience includes|what we’ll put together for you/i);
});

test('both test links use the same offer and application, with a shorter scroll-only walkthrough', () => {
  const beforeGuide = page => page.slice(page.indexOf('<body>'), page.indexOf('</dialog>'));
  const afterGuide = page => page.slice(page.indexOf('<section class="expect"'));
  assert.equal(beforeGuide(plain),beforeGuide(html));
  assert.equal(afterGuide(plain),afterGuide(html));
  const get = (page,pattern) => [...page.matchAll(pattern)].map(m=>m[1]);
  const headings = /class="(?:guide|step)-name">(.+?)<\/span>/g;
  assert.deepEqual(get(plain,headings),get(html,headings));
  // The first reel is planning. Keep Photoshoot clips 1, 3 and 6, then the reveal and album.
  const subset = [0,1,3,6,7,8];
  for (const pattern of [/src="([^"]+\.mp4)"/g, /class="(?:(?:clip|stage)-points|(?:stage-points )?album-copy)">(.+?)<\/(?:p|ul)>/g]) {
    const all = get(html,pattern);
    const scrollOnly = get(plain,pattern);
    assert.equal(all.length,9);
    assert.deepEqual(scrollOnly,subset.map(i=>all[i]));
  }
  assert.deepEqual(plain.split('<section class="guide-step"').slice(1).map(part=>(part.match(/<video /g)||[]).length),[1,3,1,1]);
  assert.deepEqual(get(plain,/<script src="([^"]+)"/g),['/content-days-simple/reels.js','/content-days-test/application.js']);
  assert.match(plain,/name="robots" content="noindex,nofollow"/);
  assert.match(plain,/form-action 'none'[^>]*connect-src 'none'/);
  assert.doesNotMatch(plain+simple('reels.js'), /<iframe|fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|document\.cookie|\/api\//i);
});

test('scroll-only preview plays muted clips individually and leaves scrolling to the browser', () => {
  assert.equal((plain.match(/<video muted playsinline loop controls preload="none" poster=/g)||[]).length,6);
  assert.doesNotMatch(plain, /<video[^>]*(?:autoplay|aria-hidden)|story-window|opening-ready|landing\.js/);
  const reels = simple('reels.js');
  assert.doesNotMatch(reels,/scrollTo|preventDefault|touchmove|setInterval/);
  assert.match(reels,/active\.pause\(\)/);
  assert.match(reels,/nearest\.play\(\)/);
  assert.match(reels,/video\.muted = !video\.muted/);
  assert.match(reels,/sound\.setAttribute\('aria-pressed'/);
  assert.match(simple('simple.css'),/\.sound-clip\[aria-pressed="true"\] \.slash\{display:none\}/);
  assert.match(simple('simple.css'),/scroll-behavior:auto/);
  for (const [,url] of plain.matchAll(/(?:src|srcset|poster|href)="([^"#][^"]*)"/g)) {
    if (url === 'data:,') continue;
    assert.match(url, /^\/(?!\/)/);
    assert.ok(existsSync(join(site,url)),url);
  }
});

test('both album sections describe an optional purchase from Portugal', () => {
  for (const page of [html, plain]) {
    assert.match(page,/id="step-4"><span class="step-number">Step 04 · Optional<\/span>/);
    const copy = page.match(/<p class="(?:stage-points )?album-copy">(.+?)<\/p>/)[1];
    assert.equal(copy.replace(/<[^>]+>/g,''), "Love your pictures? There's no better way to hold on to these than in one of our handcrafted albums from Portugal.");
    assert.doesNotMatch(page,/Your favorite portraits|A gift for you or someone special|Albums are sold separately/i);
  }
});

test('both previews describe the reveal and let the applicant choose what can be shared', () => {
  for (const page of [html,plain]) {
    const reveal = page.slice(page.indexOf('Seeing the photographs for the first time')).split('</ul>')[0];
    assert.deepEqual([...reveal.matchAll(/<span>([^<]+)<\/span>/g)].map(m=>m[1]),[
      'Choose the images you love',
      'Explore albums, explore images to purchase from the photo shoot.',
      "Select content you're comfortable with us sharing."
    ]);
    assert.doesNotMatch(page,/A private viewing with Mark|Images purchased separately|Explore albums and wall art/i);
  }
  const css = preview('landing.css');
  assert.match(css,/\.confidence strong\{[^}]*'Great Vibes'/);
  assert.match(css,/\.selection-copy\{[^}]*text-align:center/);
});

test('scroll-only reels keep a matching cover through buffering and resume', () => {
  const sources = [...plain.matchAll(/poster="([^"]+)" src="([^"]+)\.mp4"/g)];
  assert.equal(sources.length, 6);
  for (const [, poster, video] of sources) {
    assert.equal(poster, '/content-days-simple/posters/' + video.split('/').pop() + '.jpg');
  }
  const reels = simple('reels.js');
  assert.match(reels, /video\.requestVideoFrameCallback\(painted\)/);
  assert.match(reels, /video\.addEventListener\('pause', holdFrame\)/);
  assert.match(reels, /current === generation && !video\.paused/);
  assert.doesNotMatch(reels, /\.load\(\)|\.currentTime\s*=/);
  assert.match(simple('simple.css'), /\.clip-still\{[^}]*pointer-events:none/);
});
