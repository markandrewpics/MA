// Post Kit: one person's private queue of posts. Media and captions live only in private Blob storage.
const crypto = require('node:crypto');
const PREFIX = 'post-kit/', PART = 4000000, MAX_PARTS = 40, DAYS = 60, MIN_PASSCODE = 12, KEEP_DONE = 3 * 864e5, HASHTAGS = 5;
const ID = /^[a-z0-9][a-z0-9-]{2,100}$/;
const FILE = /^[a-z0-9][a-z0-9-]{2,100}\.(?:thumb|\d{1,2})$/;
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime'];

const hash = v => crypto.createHash('sha256').update(v).digest();
const equal = (a, b) => crypto.timingSafeEqual(hash(String(a)), hash(String(b)));

// Both the passcode and a server secret sign the session, so changing the passcode signs everyone out.
function config(env) {
  const passcode = env.POST_KIT_PASSCODE || '';
  const secret = env.PHOTO_ADMIN_SECRET || env.CRITIQUE_ADMIN_SECRET || '';
  if (passcode.length < MIN_PASSCODE || secret.length < 32) return null;
  return { passcode, key: hash(`post-kit|${secret}|${passcode}`) };
}
const sign = (key, exp) => crypto.createHmac('sha256', key).update(String(exp)).digest('base64url');
function makeSession(c, now = Date.now()) {
  const exp = now + DAYS * 864e5;
  return `${exp}.${sign(c.key, exp)}`;
}
function checkSession(c, cookie, now = Date.now()) {
  const m = /(?:^|;\s*)postkit=(\d{13})\.([\w-]{43})(?:;|$)/.exec(cookie || '');
  return !!m && Number(m[1]) > now && equal(m[2], sign(c.key, m[1]));
}
const text = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
// Mark's rule is 5 hashtags. Keeps the first ones (his main tags) and only touches the hashtag block that ends the caption.
function trimTags(caption) {
  const block = /(?:^|\s)(?:#[\p{L}\p{N}_]+\s*)+$/u.exec(caption);
  if (!block) return caption;
  const before = (caption.slice(0, block.index).match(/#[\p{L}\p{N}_]+/gu) || []).length;
  let n = before;
  return caption.slice(0, block.index) + block[0].replace(/\s*#[\p{L}\p{N}_]+/gu, t => ++n > HASHTAGS ? '' : t).trimEnd();
}
function cleanPost(p) {
  const parts = Number(p?.parts);
  if (!p || !ID.test(p.id) || !TYPES.includes(p.mime) || !Number.isInteger(parts) || parts < 1 || parts > MAX_PARTS) return null;
  const out = { id: p.id, mime: p.mime, parts, title: text(p.title, 100), type: text(p.type, 60), caption: text(p.caption, 5000) };
  if (!out.title || !out.caption) return null;
  for (const [k, max] of [['sound', 200], ['screenText', 2000], ['when', 80]]) if (text(p[k], max)) out[k] = text(p[k], max);
  return out;
}
// Lets the nightly loader tell that wording changed without being able to read it.
const wording = p => hash(p.caption + '\0' + (p.screenText || '')).toString('hex');
const filesOf = p => [`${p.id}.thumb`, ...Array.from({ length: p.parts }, (_, i) => `${p.id}.${i}`)];

async function bodyOf(req, max) {
  let b = req.body;
  if (b === undefined) {
    const chunks = []; let size = 0;
    for await (const c of req) { size += c.length; if (size > max) return null; chunks.push(c); }
    b = Buffer.concat(chunks);
  }
  return Buffer.isBuffer(b) && b.length > max ? null : b;
}
const json = b => { if (b && typeof b === 'object' && !Buffer.isBuffer(b)) return b; try { return JSON.parse(b.toString()) || {}; } catch { return {}; } };

// The nightly loader's key is 32 random bytes. Only its hash is kept here; clear the hash to switch the key off.
function isUploader(uploadHash, header) {
  const m = /^Bearer ([a-f0-9]{64})$/.exec(header || '');
  return !!m && /^[a-f0-9]{64}$/.test(uploadHash || '') && crypto.timingSafeEqual(hash(m[1]), Buffer.from(uploadHash, 'hex'));
}

function createHandler({ blob: loadBlob, env = process.env, delay = 1000, uploadHash = '' }) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noimageindex');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    const send = (status, data) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(data)); };
    const cookie = (value, age) => res.setHeader('Set-Cookie', `postkit=${value}; Path=/api/post-kit; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`);
    try {
      const c = config(env);
      if (!c) return send(503, { error: 'setup' });
      const q = new URL(req.url, 'https://post-kit.invalid').searchParams, action = q.get('action'), file = q.get('file');
      // Other sites can't send this header without permission, which they never get.
      if (req.method !== 'GET' && req.headers['x-post-kit'] !== '1') return send(403, { error: 'forbidden' });
      if (req.method === 'POST' && action === 'login') {
        const given = json(await bodyOf(req, 2000)).passcode;
        if (typeof given !== 'string' || !equal(given, c.passcode)) {
          await new Promise(r => setTimeout(r, delay));
          return send(401, { error: 'passcode' });
        }
        cookie(makeSession(c), DAYS * 86400);
        return send(200, { ok: true });
      }
      const owner = checkSession(c, req.headers.cookie);
      // The uploader can list ids, add new posts and reword unscheduled ones. It can't read media or captions, replace media, mark or delete.
      const uploader = !owner && isUploader(uploadHash, req.headers.authorization)
        && ((req.method === 'GET' && action === 'known') || (req.method === 'PUT' && !!file) || (req.method === 'POST' && ['add', 'reword'].includes(action)));
      if (!owner && !uploader) return send(401, { error: 'signin' });

      const blob = await loadBlob();
      const read = async (name, empty) => {
        const r = await blob.get(PREFIX + name, { access: 'private', useCache: false });
        return r?.statusCode === 200 ? JSON.parse(await new Response(r.stream).text()) : empty;
      };
      const put = (name, data, contentType) => blob.put(PREFIX + name, data, { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType, cacheControlMaxAge: 60 });
      const write = (name, v) => put(name, JSON.stringify(v), 'application/json');
      const drop = async posts => { const f = posts.flatMap(filesOf).map(n => `${PREFIX}files/${n}`); if (f.length) await blob.del(f); };

      const known = async () => {
        const [posts, state] = await Promise.all([read('posts.json', []), read('state.json', {})]);
        return { ...Object.fromEntries(posts.map(p => [p.id, 'ready'])), ...state };
      };
      if (req.method === 'GET' && action === 'known') {
        const posts = await read('posts.json', []);
        return send(200, { known: await known(), wording: Object.fromEntries(posts.map(p => [p.id, wording(p)])) });
      }
      if (req.method === 'GET' && action === 'posts') {
        const [posts, state] = await Promise.all([read('posts.json', []), read('state.json', {})]);
        return send(200, { posts: posts.map(p => ({ ...p, caption: trimTags(p.caption) })), state });
      }
      if (req.method === 'GET' && file) {
        if (!FILE.test(file)) return send(404, { error: 'missing' });
        const r = await blob.get(`${PREFIX}files/${file}`, { access: 'private', useCache: false });
        if (r?.statusCode !== 200) return send(404, { error: 'missing' });
        const bytes = Buffer.from(await new Response(r.stream).arrayBuffer());
        res.setHeader('Content-Type', file.endsWith('.thumb') ? 'image/jpeg' : 'application/octet-stream');
        res.statusCode = 200;
        return res.end(bytes);
      }
      if (req.method === 'PUT' && file) {
        if (!FILE.test(file)) return send(400, { error: 'name' });
        if (uploader && file.replace(/\.[^.]+$/, '') in await known()) return send(409, { error: 'exists' });
        const bytes = await bodyOf(req, PART);
        if (!Buffer.isBuffer(bytes) || !bytes.length) return send(413, { error: 'size' });
        await put(`files/${file}`, bytes, file.endsWith('.thumb') ? 'image/jpeg' : 'application/octet-stream');
        return send(200, { ok: true });
      }
      if (req.method !== 'POST') return send(404, { error: 'missing' });
      if (action === 'logout') { cookie('', 0); return send(200, { ok: true }); }
      const body = json(await bodyOf(req, 1000000));
      if (action === 'mark') {
        if (!ID.test(body.id)) return send(400, { error: 'id' });
        const state = await read('state.json', {});
        if (body.done) state[body.id] = 'done'; else delete state[body.id];
        await write('state.json', state);
        // Scheduled posts stay reachable for a few days, then their media is cleared out.
        const [posts, times] = await Promise.all([read('posts.json', []), read('done.json', {})]);
        const now = Date.now(), next = {};
        for (const p of posts) if (state[p.id] === 'done') next[p.id] = p.id === body.id ? now : times[p.id] || now;
        const old = posts.filter(p => next[p.id] && now - next[p.id] > KEEP_DONE);
        for (const p of old) delete next[p.id];
        if (old.length) await write('posts.json', posts.filter(p => !old.includes(p)));
        await write('done.json', next);
        await drop(old);
        return send(200, { state });
      }
      if (action === 'remove') {
        const [posts, state] = await Promise.all([read('posts.json', []), read('state.json', {})]);
        const gone = posts.filter(p => p.id === body.id);
        if (!gone.length) return send(404, { error: 'missing' });
        state[body.id] = 'removed';
        await write('state.json', state);
        await write('posts.json', posts.filter(p => p.id !== body.id));
        await drop(gone);
        return send(200, { ok: true });
      }
      if (action === 'reword') {
        const [posts, state] = await Promise.all([read('posts.json', []), read('state.json', {})]);
        const i = posts.findIndex(p => p.id === body.id);
        if (i < 0 || body.id in state) return send(409, { error: 'scheduled' });
        const { screenText, ...rest } = posts[i];
        const next = cleanPost({ ...rest, title: body.title, caption: body.caption, screenText: body.screenText });
        if (!next) return send(400, { error: 'posts' });
        posts[i] = next;
        await write('posts.json', posts);
        return send(200, { ok: true });
      }
      if (action === 'add') {
        const fresh = Array.isArray(body.posts) ? body.posts.slice(0, 200).map(cleanPost) : [];
        if (!fresh.length || fresh.includes(null)) return send(400, { error: 'posts' });
        const [posts, state] = await Promise.all([read('posts.json', []), read('state.json', {})]);
        const ids = new Set(fresh.map(p => p.id));
        if (uploader) {
          if (posts.some(p => ids.has(p.id)) || [...ids].some(id => id in state)) return send(409, { error: 'exists' });
          await write('posts.json', [...posts, ...fresh]);
          return send(200, { ok: true });
        }
        // Posts already scheduled are cleared out to make room; their ids are remembered.
        const finished = posts.filter(p => state[p.id] === 'done' && !ids.has(p.id));
        for (const id of ids) delete state[id];
        await write('posts.json', [...posts.filter(p => !ids.has(p.id) && !finished.includes(p)), ...fresh]);
        await write('state.json', state);
        await drop(finished);
        return send(200, { ok: true });
      }
      return send(404, { error: 'missing' });
    } catch {
      // Never expose storage details.
      if (!res.headersSent) send(503, { error: 'storage' }); else res.end();
    }
  };
}
module.exports = { createHandler, config, makeSession, checkSession, cleanPost, trimTags, PART };
