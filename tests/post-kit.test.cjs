const test = require('node:test'), assert = require('node:assert/strict'), { Readable } = require('node:stream');
const { createHandler, config, makeSession, checkSession, trimTags } = require('../lib/post-kit/core.cjs');
const { parseGrok } = require('../post-kit/grok.js');
const env = { POST_KIT_PASSCODE: 'unit-test-passcode', PHOTO_ADMIN_SECRET: 's'.repeat(40) };
const KEY = 'ab'.repeat(32), KEYHASH = require('node:crypto').createHash('sha256').update(KEY).digest('hex');
function setup(e = env) {
  const store = new Map();
  const blob = { async get(p, o) { assert.equal(o.access, 'private'); return store.has(p) ? { statusCode: 200, stream: new Blob([store.get(p)]).stream() } : null; },
    async put(p, d, o) { assert.equal(o.access, 'private'); store.set(p, Buffer.from(d)); }, async del(l) { l.forEach(p => store.delete(p)); } };
  const h = createHandler({ blob: async () => blob, env: e, delay: 0, uploadHash: KEYHASH });
  const call = async (method, query, body, headers = {}) => {
    const raw = body === undefined ? [] : [Buffer.isBuffer(body) ? body : Buffer.from(JSON.stringify(body))];
    const req = Object.assign(Readable.from(raw), { method, url: '/api/post-kit?' + query, headers: { 'x-post-kit': '1', ...headers } });
    const res = { h: {}, headersSent: false, setHeader(k, v) { this.h[k] = v; }, end(d) { this.out = Buffer.from(d || ''); this.headersSent = true; } };
    await h(req, res); return { status: res.statusCode, h: res.h, raw: res.out, get json() { return JSON.parse(res.out); } };
  };
  return { store, call, robot: { authorization: 'Bearer ' + KEY }, auth: { cookie: 'postkit=' + makeSession(config(env)) } };
}
const post = id => ({ id, mime: 'image/jpeg', parts: 1, title: 'T', type: 'Image as a reel', caption: 'C' });
test('nothing is readable or writable without a session', async () => {
  const { store, call } = setup(); store.set('post-kit/posts.json', Buffer.from('[]')); store.set('post-kit/files/abc.0', Buffer.from('x'));
  for (const [m, q] of [['GET', 'action=posts'], ['GET', 'file=abc.0'], ['GET', 'file=abc.thumb'], ['PUT', 'file=abc.0'], ['POST', 'action=add'], ['POST', 'action=mark'], ['POST', 'action=remove']])
    for (const cookie of [undefined, 'postkit=', 'postkit=9999999999999.' + 'A'.repeat(43)]) { const r = await call(m, q, {}, { cookie }); assert.equal(r.status, 401, m + q); assert.deepEqual(r.json, { error: 'signin' }); }
  assert.equal(store.get('post-kit/files/abc.0').toString(), 'x');
});
test('login, expiry and passcode change', async () => {
  const { call } = setup();
  assert.equal((await call('POST', 'action=login', { passcode: 'wrong' })).status, 401);
  assert.equal((await call('POST', 'action=login', { passcode: { a: 1 } })).status, 401);
  const r = await call('POST', 'action=login', { passcode: env.POST_KIT_PASSCODE });
  assert.match(r.h['Set-Cookie'], /HttpOnly; Secure; SameSite=Strict/);
  assert.equal((await call('GET', 'action=posts', undefined, { cookie: r.h['Set-Cookie'].split(';')[0] })).status, 200);
  const c = config(env), token = 'postkit=' + makeSession(c);
  assert.ok(checkSession(c, token)); assert.ok(!checkSession(c, token, Date.now() + 61 * 864e5));
  assert.ok(!checkSession(config({ ...env, POST_KIT_PASSCODE: 'another-passcode' }), token));
});
test('stays shut when the passcode is missing or short', async () => {
  for (const p of [undefined, '', 'short']) { const { call } = setup({ ...env, POST_KIT_PASSCODE: p }); assert.equal((await call('POST', 'action=login', { passcode: p || '' })).status, 503); }
});
test('writes need the page header', async () => { const { call, auth } = setup(); assert.equal((await call('POST', 'action=mark', { id: 'abc' }, { ...auth, 'x-post-kit': '' })).status, 403); });
test('add, read, mark, clear and remove', async () => {
  const { store, call, auth } = setup();
  for (const id of ['one', 'two']) for (const f of ['0', 'thumb']) assert.equal((await call('PUT', `file=${id}.${f}`, Buffer.from(id + f), auth)).status, 200);
  assert.equal((await call('POST', 'action=add', { posts: [post('one'), post('two')] }, auth)).status, 200);
  assert.equal((await call('GET', 'file=one.0', undefined, auth)).raw.toString(), 'one0');
  await call('POST', 'action=mark', { id: 'one', done: true }, auth);
  await call('PUT', 'file=three.0', Buffer.from('3'), auth);
  await call('POST', 'action=add', { posts: [post('three')] }, auth);
  const d = (await call('GET', 'action=posts', undefined, auth)).json;
  assert.deepEqual(d.posts.map(p => p.id), ['two', 'three']); assert.deepEqual(d.state, { one: 'done' });
  assert.ok(!store.has('post-kit/files/one.0') && store.has('post-kit/files/two.0'));
  await call('POST', 'action=remove', { id: 'two' }, auth); assert.ok(!store.has('post-kit/files/two.0'));
});
test('rejects bad names, sizes and posts', async () => {
  const { store, call, auth } = setup();
  for (const f of ['../x.0', 'a/b.0', 'posts.json', 'ABC.0']) { assert.equal((await call('PUT', 'file=' + encodeURIComponent(f), Buffer.from('x'), auth)).status, 400); assert.equal((await call('GET', 'file=' + encodeURIComponent(f), undefined, auth)).status, 404); }
  assert.equal((await call('PUT', 'file=abc.0', Buffer.alloc(4000001), auth)).status, 413);
  for (const p of [{ ...post('abc'), mime: 'text/html' }, { ...post('abc'), parts: 99 }, { ...post('../x') }, { ...post('abc'), caption: '' }]) assert.equal((await call('POST', 'action=add', { posts: [p] }, auth)).status, 400);
  assert.equal(store.size, 0);
});
test('reads both Grok layouts', () => {
  const a = parseGrok('G/type2-2026-12-09.md', '# M · Type 2 · 2026-12-09\n\n## Post 1\n**Picture:** 210.jpg\n**Drive:** https://x\n```text\nHello there.\n\n#a #b\n```\n\n## Post 2\n**Picture:** 1.jpg\n');
  assert.equal(a.posts.length, 1); assert.equal(a.posts[0].post.id, '2026-12-09-type2-210'); assert.equal(a.posts[0].photo, '210.jpg'); assert.equal(a.posts[0].post.caption, 'Hello there.\n\n#a #b'); assert.equal(a.problems.length, 1);
  const b = parseGrok('G/d/content.md', '# M · Post type 2 · Image reel · 2026-12-09\n\n## Post 1\n**Reel:** [reel1.mp4](reel1.mp4)\n**Photo:** ![](reel1-photo.jpg)\n**Source:** 6X0A0029.jpg (https://x)\n**Sound:** Mark adds in app\n```text\nHi\n```\n**Why:** x').posts[0];
  assert.deepEqual([b.post.id, b.video, b.photo, b.dir, b.post.sound], ['2026-12-09-type2-6x0a0029', 'reel1.mp4', 'reel1-photo.jpg', 'G/d', undefined]);
});
test('the nightly key can only list ids and add new posts', async () => {
  const { store, call, auth, robot } = setup();
  assert.equal((await call('PUT', 'file=one.0', Buffer.from('1'), robot)).status, 200);
  assert.equal((await call('POST', 'action=add', { posts: [post('one')] }, robot)).status, 200);
  assert.deepEqual((await call('GET', 'action=known', undefined, robot)).json.known, { one: 'ready' });
  for (const [m, q] of [['GET', 'action=posts'], ['GET', 'file=one.0'], ['POST', 'action=mark'], ['POST', 'action=remove'], ['POST', 'action=logout']])
    assert.equal((await call(m, q, { id: 'one', done: true }, robot)).status, 401, m + q);
  assert.equal((await call('PUT', 'file=one.0', Buffer.from('evil'), robot)).status, 409);
  assert.equal((await call('POST', 'action=add', { posts: [post('two'), post('one')] }, robot)).status, 409);
  await call('POST', 'action=mark', { id: 'one', done: true }, auth);
  assert.equal((await call('POST', 'action=add', { posts: [post('two')] }, robot)).status, 200);
  assert.ok(store.has('post-kit/files/one.0'));
  await call('POST', 'action=remove', { id: 'two' }, auth);
  assert.equal((await call('POST', 'action=add', { posts: [post('two')] }, robot)).status, 409);
  for (const h of ['Bearer ' + 'cd'.repeat(32), 'Bearer ', 'Bearer ' + KEYHASH, KEY]) assert.equal((await call('GET', 'action=known', undefined, { authorization: h })).status, 401);
});
test('scheduled posts clear out after a few days, only when Mark marks something', async () => {
  const { store, call, auth } = setup();
  for (const id of ['one', 'two']) await call('PUT', `file=${id}.0`, Buffer.from(id), auth);
  await call('POST', 'action=add', { posts: [post('one'), post('two')] }, auth);
  await call('POST', 'action=mark', { id: 'one', done: true }, auth); assert.ok(store.has('post-kit/files/one.0'));
  store.set('post-kit/done.json', Buffer.from(JSON.stringify({ one: Date.now() - 4 * 864e5 })));
  await call('POST', 'action=mark', { id: 'two', done: true }, auth);
  assert.ok(!store.has('post-kit/files/one.0') && store.has('post-kit/files/two.0'));
  assert.equal((await call('GET', 'action=known', undefined, auth)).json.known.one, 'done');
});
test('captions are shown with at most 5 hashtags', async () => {
  assert.equal(trimTags('Hi.\nLine two\n\n#a #b #c #d #e #f #g'), 'Hi.\nLine two\n\n#a #b #c #d #e');
  assert.equal(trimTags('Hi\n\n#a\n#b\n#c\n#d\n#e\n#f'), 'Hi\n\n#a\n#b\n#c\n#d\n#e');
  assert.equal(trimTags('Love #one day\n\n#a #b #c #d #e'), 'Love #one day\n\n#a #b #c #d');
  for (const same of ['Hi\n\n#a #b #c #d #e', 'No tags', 'Two\n\n#a #b', '#a #b #c #d #e #f are in a sentence']) assert.equal(trimTags(same), same);
  const { call, auth } = setup();
  await call('POST', 'action=add', { posts: [{ ...post('one'), caption: 'Hi\n\n#a #b #c #d #e #f' }] }, auth);
  assert.equal((await call('GET', 'action=posts', undefined, auth)).json.posts[0].caption, 'Hi\n\n#a #b #c #d #e');
});
test('the nightly key can reword unscheduled posts and nothing else about them', async () => {
  const { store, call, auth, robot } = setup();
  const sum = (c, s = '') => require('node:crypto').createHash('sha256').update(c + '\0' + s).digest('hex');
  await call('PUT', 'file=one.0', Buffer.from('pic'), robot);
  await call('POST', 'action=add', { posts: [{ ...post('one'), screenText: 'Old' }, post('two')] }, robot);
  assert.equal((await call('GET', 'action=known', undefined, robot)).json.wording.one, sum('C', 'Old'));
  assert.equal((await call('POST', 'action=reword', { id: 'one', title: 'New', caption: 'Néw ✨', parts: 9, mime: 'video/mp4', type: 'X' }, robot)).status, 200);
  assert.deepEqual((await call('GET', 'action=posts', undefined, auth)).json.posts.map(p => p.id), ['one', 'two']);
  assert.deepEqual(JSON.parse(store.get('post-kit/posts.json'))[0], { ...post('one'), title: 'New', caption: 'Néw ✨' });
  assert.equal((await call('GET', 'action=known', undefined, robot)).json.wording.one, sum('Néw ✨'));
  assert.equal(store.get('post-kit/files/one.0').toString(), 'pic');
  assert.equal((await call('POST', 'action=reword', { id: 'one', title: 'New', caption: '' }, robot)).status, 400);
  assert.equal((await call('POST', 'action=reword', { id: 'nope', title: 'N', caption: 'C' }, robot)).status, 409);
  await call('POST', 'action=mark', { id: 'two', done: true }, auth);
  assert.equal((await call('POST', 'action=reword', { id: 'two', title: 'N', caption: 'N' }, robot)).status, 409);
  assert.equal((await call('POST', 'action=reword', { id: 'one', title: 'N', caption: 'N' })).status, 401);
});
