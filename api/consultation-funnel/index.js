'use strict';
const core = require('../../lib/consultation-funnel/core.cjs');
const attempts = new Map();
function limited(ip) {
  const now = Date.now();
  for (const [k, v] of attempts) if (v.until <= now) attempts.delete(k);
  if (attempts.size > 10000) return true;
  const r = attempts.get(ip) || { count: 0, until: now + 600000 };
  r.count++; attempts.set(ip, r); return r.count > 60;
}
function makeHandler(env = process.env, apiFactory = core.createApi) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const c = core.config(env);
    if (req.method === 'GET' && req.query?.action === 'health') return res.status(200).json({ ready: core.ready(c) });
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Please use the consultation form.' }); }
    if (!['https://www.markandrewboudoir.com', 'https://markandrewboudoir.com'].includes(req.headers.origin) || !String(req.headers['content-type'] || '').startsWith('application/json')) return res.status(403).json({ error: 'Please use the consultation form on our website.' });
    let body;
    try {
      body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!body || Array.isArray(body) || Buffer.byteLength(JSON.stringify(body)) > 4096) throw Error();
    } catch { return res.status(400).json({ error: 'Please check your answer and try again.' }); }
    if (body.website || !['details', 'email', 'name'].includes(body.step)) return res.status(400).json({ error: 'Please check your details and try again.' });
    const ip = String(req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
    if (limited(ip)) return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes, then click Next again.' });
    if (!core.ready(c)) return res.status(503).json({ error: 'We couldn’t save your answer just now. Please try again shortly.' });
    try {
      const service = core.createService(c, apiFactory(c));
      const result = body.step === 'details' ? await service.saveDetails(body) : body.step === 'email' ? await service.saveEmail(body) : await service.saveName(body);
      return res.status(200).json(result);
    } catch (e) {
      return res.status(e instanceof core.PublicError ? e.status : 503).json({ error: e instanceof core.PublicError ? e.message : 'We couldn’t confirm that your answer was saved. Please click Next to try again.' });
    }
  };
}
module.exports = makeHandler();
module.exports.makeHandler = makeHandler;
