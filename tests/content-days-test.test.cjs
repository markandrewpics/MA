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
