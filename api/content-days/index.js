'use strict';
const core = require('../../lib/content-days/core.cjs');
const attempts = new Map();
function limited(ip) {
 const now = Date.now();
 for (const [key,value] of attempts) if (value.until <= now) attempts.delete(key);
 if (attempts.size >= 10000) return true;
 const row = attempts.get(ip) || {count:0,until:now+600000}; row.count++; attempts.set(ip,row);
 return row.count > 15;
}
function makeHandler(env = process.env, apiFactory = core.createApi) {
 return async (req,res) => {
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Robots-Tag','noindex, nofollow');
  const c = core.config(env);
  if (req.method === 'GET' && req.query?.action === 'health') return res.status(200).json({ready:core.ready(c)});
  if (req.method !== 'POST') { res.setHeader('Allow','POST'); return res.status(405).json({error:'Please use the application form.'}); }
  if (!['https://www.markandrewboudoir.com','https://markandrewboudoir.com'].includes(req.headers.origin) || !String(req.headers['content-type'] || '').startsWith('application/json')) return res.status(403).json({error:'Please use the application form on our website.'});
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; if (!body || Array.isArray(body) || Buffer.byteLength(JSON.stringify(body)) > 16384) throw Error(); }
  catch { return res.status(400).json({error:'Please check your answers and try again.'}); }
  if (body.website) return res.status(400).json({error:'Please check your answers and try again.'});
  const ip = String(req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
  if (limited(ip)) return res.status(429).json({error:'Please wait a few minutes before trying again.'});
  if (!core.ready(c)) return res.status(503).json({error:'The application service is temporarily unavailable. Please try again shortly.'});
  try { return res.status(200).json(await core.createService(c,apiFactory(c)).save(body)); }
  catch (error) { return res.status(error instanceof core.PublicError ? error.status : 503).json({error:error instanceof core.PublicError ? error.message : 'We couldn’t confirm your application was saved. Your answers are still here. Please try again.'}); }
 };
}
module.exports = makeHandler();
module.exports.makeHandler = makeHandler;
