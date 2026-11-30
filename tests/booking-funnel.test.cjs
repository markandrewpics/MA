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

test('each campaign starts with email only, then first name, and keeps its own calendar in the same card', () => {
  for (const [slug, calendar] of Object.entries(campaigns)) {
    const html = readFileSync(`${slug}/index.html`, 'utf8');
    assert.ok(html.includes(`data-campaign="${slug}"`));
    assert.match(html, /type="email"[^>]+required/);
    assert.match(html, /id="name-step" hidden/);
    assert.match(html, /id="consultation-first-name"[^>]+required disabled/);
    assert.match(html, /id="consultation-step"[^>]+hidden/);
    assert.ok(html.includes(`data-src="https://api.leadconnectorhq.com/widget/booking/${calendar}"`));
    assert.doesNotMatch(html, /\ssrc="https:\/\/api\.leadconnectorhq\.com\/widget\/booking\//);
    assert.match(html, /id="lead-capture"[\s\S]+id="email-step"[\s\S]+id="name-step"[\s\S]+id="consultation-step"[\s\S]+aria-label="Selected portraits"/);
    assert.doesNotMatch(html, /name="(?:phone|lastName)"/);
    assert.match(html, /I’ll email you the consultation link and a follow-up/);
    assert.match(html, /A no-hassle call to answer your questions before you decide whether to book a session\./);
    assert.doesNotMatch(html, /Start planning your photo\s*shoot/i);
  }
});
function render(fetcher, slug = 'american-beauty') {
  const ids = ['lead-capture','consultation-details','email-step','name-step','consultation-email','consultation-first-name','funnel-progress','save-status','funnel-next','consultation-step','mab-consultation-calendar','campaign-next-step','consultation-title','consultation-website'];
  const nodes = Object.fromEntries(ids.map(id => [id, { hidden:false, disabled:false, textContent:'', value:'', dataset:{}, focus(){this.focused=true;}, scrollIntoView(){this.scrolled=true;}, reportValidity(){return true;}, addEventListener(type,fn){this[type]=fn;} }]));
  nodes['lead-capture'].dataset.campaign = slug;
  nodes['consultation-email'].value = 'person@example.test';
  nodes['consultation-first-name'].value = 'Test'; nodes['consultation-first-name'].disabled = true;
  nodes['name-step'].hidden = true; nodes['consultation-step'].hidden = true;
  nodes['mab-consultation-calendar'].dataset.src = 'https://api.leadconnectorhq.com/widget/booking/' + campaigns[slug];
  const calls = [];
  runInNewContext(script, {
    document:{ getElementById:id=>nodes[id] }, window:{ location:{ search:'?consultation=1', hash:'#booking-calendar' } },
    fetch:async(url,options)=>{calls.push({url,body:JSON.parse(options.body)});return fetcher(calls.length);},
    AbortController, setTimeout:()=>1, clearTimeout:()=>{},
  });
  return { nodes, calls, submit:()=>nodes['consultation-details'].submit({preventDefault(){}}) };
}
const reply = body => ({ ok:true, json:async()=>body });
test('email Next waits for save confirmation; a query string cannot skip lead capture', async () => {
  let release; const f = render(()=>new Promise(resolve=>{release=resolve;}));
  assert.equal(f.nodes['consultation-step'].hidden,true);
  const pending=f.submit(); await Promise.resolve();
  assert.equal(f.nodes['funnel-next'].disabled,true); assert.equal(f.nodes['name-step'].hidden,true);
  await f.submit(); assert.equal(f.calls.length,1);
  release(reply({ok:true,saved:'email',session:'opaque-session'})); await pending;
  assert.equal(f.nodes['email-step'].hidden,true); assert.equal(f.nodes['name-step'].hidden,false);
  assert.equal(f.nodes['consultation-first-name'].disabled,false); assert.equal(f.nodes['mab-consultation-calendar'].src,undefined);
  assert.deepEqual(f.calls[0].body,{step:'email',campaign:'american-beauty',email:'person@example.test',website:''});
});
test('email failures stay on email, show retry guidance and allow another Next', async () => {
  const f=render(n=>n===1?{ok:false,json:async()=>({error:'Please click Next to try again.'})}:reply({ok:true,saved:'email',session:'session'}));
  await f.submit(); assert.equal(f.nodes['name-step'].hidden,true); assert.match(f.nodes['save-status'].textContent,/try again/); assert.equal(f.nodes['funnel-next'].disabled,false);
  await f.submit(); assert.equal(f.nodes['name-step'].hidden,false);
});
test('name failure retains saved email and current answer; retry opens only the matching embedded calendar', async () => {
  for(const slug of Object.keys(campaigns)) {
    const f=render(n=>n===1?reply({ok:true,saved:'email',session:'session'}):n===2?{ok:false,json:async()=>({error:'Please click Next to try again.'})}:reply({ok:true,saved:'firstName',calendar:campaigns[slug]}),slug);
    await f.submit(); await f.submit();
    assert.equal(f.nodes['name-step'].hidden,false); assert.equal(f.nodes['consultation-first-name'].value,'Test'); assert.equal(f.nodes['consultation-step'].hidden,true);
    await f.submit(); assert.equal(f.nodes['consultation-details'].hidden,true); assert.equal(f.nodes['consultation-step'].hidden,false);
    assert.equal(f.nodes['mab-consultation-calendar'].src,'https://api.leadconnectorhq.com/widget/booking/'+campaigns[slug]);
    assert.deepEqual(f.calls[1].body,{step:'name',campaign:slug,session:'session',firstName:'Test',website:''});
  }
});
test('malformed successes, invalid inputs and wrong calendar results cannot advance', async () => {
  for(const result of [{ok:true},{ok:true,saved:'email'},{ok:false,saved:'email',session:'session'}]) {
    const f=render(()=>reply(result)); await f.submit(); assert.equal(f.nodes['name-step'].hidden,true);
  }
  const f=render(n=>n===1?reply({ok:true,saved:'email',session:'session'}):reply({ok:true,saved:'firstName',calendar:'untrusted'}));
  f.nodes['consultation-email'].reportValidity=()=>false; await f.submit(); assert.equal(f.calls.length,0);
  f.nodes['consultation-email'].reportValidity=()=>true; await f.submit(); await f.submit(); assert.equal(f.nodes['consultation-step'].hidden,true);
});
test('network failure produces no false save and leaves the button usable',async()=>{
  const f=render(()=>{throw Error('We couldn’t save your answer. Please try again.');}); await f.submit();
  assert.equal(f.nodes['email-step'].hidden,false); assert.equal(f.nodes['funnel-next'].disabled,false); assert.match(f.nodes['save-status'].textContent,/try again/);
});
