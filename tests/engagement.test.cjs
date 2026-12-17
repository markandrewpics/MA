const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const source = readFileSync('american-beauty/engagement.js', 'utf8');

function visit({ hostname = 'www.markandrewboudoir.com', pathname = '/birthday-boudoir/', search = '', privacy = {}, clarity, nativeApplication = false } = {}) {
  const calls = [], scripts = [], observers = [], windowListeners = {}, timers = new Map();
  let timerId = 0;
  const nodes = Object.fromEntries(['studio-video', 'studio-video-play', 'studio-video-callout', 'consultation-details', 'campaign-next-step', 'save-status', 'consultation-step', 'mab-consultation-calendar'].map(id => [id, {
    listeners: {}, dataset: {}, hidden: true,
    addEventListener(event, fn) { (this.listeners[event] ||= []).push(fn); },
    fire(event) { for (const fn of this.listeners[event] || []) fn({}); },
    getAttribute(name) { return this[name] || null; },
  }]));
  nodes['studio-video'].duration = 100;
  let ranges = [];
  Object.defineProperty(nodes['studio-video'], 'played', { get: () => ({ length: ranges.length, start: i => ranges[i][0], end: i => ranges[i][1] }) });
  const window = { addEventListener(event, fn) { windowListeners[event] = fn; }, location: { hostname, pathname, search }, clarity: clarity || ((...args) => calls.push(args)) };
  const context = { window, navigator: privacy, URLSearchParams, setTimeout: fn => { timers.set(++timerId, fn); return timerId; }, clearTimeout: id => timers.delete(id),
    document: { getElementById: id => nativeApplication ? undefined : nodes[id], querySelectorAll: () => nativeApplication ? [] : [nodes['campaign-next-step']], createElement: () => ({}), head: { appendChild: node => scripts.push(node) } },
    MutationObserver: class { constructor(fn) { this.fn = fn; } observe(node) { observers.push({ node, fn: this.fn }); } },
  };
  const run = () => runInNewContext(source, context);
  run();
  return { calls, scripts, nodes, run, windowListeners, timers, watch: value => { ranges = value; },
    mutate: id => observers.filter(o => o.node === nodes[id]).forEach(o => o.fn()),
    events: () => calls.filter(c => c[0] === 'event').map(c => c[1]),
  };
}

test('tracker stays on authorized production pages and respects privacy signals', () => {
  for (const options of [{ hostname: 'localhost' }, { hostname: 'markandrew.ai' }, { pathname: '/client-call/' }, { pathname: '/' }, { privacy: { globalPrivacyControl: true } }, { privacy: { doNotTrack: '1' } }]) {
    const v = visit(options);
    assert.equal(v.scripts.length, 0);
    assert.equal(v.calls.length, 0);
  }
  for (const slug of ['birthday-boudoir', 'american-beauty', '50-off-boudoir']) {
    const v = visit({ pathname: `/${slug}/` });
    assert.equal(v.scripts.length, 1);
    assert.ok(v.calls.some(c => c[0] === 'set' && c[1] === 'campaign_page' && c[2] === slug));
    assert.match(readFileSync(`${slug}/index.html`, 'utf8'), /id="consultation-details"[^>]*data-clarity-mask="true"/);
  }
});

test('verification visits are labeled and startup preserves the project and visitor consent state', () => {
  const v = visit({ search: '?mab_tracking_test=1' });
  v.run();
  assert.equal(v.scripts.length, 1);
  assert.ok(!v.calls.some(c => c[0] === 'consent' || c[0] === 'consentv2'));
  assert.equal(v.events().filter(event => event === 'landing_page_view').length, 1);
  assert.ok(v.calls.some(c => c[0] === 'set' && c[1] === 'tracking_version' && c[2] === '2026-12-13'));
  assert.ok(v.calls.some(c => c[0] === 'set' && c[1] === 'traffic_type' && c[2] === 'verification'));
});

test('Content Days collects page heatmaps without treating the native application iframe as a lead', () => {
  for (const pathname of ['/content-days', '/content-days/', '/content-days/index.html', '/content-days-2', '/content-days-2/', '/content-days-2/index.html']) {
    const v = visit({ pathname, nativeApplication: true });
    v.run();
    assert.equal(v.scripts.length, 1);
    assert.equal(v.scripts[0].src, 'https://www.clarity.ms/tag/znrh63cw7y');
    assert.deepEqual(v.events(), ['landing_page_view']);
    assert.ok(v.calls.some(c => c[0] === 'set' && c[1] === 'campaign_page' && c[2] === 'content-days'));
    const variant = pathname.startsWith('/content-days-2') ? 'scroll-only' : 'animated';
    assert.ok(v.calls.some(c => c[0] === 'set' && c[1] === 'landing_variant' && c[2] === variant));
    for (const privacy of [{ globalPrivacyControl: true }, { doNotTrack: '1' }]) {
      assert.equal(visit({ pathname, nativeApplication: true, privacy }).scripts.length, 0);
    }
  }
  for (const pathname of ['/content-days/experience/', '/content-days/private', '/content-daysindex.html']) {
    assert.equal(visit({ pathname }).scripts.length, 0);
  }
});

test('video milestones count played ranges, not seeking or repeated plays', () => {
  const v = visit(), video = v.nodes['studio-video'];
  video.fire('playing'); video.fire('playing');
  video.currentTime = 100; video.ended = true;
  v.watch([[0, 8], [99, 100]]); video.fire('ended');
  assert.deepEqual(v.events(), ['landing_page_view', 'video_started', 'video_started']);
  video.ended = false;
  v.watch([[0, 26]]); video.fire('timeupdate'); video.fire('timeupdate');
  assert.equal(v.events().filter(x => x === 'video_watched_25').length, 1);
  v.watch([[0, 26], [50, 76]]); video.fire('timeupdate');
  assert.ok(v.events().includes('video_watched_50'));
  assert.ok(!v.events().includes('video_watched_75'));
  v.watch([[0, 100]]); video.ended = true; video.fire('ended');
  assert.ok(v.events().includes('video_watched_75'));
  assert.ok(v.events().includes('video_completed'));
});

test('a failed form attempt is distinct from a verified save or calendar display; no values are sent', () => {
  const v = visit(), form = v.nodes['consultation-details'], status = v.nodes['save-status'];
  form.value = 'PRIVATE-NAME PRIVATE-EMAIL';
  form.fire('input'); form.fire('invalid'); form.fire('submit');
  status.dataset.state = 'error'; status.textContent = 'PRIVATE-ERROR'; v.mutate('save-status');
  assert.ok(v.events().includes('form_save_error'));
  assert.ok(!v.events().includes('form_saved'));
  assert.ok(!v.events().includes('calendar_shown'));
  v.nodes['mab-consultation-calendar'].fire('load');
  assert.ok(!v.events().includes('calendar_frame_loaded'));
  status.dataset.state = 'saved'; v.mutate('save-status');
  v.nodes['consultation-step'].hidden = false; v.mutate('consultation-step');
  v.nodes['mab-consultation-calendar'].src = 'https://api.leadconnectorhq.com/widget/booking/example';
  v.nodes['mab-consultation-calendar'].fire('load');
  for (const event of ['form_saved', 'calendar_shown', 'calendar_frame_loaded']) assert.ok(v.events().includes(event));
  assert.doesNotMatch(JSON.stringify(v.calls), /PRIVATE|booking_confirmed|appointment_booked/);
});

test('a broken analytics provider cannot throw into form or video handling', () => {
  const v = visit({ clarity: () => { throw Error('Blocked'); } });
  assert.doesNotThrow(() => v.nodes['consultation-details'].fire('submit'));
  assert.doesNotThrow(() => { v.nodes['save-status'].dataset.state = 'saved'; v.mutate('save-status'); });
  assert.doesNotThrow(() => v.nodes['studio-video'].fire('playing'));
});


test('play clicks, requested playback, delayed starts and rejected play are distinct from actual playback', () => {
  const v = visit(), video = v.nodes['studio-video'];
  v.nodes['studio-video-play'].fire('click');
  video.fire('play'); video.paused = false; video.readyState = 1;
  for (const [id, fn] of [...v.timers]) { v.timers.delete(id); fn(); }
  assert.ok(v.events().includes('video_play_clicked'));
  assert.ok(v.events().includes('video_play_requested'));
  assert.ok(v.events().includes('video_start_delayed'));
  assert.ok(!v.events().includes('video_started'));
  video.fire('mab:video-play-failed');
  assert.ok(v.events().includes('video_play_failed'));
  video.fire('play'); video.fire('playing');
  assert.ok(v.events().includes('video_started'));
  assert.equal(v.timers.size,0);
});

test('restored pages can re-announce their view without changing consent or claiming video played', () => {
  const v = visit({search:'?mab_tracking_test=phone-check'});
  v.windowListeners.pageshow({persisted:false});
  assert.equal(v.events().filter(e=>e==='landing_page_view').length,1);
  v.windowListeners.pageshow({persisted:true});
  assert.equal(v.events().filter(e=>e==='landing_page_view').length,2);
  assert.ok(!v.events().includes('video_started'));
  assert.ok(v.calls.some(c=>c[0]==='set' && c[1]==='traffic_type' && c[2]==='verification'));
});

test('expanded campaign routes preserve playback measurement and label the variant', () => {
  for (const campaign of ['american-beauty','birthday-boudoir','50-off-boudoir']) {
    const f = visit({pathname:`/${campaign}/experience/`});
    assert.ok(f.calls.some(c=>c[0]==='set'&&c[1]==='campaign_page'&&c[2]===campaign));
    assert.ok(f.calls.some(c=>c[0]==='set'&&c[1]==='landing_variant'&&c[2]==='expanded'));
    f.nodes['studio-video'].fire('playing');
    assert.ok(f.events().includes('video_started'));
    f.nodes['campaign-next-step'].dataset.consultationCta='planning';
    f.nodes['campaign-next-step'].fire('click');
    assert.ok(f.events().includes('consultation_cta_clicked'));
    assert.ok(f.events().includes('consultation_cta_planning'));
  }
  assert.ok(visit().calls.some(c=>c[0]==='set'&&c[1]==='landing_variant'&&c[2]==='original'));
  assert.equal(visit({pathname:'/american-beauty/other/'}).scripts.length,0);
  assert.equal(visit({pathname:'/american-beauty/experience/',privacy:{globalPrivacyControl:true}}).scripts.length,0);
});

test('casting-call tracking recognizes only the two new routes and respects privacy signals', () => {
  for (const dir of ['content-days','content-days-2']) {
    const pathname = '/' + dir + '/casting-call/';
    const v = visit({pathname, nativeApplication:true});
    assert.equal(v.scripts.length,1);
    assert.ok(v.calls.some(c => c[1] === 'landing_variant' && c[2] === (dir.endsWith('-2') ? 'scroll-only' : 'animated')));
    assert.equal(visit({pathname: pathname+'other/'}).scripts.length,0);
    assert.equal(visit({pathname,privacy:{globalPrivacyControl:true}}).scripts.length,0);
  }
});
