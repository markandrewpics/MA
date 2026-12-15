'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync, existsSync} = require('node:fs');
const {join} = require('node:path');
const site = join(__dirname, '..');
const preview = name => readFileSync(join(site, 'content-days-test', name), 'utf8');
const html = preview('index.html');
const script = preview('landing.js');

test('the First Look test page is unlisted and keeps all answers in the browser', () => {
  assert.match(html, /name="robots" content="noindex,nofollow"/);
  assert.match(html, /http-equiv="Content-Security-Policy"[^>]*form-action 'none'[^>]*connect-src 'none'/);
  assert.match(html, /Test preview · Use sample details/);
  assert.match(html, /Nothing was sent or saved/);
  assert.match(script, /form\.addEventListener\('submit', e => \{\s*e\.preventDefault\(\)/);
  assert.match(script, /form\.reset\(\)/);
  assert.doesNotMatch(html+script, /<iframe|engagement\.js|<form[^>]+action=|\/api\/|fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|document\.cookie|disruptormarketing/i);
  assert.deepEqual([...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m=>m[1]), ['/content-days-test/landing.js']);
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
    ['3','Step 03 Your same-day Reveal'], ['4','Step 04 Your Album']
  ]);
  const scenes = [...html.matchAll(/<article class="scene" data-step="(\d)"[^>]*>([\s\S]*?)<\/article>/g)];
  assert.deepEqual(scenes.map(([,step])=>step), ['1','2','2','2','2','2','2','3','4']);
  assert.match(scenes[6][2], /From the studio to a finished photograph/);
  assert.match(scenes[7][2], /Seeing the photographs for the first time/);
});

test('the confidence quote, floral portrait and $499 offer lead straight into How it works', () => {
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
  assert.match(offer,/Apply Now<\/a>\s*<p class="terms-note">A \$99 deposit/);
  assert.match(offer,/purchased separately\.<\/span><\/p>\s*<p class="artist-note">Hair and makeup can be arranged with one of our incredible artists\.<\/p>/);
  const order = [
    '</video>', 'id="what-to-expect"', 'show up confident,', 'you just have to <span>show up.',
    'floral-backdrop', '<span>What</span> <em>to Expect</em>', 'Your $499 session <em>is on us</em>',
    'class="terms-note"', 'class="artist-note"', 'id="how-title"'
  ].map(text=>html.lastIndexOf(text));
  assert.ok(order.every((n,i)=>n>=0 && (i===0 || n>order[i-1])));
});
