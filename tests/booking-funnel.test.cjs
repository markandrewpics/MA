const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const campaigns = {
  'american-beauty': 'KIyfGdgoHpYfmvouiUQ8',
  '50-off-boudoir': 'ZrkvHT5lRBPoZ3OMO5tz',
  'birthday-boudoir': 'HP7YoaC2rei54IMy7utb',
};
const script = readFileSync('american-beauty/booking-funnel.js', 'utf8');
test('each campaign captures name and email together before its own calendar', () => {
  for (const [slug, calendar] of Object.entries(campaigns)) {
    const html = readFileSync(`${slug}/index.html`, 'utf8');
    assert.ok(html.includes(`data-campaign="${slug}"`));
    assert.match(html, /id="consultation-first-name"[^>]+required/);
    assert.match(html, /id="consultation-email"[^>]+required/);
    assert.match(html, /id="consultation-details"[\s\S]+id="consultation-first-name"[\s\S]+id="consultation-email"[\s\S]+<\/form>/);
    assert.doesNotMatch(html, /id="(?:name-step|email-step)"|required disabled|Step [123] of 3/);
    assert.doesNotMatch(html, /Step 1 of 2|Your name and email|class="funnel-logo"/);
    assert.match(html, /id="consultation-step"[^>]+hidden/);
    assert.ok(html.includes(`data-src="https://api.leadconnectorhq.com/widget/booking/${calendar}"`));
    assert.doesNotMatch(html, /\ssrc="https:\/\/api\.leadconnectorhq\.com\/widget\/booking\//);
    assert.doesNotMatch(html, /name="(?:phone|lastName)"/);
    assert.doesNotMatch(html, /email-notice|I’ll follow up by email|Want more information/);
    assert.match(html, /<h2 id="consultation-title"[^>]*>Schedule a 10-minute no-hassle consultation to answer all your questions,[^<]+<\/h2>/);
    assert.doesNotMatch(html, /Start planning your photo\s*shoot/i);
  }
});
function render(fetcher, slug = 'american-beauty', crypto) {
  const ids = ['lead-capture','consultation-details','consultation-email','consultation-first-name','funnel-progress','save-status','funnel-next','consultation-step','mab-consultation-calendar','campaign-next-step','consultation-title','consultation-website'];
  const nodes = Object.fromEntries(ids.map(id => [id, { hidden:false, disabled:false, textContent:'', value:'', dataset:{}, focus(){this.focused=true;}, scrollIntoView(){this.scrolled=true;}, reportValidity(){return true;}, addEventListener(type,fn){this[type]=fn;} }]));
  nodes['lead-capture'].dataset.campaign = slug;
  nodes['consultation-email'].value = 'person@example.test';
  nodes['consultation-first-name'].value = 'Test';
  nodes['consultation-step'].hidden = true;
  nodes['mab-consultation-calendar'].dataset.src = 'https://api.leadconnectorhq.com/widget/booking/' + campaigns[slug];
  const calls = [];
  runInNewContext(script, {
    document:{ getElementById:id=>nodes[id] }, window:{ crypto, location:{ search:'?consultation=1', hash:'#booking-calendar' } },
    fetch:async(url,options)=>{calls.push({url,body:JSON.parse(options.body)});return fetcher(calls.length);},
    AbortController, URLSearchParams, setTimeout:()=>1, clearTimeout:()=>{},
  });
  return { nodes, calls, submit:()=>nodes['consultation-details'].submit({preventDefault(){}}) };
}
const reply = body => ({ ok:true, json:async()=>body });
test('Next submits both fields once and waits for confirmed persistence before opening the calendar', async () => {
  let release; const f = render(()=>new Promise(resolve=>{release=resolve;}));
  assert.equal(f.nodes['consultation-step'].hidden,true);
  const pending=f.submit(); await Promise.resolve();
  assert.equal(f.nodes['funnel-next'].disabled,true); assert.equal(f.nodes['consultation-details'].hidden,false);
  assert.equal(f.nodes['mab-consultation-calendar'].src,undefined);
  await f.submit(); assert.equal(f.calls.length,1);
  release(reply({ok:true,saved:'details',calendar:campaigns['american-beauty']})); await pending;
  assert.equal(f.nodes['consultation-details'].hidden,true); assert.equal(f.nodes['consultation-step'].hidden,false);
  assert.match(f.nodes['funnel-progress'].textContent,/Step 2 of 2/);
  assert.deepEqual(f.calls[0].body,{step:'details',campaign:'american-beauty',firstName:'Test',email:'person@example.test',verification:false,website:''});
});
test('failed saves retain both answers; a successful retry opens only the matching calendar', async () => {
  for(const slug of Object.keys(campaigns)) {
    const f=render(n=>n===1?{ok:false,json:async()=>({error:'We couldn’t save your details.'})}:reply({ok:true,saved:'details',calendar:campaigns[slug]}),slug);
    await f.submit();
    assert.equal(f.nodes['consultation-details'].hidden,false); assert.equal(f.nodes['consultation-first-name'].value,'Test'); assert.equal(f.nodes['consultation-email'].value,'person@example.test');
    assert.equal(f.nodes['consultation-step'].hidden,true); assert.match(f.nodes['save-status'].textContent,/Next to try again/);
    await f.submit(); assert.equal(f.nodes['consultation-details'].hidden,true); assert.equal(f.nodes['consultation-step'].hidden,false);
    assert.equal(f.nodes['mab-consultation-calendar'].src,'https://api.leadconnectorhq.com/widget/booking/'+campaigns[slug]);
  }
});
test('malformed successes, partial saves and wrong calendar results cannot advance', async () => {
  for(const result of [{ok:true},{ok:true,saved:'email',session:'legacy-session'},{ok:false,saved:'details',calendar:campaigns['american-beauty']},{ok:true,saved:'details',calendar:'untrusted'}]) {
    const f=render(()=>reply(result)); await f.submit(); assert.equal(f.nodes['consultation-step'].hidden,true); assert.equal(f.nodes['consultation-details'].hidden,false);
  }
});
test('invalid form answers cannot trigger any save', async () => {
  const f=render(()=>reply({ok:true,saved:'details',calendar:campaigns['american-beauty']}));
  f.nodes['consultation-details'].reportValidity=()=>false; await f.submit(); assert.equal(f.calls.length,0); assert.equal(f.nodes['consultation-step'].hidden,true);
});
test('network and timeout failures show retry guidance without discarding answers or opening the calendar',async()=>{
  for (const error of [Error('Failed to fetch'),Object.assign(Error('Aborted'),{name:'AbortError'})]) {
    const f=render(()=>{throw error;}); await f.submit();
    assert.equal(f.nodes['consultation-details'].hidden,false); assert.equal(f.nodes['funnel-next'].disabled,false); assert.match(f.nodes['save-status'].textContent,/Next to try again/);
    assert.equal(f.nodes['mab-consultation-calendar'].src,undefined); assert.equal(f.nodes['consultation-first-name'].value,'Test');
  }
});


test('local playback and form handlers initialize before the third-party embed helper', () => {
  for (const slug of Object.keys(campaigns)) {
    const html = readFileSync(`${slug}/index.html`, 'utf8');
    for (const file of ['video.js','booking-funnel.js']) assert.ok(html.indexOf('/american-beauty/' + file) < html.indexOf('https://api.leadconnectorhq.com/js/form_embed.js'));
  }
});

test('older mobile crypto keeps a stable receipt ID across lost-response retries', async () => {
  let generations = 0;
  const f = render(() => { throw Error('Lost response'); }, 'american-beauty', {
    getRandomValues(bytes) { bytes.fill(++generations); return bytes; },
  });
  await f.submit(); await f.submit();
  assert.match(f.calls[0].body.captureId, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(f.calls[1].body.captureId, f.calls[0].body.captureId);
  assert.equal(generations, 1);
  f.nodes['consultation-email'].value = 'changed@example.test'; await f.submit();
  assert.notEqual(f.calls[2].body.captureId, f.calls[0].body.captureId);
});

test('expanded form preserves its variant when saving and opens the matching calendar', async () => {
  const f=render(()=>reply({ok:true,saved:'details',calendar:campaigns['american-beauty']}));
  f.nodes['lead-capture'].dataset.landingVariant='expanded';
  await f.submit();
  assert.equal(f.calls[0].body.landingVariant,'expanded');
  assert.equal(f.nodes['consultation-step'].hidden,false);
});
