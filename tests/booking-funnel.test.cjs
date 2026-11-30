const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

const campaigns = {
  'american-beauty': ['V7fwKzAQyCf5giAi4exC', 'KIyfGdgoHpYfmvouiUQ8'],
  '50-off-boudoir': ['kRizNJEFMv6tPk1s77tn', 'ZrkvHT5lRBPoZ3OMO5tz'],
  'birthday-boudoir': ['MyIZG6LA6nGT7HxLs0Jm', 'HP7YoaC2rei54IMy7utb'],
};
const script = readFileSync('american-beauty/booking-funnel.js', 'utf8');

test('all campaigns capture with distinct native GHL forms before loading their unchanged calendars', () => {
  for (const [slug, [form, calendar]] of Object.entries(campaigns)) {
    const html = readFileSync(`${slug}/index.html`, 'utf8');
    assert.ok(html.includes(`src="https://link.disruptormarketing.io/widget/form/${form}"`));
    assert.match(html, /id="consultation-step"[^>]+hidden/);
    assert.ok(html.includes(`data-src="https://api.leadconnectorhq.com/widget/booking/${calendar}"`));
    assert.doesNotMatch(html, /\ssrc="https:\/\/api\.leadconnectorhq\.com\/widget\/booking\//);
    assert.match(html, /Schedule a 10-minute consultation/);
    assert.match(html, /A no-hassle call to answer your questions before you decide whether to book a session\./);
    assert.doesNotMatch(html, /Start planning your photo\s*shoot/i);
    assert.match(html, /If your details do not save, please retry/);
  }
});

function render(search, calendarUrl, missingCalendar = false) {
  const nodes = {
    'lead-capture': { hidden: false },
    'consultation-step': { hidden: true, scrollIntoView() { this.scrolled = true; } },
    'mab-consultation-calendar': { dataset: { src: calendarUrl } },
    'campaign-next-step': { href: '#lead-capture', textContent: 'See available times' },
    'consultation-title': { focus() { this.focused = true; } },
  };
  if (missingCalendar) delete nodes['mab-consultation-calendar'];
  runInNewContext(script, {
    window: { location: { search, hash: '#booking-calendar' } },
    document: { readyState: 'complete', getElementById: id => nodes[id] },
    URLSearchParams,
  });
  return nodes;
}

test('calendar stays unloaded on first visit, failed-save return and unrelated query flags', () => {
  for (const query of ['', '?error=save_failed', '?consultation=0', '?submitted=true']) {
    const nodes = render(query, 'https://example.test/calendar');
    assert.equal(nodes['consultation-step'].hidden, true);
    assert.equal(nodes['lead-capture'].hidden, false);
    assert.equal(nodes['mab-consultation-calendar'].src, undefined);
  }
});

test('native success-return state opens only the campaign calendar configured by the page', () => {
  for (const [, calendar] of Object.values(campaigns)) {
    const url = `https://api.leadconnectorhq.com/widget/booking/${calendar}`;
    const nodes = render('?consultation=1&calendar=untrusted', url);
    assert.equal(nodes['mab-consultation-calendar'].src, url);
    assert.equal(nodes['consultation-step'].hidden, false);
    assert.equal(nodes['lead-capture'].hidden, true);
    assert.equal(nodes['campaign-next-step'].href, '#booking-calendar');
    assert.equal(nodes['consultation-title'].focused, true);
    assert.equal(nodes['consultation-step'].scrolled, true);
  }
});

test('missing calendar leaves the form available rather than a blank success state', () => {
  const nodes = render('?consultation=1', '', true);
  assert.equal(nodes['lead-capture'].hidden, false);
  assert.equal(nodes['consultation-step'].hidden, true);
});
