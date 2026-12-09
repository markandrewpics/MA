const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../lib/consultation-funnel/core.cjs');
const { makeHandler } = require('../api/consultation-funnel');
const c = { token: 'fake-api-token', key: 'test-only-secret-key-at-least-thirty-two-characters', location: 'Q6lVK1sfocdqesjFfFhK' };
const address = 'person@example.test', slug = 'american-beauty';
const time = Date.parse('2026-11-30T21:00:00Z');
function fixture(initial = {}) {
  const record = { id: 'TestContact12345', locationId: c.location, email: address, tags: [], ...initial };
  const calls = [], notes = [];
  async function api(path, method = 'GET', body) {
    calls.push({ path, method, body });
    if (path === '/contacts/' + record.id + '/notes' && method === 'POST') { const note = {id: 'Note' + notes.length, ...body}; notes.push(note); return {note}; }
    if (path === '/contacts/' + record.id + '/notes') return {notes};
    if (path.includes('/notes/')) return {note: notes.find(n => n.id === path.split('/').pop())};
    if (path === '/contacts/upsert') { Object.assign(record, { email: body.email, source: body.source, ...(Object.hasOwn(body, 'firstName') ? { firstName: body.firstName } : {}) }); return { contact: { id: record.id } }; }
    if (path.endsWith('/tags')) { record.tags = [...new Set([...record.tags, ...body.tags])]; return { tags: record.tags }; }
    if (path === '/contacts/' + record.id && method === 'PUT') { Object.assign(record, body); return { contact: structuredClone(record) }; }
    if (path === '/contacts/' + record.id) return { contact: structuredClone(record) };
    throw Error('Unexpected request');
  }
  return { record, calls, notes, api, service: core.createService(c, api, () => time) };
}
test('email alone persists campaign and enrollment before a name is provided, across all campaigns', async () => {
  for (const campaign of Object.keys(core.CAMPAIGNS)) {
    const f = fixture();
    const saved = await f.service.saveEmail({ campaign, email: '  Person@Example.Test  ' });
    assert.equal(saved.saved, 'email'); assert.equal(f.record.email, address);
    assert.equal(f.record.source, core.CAMPAIGNS[campaign].source);
    assert.equal(f.record.firstName, undefined); assert.equal(f.record.phone, undefined);
    assert.ok(f.record.tags.includes(core.CAPTURED));
    assert.equal(core.readSession(saved.session, c, time).id, f.record.id);
    assert.doesNotMatch(saved.session, /TestContact|person|example/);
  }
});
test('second Next updates the saved contact and confirms the name before returning a calendar', async () => {
  const f = fixture(); const saved = await f.service.saveEmail({ campaign: slug, email: address });
  const result = await f.service.saveName({ campaign: slug, session: saved.session, firstName: '  Élodie  ' });
  assert.deepEqual(result, { ok: true, saved: 'firstName', calendar: core.CAMPAIGNS[slug].calendar });
  assert.equal(f.record.firstName, 'Élodie');
  assert.deepEqual(f.calls.filter(c => c.method === 'PUT').map(c => c.body), [{ firstName: 'Élodie' }]);
  assert.equal(f.calls.at(-1).method, 'GET');
});
test('repeat email saves do not re-add enrollment or erase existing contact details', async () => {
  const f = fixture({ firstName: 'Known', lastName: 'Person', phone: '+12025550199', tags: ['existing-campaign'], dndSettings: { sms: { status: 'active' } } });
  await f.service.saveEmail({ campaign: slug, email: address }); await f.service.saveEmail({ campaign: slug, email: address });
  assert.equal(f.calls.filter(c => c.path.endsWith('/tags')).length, 1);
  assert.equal(f.record.firstName, 'Known'); assert.equal(f.record.phone, '+12025550199');
  assert.ok(f.record.tags.includes('existing-campaign')); assert.equal(f.record.dndSettings.sms.status, 'active');
});
test('global and email opt-outs and any booked tag prevent reminder enrollment without blocking the save', async () => {
  for (const state of [{ dnd: true }, { dndSettings: { email: { status: 'active' } } }, { dndSettings: { Email: { status: 'permanent' } } }, ...core.BOOKED.map(tag => ({ tags: [tag] }))]) {
    const f = fixture(state); assert.equal((await f.service.saveEmail({ campaign: slug, email: address })).ok, true);
    assert.equal(f.calls.filter(c => c.path.endsWith('/tags')).length, 0);
  }
});
test('failure or mismatched readback never returns an email success', async () => {
  for (const failure of ['provider', 'source', 'contact', 'tag']) {
    const f = fixture();
    const service = core.createService(c, async (path, method, body) => {
      if (failure === 'provider') throw Error('Unavailable');
      const r = await f.api(path, method, body);
      if (r.contact && method === undefined) {
        if (failure === 'source') r.contact.source = 'Wrong campaign';
        if (failure === 'contact') r.contact.email = 'different@example.test';
        if (failure === 'tag') r.contact.tags = [];
      }
      return r;
    }, () => time);
    await assert.rejects(() => service.saveEmail({ campaign: slug, email: address }));
  }
});
test('a failed name write preserves the email-only lead and does not expose the calendar', async () => {
  const f = fixture(); const saved = await f.service.saveEmail({ campaign: slug, email: address });
  const service = core.createService(c, async (path, method, body) => { if (method === 'PUT') throw Error('Unavailable'); return f.api(path, method, body); }, () => time);
  await assert.rejects(() => service.saveName({ campaign: slug, session: saved.session, firstName: 'Test' }));
  assert.equal(f.record.email, address); assert.equal(f.record.firstName, undefined);
});
test('invalid input, raw contact IDs, tampered sessions, expired sessions and campaign swaps are rejected', async () => {
  const f = fixture();
  for (const input of [{ campaign: 'unknown', email: address }, { campaign: '__proto__', email: address }, { campaign: slug, email: 'bad' }]) await assert.rejects(() => f.service.saveEmail(input));
  assert.equal(f.calls.length, 0);
  const saved = await f.service.saveEmail({ campaign: slug, email: address });
  for (const session of [f.record.id, saved.session.slice(0, -8) + 'aaaaaaaa', core.issueSession(f.record.id, address, slug, c, time - 3 * 3600000)]) {
    await assert.rejects(() => f.service.saveName({ campaign: slug, session, firstName: 'Test' }));
  }
  await assert.rejects(() => f.service.saveName({ campaign: 'birthday-boudoir', session: saved.session, firstName: 'Test' }));
  await assert.rejects(() => f.service.saveName({ campaign: slug, session: saved.session, firstName: ' ' }));
});
function response() { return { statusCode: 0, headers: {}, setHeader(k,v) { this.headers[k] = v; }, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } }; }
test('HTTP boundary rejects cross-origin, oversized, bot and malformed writes without CRM calls', async () => {
  let calls = 0; const handler = makeHandler({ PHOTO_GHL_TOKEN: c.token, PHOTO_LINK_SECRET: c.key }, () => () => { calls++; throw Error(); });
  const base = { method: 'POST', headers: { origin: 'https://www.markandrewboudoir.com', 'content-type': 'application/json' }, body: { step: 'email', campaign: slug, email: address } };
  for (const change of [{ headers: { origin: 'https://unrelated.test', 'content-type': 'application/json' } }, { body: 'not-json' }, { body: { ...base.body, website: 'bot' } }, { body: { ...base.body, email: 'a'.repeat(5000) } }, { method: 'DELETE' }]) {
    const r = response(); await handler({ ...base, ...change }, r); assert.ok(r.statusCode >= 400);
  }
  assert.equal(calls, 0);
});
test('HTTP provider failure returns retry guidance instead of a success-shaped response', async () => {
  const handler = makeHandler({ PHOTO_GHL_TOKEN: c.token, PHOTO_LINK_SECRET: c.key }, () => async () => { throw Error('Do not leak provider internals'); });
  const r = response(); await handler({ method: 'POST', headers: { origin: 'https://www.markandrewboudoir.com', 'content-type': 'application/json' }, body: { step: 'email', campaign: slug, email: address } }, r);
  assert.equal(r.statusCode, 503); assert.match(r.body.error, /Next to try again/); assert.equal(r.body.ok, undefined); assert.doesNotMatch(r.body.error, /provider internals/);
});

test('combined details save name and email before enrollment and return the correct campaign calendar', async () => {
  for (const campaign of Object.keys(core.CAMPAIGNS)) {
    const f = fixture({ lastName: 'Existing', phone: '+12025550199', tags: ['existing-tag'] });
    const result = await f.service.saveDetails({ campaign, firstName: '  Élodie  ', email: ' Person@Example.Test ' });
    assert.equal(result.saved, 'details'); assert.equal(result.calendar, core.CAMPAIGNS[campaign].calendar); assert.equal(result.capture.capturedAt, new Date(time).toISOString());
    assert.deepEqual(f.calls.slice(0, 3).map(x => x.method), ['POST', 'GET', 'GET']);
    assert.equal(f.calls[0].body.firstName, 'Élodie');
    assert.equal(f.calls[0].body.email, address);
    assert.equal(f.record.source, core.CAMPAIGNS[campaign].source);
    assert.equal(f.record.lastName, 'Existing'); assert.equal(f.record.phone, '+12025550199');
    await f.service.saveDetails({ campaign, firstName: 'Élodie', email: address });
    assert.equal(f.calls.filter(x => x.path.endsWith('/tags')).length, 1);
    assert.ok(f.record.tags.includes('existing-tag'));
  }
});
test('combined save rejects missing answers before any write and unverified names before enrollment', async () => {
  const f = fixture();
  for (const change of [{ firstName: '' }, { firstName: ' ' }, { firstName: '<script>' }, { email: 'bad' }]) {
    await assert.rejects(() => f.service.saveDetails({ campaign: slug, firstName: 'Test', email: address, ...change }));
  }
  assert.equal(f.calls.length, 0);
  const service = core.createService(c, async (path, method, body) => {
    const r = await f.api(path, method, body);
    if (method === undefined && r.contact) r.contact.firstName = 'Not saved';
    return r;
  });
  await assert.rejects(() => service.saveDetails({ campaign: slug, firstName: 'Test', email: address }));
  assert.equal(f.calls.filter(x => x.path.endsWith('/tags')).length, 0);
});
test('combined details respect booked contacts and opt-outs without resetting fields', async () => {
  for (const state of [{ dnd: true }, { dndSettings: { email: { status: 'active' } } }, ...core.BOOKED.map(tag => ({ tags: [tag] }))]) {
    const f = fixture(state);
    assert.equal((await f.service.saveDetails({ campaign: slug, firstName: 'Test', email: address })).saved, 'details');
    assert.equal(f.calls.filter(x => x.path.endsWith('/tags')).length, 0);
    for (const [key, value] of Object.entries(state)) assert.deepEqual(f.record[key], value);
  }
});
test('HTTP combined request returns success only after persisted details are verified', async () => {
  const f = fixture(); const handler = makeHandler({ PHOTO_GHL_TOKEN: c.token, PHOTO_LINK_SECRET: c.key }, () => f.api);
  const r = response();
  await handler({ method: 'POST', headers: { origin: 'https://www.markandrewboudoir.com', 'content-type': 'application/json' }, body: { step: 'details', campaign: slug, firstName: 'Test', email: address } }, r);
  assert.equal(r.statusCode, 200); assert.equal(r.body.saved, 'details'); assert.equal(f.record.firstName, 'Test');
});

test('capture receipts survive response retries and timestamp repeat submissions separately', async () => {
  const f = fixture({tags:[core.CAPTURED]});
  const input = { campaign: slug, firstName: 'Test', email: address, captureId: '11111111-1111-4111-8111-111111111111', verification: true };
  const first = await f.service.saveDetails(input);
  const again = await f.service.saveDetails(input);
  assert.deepEqual(again.capture, first.capture);
  assert.equal(f.notes.length, 1);
  const receipt = JSON.parse(f.notes[0].body.slice('MAB_CAPTURE_V1 '.length));
  assert.equal(receipt.verification, true);
  assert.equal(receipt.capturedAt, new Date(time).toISOString());
  assert.doesNotMatch(f.notes[0].body, /person@|TestContact|firstName|email/);
  const later = core.createService(c, f.api, () => time + 3600000);
  const second = await later.saveDetails({...input, captureId:'22222222-2222-4222-8222-222222222222'});
  assert.notEqual(second.capture.id, first.capture.id);
  assert.equal(second.capture.capturedAt, new Date(time + 3600000).toISOString());
  assert.equal(f.notes.length, 2);
});

test('unverified receipt cannot return a successful save; retry recovers a stored receipt', async () => {
  const f = fixture({tags:[core.CAPTURED]});
  const input = {campaign:slug, firstName:'Test', email:address, captureId:'33333333-3333-4333-8333-333333333333'};
  const broken = core.createService(c, async (path, method, body) => {
    const r = await f.api(path, method, body);
    if (path.includes('/notes/')) throw Error('Lost readback');
    return r;
  }, () => time);
  await assert.rejects(() => broken.saveDetails(input));
  assert.equal(f.record.firstName,'Test');
  assert.equal((await f.service.saveDetails(input)).saved,'details');
  assert.equal(f.notes.length,1);
});

test('capture receipts retain the landing variant without changing campaign routing or retry identity', async () => {
  for (const landingVariant of [undefined,'original','expanded']) {
    const f=fixture();
    const input={campaign:slug,firstName:'Test',email:address,landingVariant,captureId:'44444444-4444-4444-8444-444444444444'};
    const first=await f.service.saveDetails(input);
    const again=await f.service.saveDetails(input);
    assert.equal(first.calendar,core.CAMPAIGNS[slug].calendar);
    assert.equal(again.capture.id,first.capture.id);
    assert.equal(f.notes.length,1);
    assert.equal(JSON.parse(f.notes[0].body.slice('MAB_CAPTURE_V1 '.length)).landingVariant,landingVariant||'original');
    assert.equal(f.record.source,core.CAMPAIGNS[slug].source);
  }
  const f=fixture();
  await assert.rejects(()=>f.service.saveDetails({campaign:slug,firstName:'Test',email:address,landingVariant:'invalid'}));
  assert.equal(f.calls.length,0);
});
