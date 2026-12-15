'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const archived = readFileSync(join(__dirname, '../content-days-2/index.html'), 'utf8');

test('the original page has its own assets and keeps the December 13 section order', () => {
 assert.match(archived, /href="\/content-days-2\/style.css"/);
 assert.match(archived, /src="\/content-days-2\/application.js"/);
 assert.match(archived, /<a class="hero-logo" href="\/"/);
 assert.match(archived, /The<br>First<br>Look<\/span><em>Sessions/);
 assert.match(archived, /href="#apply">Okay, I’m interested/);
 assert.equal((archived.match(/<video\b/g) || []).length,9);
 assert.equal((archived.match(/id="apply"/g) || []).length,1);
 assert.deepEqual([...archived.matchAll(/<section class="([^ "]+)/g)].map(m=>m[1]),
  ['hero','bts','imagine','offer','how','included','application','faq','testimonials','about','about']);
});

test('the review link cannot submit a lead and stays separate from campaign tracking', () => {
 assert.match(archived, /name="robots" content="noindex/);
 assert.doesNotMatch(archived, /<form\b|<iframe\b|engagement\.js|native-steps|form_embed|type="submit"|disruptormarketing/i);
 assert.match(archived, /<fieldset class="original-form" disabled/);
 assert.match(archived, /Birthday \(optional\)/);
 assert.match(archived, /<button type="button" disabled>Submit application/);
 assert.equal((archived.match(/<script\b/g) || []).length,1);
});
