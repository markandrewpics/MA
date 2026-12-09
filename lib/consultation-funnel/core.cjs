'use strict';
const crypto = require('node:crypto');
const LOCATION = 'Q6lVK1sfocdqesjFfFhK';
const CAPTURED = 'paid-ad-consultation-email-captured-2026-11-30';
const CAMPAIGNS = Object.freeze({
  'american-beauty': { source: 'American Beauty — two-step consultation', calendar: 'KIyfGdgoHpYfmvouiUQ8' },
  '50-off-boudoir': { source: '50% Off Boudoir — two-step consultation', calendar: 'ZrkvHT5lRBPoZ3OMO5tz' },
  'birthday-boudoir': { source: 'Birthday Boudoir — two-step consultation', calendar: 'HP7YoaC2rei54IMy7utb' },
});
const BOOKED = ['american-beauty-consult-booked', '50-off-boudoir-consult-booked', 'birthday-boudoir-consult-booked'];
class PublicError extends Error { constructor(message, status = 400) { super(message); this.status = status; } }
function config(env = process.env) {
  return { token: env.PHOTO_GHL_TOKEN, key: env.PHOTO_LINK_SECRET, location: env.PHOTO_GHL_LOCATION || LOCATION };
}
function ready(c) { return Boolean(c.token && c.key?.length >= 32 && c.location === LOCATION); }
function campaign(slug) {
  if (typeof slug !== 'string' || !Object.hasOwn(CAMPAIGNS, slug)) throw new PublicError('Please open one of our consultation pages.');
  return CAMPAIGNS[slug];
}
function email(value) {
  const v = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (v.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v)) throw new PublicError('Please enter a valid email address.');
  return v;
}
function firstName(value) {
  const v = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (!v || v.length > 80 || /[<>\x00-\x1f]/.test(v)) throw new PublicError('Please enter your first name.');
  return v;
}
function key(c) { return crypto.createHmac('sha256', c.key).update('paid-ad-consultation-step-session:v1').digest(); }
function issueSession(id, address, slug, c, now = Date.now()) {
  const iv = crypto.randomBytes(12), cipher = crypto.createCipheriv('aes-256-gcm', key(c), iv);
  const data = { id, email: address, campaign: slug, purpose: 'consultation-name', exp: now + 2 * 60 * 60 * 1000 };
  const body = Buffer.concat([cipher.update(JSON.stringify(data)), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}
function readSession(value, c, now = Date.now()) {
  try {
    if (typeof value !== 'string' || value.length > 2000 || !/^[A-Za-z0-9_-]+$/.test(value)) throw Error();
    const b = Buffer.from(value, 'base64url');
    if (b.length < 30) throw Error();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key(c), b.subarray(0, 12));
    decipher.setAuthTag(b.subarray(12, 28));
    const p = JSON.parse(Buffer.concat([decipher.update(b.subarray(28)), decipher.final()]).toString());
    if (p.purpose !== 'consultation-name' || !Number.isFinite(p.exp) || p.exp <= now || p.exp > now + 2 * 60 * 60 * 1000 || !/^[\w-]{8,80}$/.test(p.id)) throw Error();
    campaign(p.campaign); email(p.email); return p;
  } catch { throw new PublicError('Please enter your email again to continue. Your earlier details are still saved.', 401); }
}
function optedOut(p) {
  const status = p.dndSettings?.email?.status || p.dndSettings?.Email?.status;
  return p.dnd === true || ['active', 'permanent', 'true'].includes(String(status).toLowerCase());
}
function createApi(c, fetcher = fetch) {
  return async (path, method = 'GET', body) => {
    const r = await fetcher('https://services.leadconnectorhq.com' + path, {
      method, headers: { Authorization: `Bearer ${c.token}`, Version: 'v3', 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) throw new Error(`CRM request failed (${r.status})`);
    return r.status === 204 ? {} : r.json();
  };
}
function createService(c, api, now = () => Date.now()) {
  async function receipt(id, input) {
    const requestId = input.captureId || crypto.randomUUID();
    if (!/^[0-9a-f-]{36}$/i.test(requestId)) throw new PublicError('Please reload this page and try again.');
    // Bind the retry key to this contact and campaign. Notes contain no contact
    // answers, and duplicate notes after a transport timeout share one key.
    const captureId = crypto.createHmac('sha256', c.key).update([id, input.campaign, requestId].join(':')).digest('hex');
    const prefix = 'MAB_CAPTURE_V1 ';
    const notes = (await api('/contacts/' + id + '/notes')).notes || [];
    for (const note of notes) {
      if (!note.body?.startsWith(prefix)) continue;
      try {
        const prior = JSON.parse(note.body.slice(prefix.length));
        if (prior.captureId === captureId && prior.campaign === input.campaign) return prior;
      } catch (_) { /* Ignore unrelated or malformed notes. */ }
    }
    const data = { captureId, campaign: input.campaign, landingVariant: input.landingVariant || 'original', capturedAt: new Date(now()).toISOString(), verification: input.verification === true, saved: 'details' };
    const body = prefix + JSON.stringify(data);
    const result = await api('/contacts/' + id + '/notes', 'POST', { title: 'Website consultation capture' + (data.verification ? ' — EXCLUDED TEST' : ''), body });
    if (!result.note?.id) throw Error('Capture receipt could not be verified');
    const checked = await api('/contacts/' + id + '/notes/' + encodeURIComponent(result.note.id));
    if (checked.note?.body !== body) throw Error('Capture receipt could not be verified');
    return data;
  }
  async function contact(id, address) {
    const p = (await api('/contacts/' + encodeURIComponent(id))).contact;
    if (!p || p.locationId !== c.location || p.email?.toLowerCase() !== address) throw Error('Contact save could not be verified');
    return p;
  }
  async function saveContact(input, includeName = false) {
    const item = campaign(input.campaign), address = email(input.email);
    if (input.landingVariant !== undefined && !['original', 'expanded'].includes(input.landingVariant)) throw new PublicError('Please reload this page and try again.');
    const name = includeName ? firstName(input.firstName) : undefined;
    if (input.captureId !== undefined && !/^[0-9a-f-]{36}$/i.test(input.captureId)) throw new PublicError('Please reload this page and try again.');
    // A combined form saves both answers in one upsert. Legacy email-only
    // requests from already-open pages still preserve existing names.
    const response = await api('/contacts/upsert', 'POST', { locationId: c.location, email: address, source: item.source, ...(includeName ? { firstName: name } : {}), createNewIfDuplicateAllowed: false });
    const id = response.contact?.id;
    if (typeof id !== 'string' || !/^[\w-]{8,80}$/.test(id)) throw Error('Contact save could not be verified');
    let p = await contact(id, address);
    if (p.source !== item.source) throw Error('Campaign save could not be verified');
    if (includeName && p.firstName !== name) throw Error('Name save could not be verified');
    const capture = includeName ? await receipt(id, input) : undefined;
    // One persistent marker enrolls only this submitted lead. Native workflow
    // re-entry is also disabled. Never reset opt-outs or existing booking tags.
    if (!optedOut(p) && !BOOKED.some(t => p.tags?.includes(t)) && !p.tags?.includes(CAPTURED)) {
      await api('/contacts/' + id + '/tags', 'POST', { tags: [CAPTURED] });
      p = await contact(id, address);
      if (!p.tags?.includes(CAPTURED)) throw Error('Follow-up registration could not be verified');
      if (p.source !== item.source || (includeName && p.firstName !== name)) throw Error('Contact save could not be verified');
    }
    if (includeName) return { ok: true, saved: 'details', calendar: item.calendar, capture: { id: capture.captureId, capturedAt: capture.capturedAt } };
    return { ok: true, saved: 'email', session: issueSession(id, address, input.campaign, c, now()) };
  }
  const saveEmail = input => saveContact(input);
  const saveDetails = input => saveContact(input, true);
  async function saveName(input) {
    const p = readSession(input.session, c, now()), name = firstName(input.firstName);
    if (input.campaign !== p.campaign) throw new PublicError('Please continue on the page where you entered your email.', 401);
    await contact(p.id, p.email);
    await api('/contacts/' + p.id, 'PUT', { firstName: name });
    const saved = await contact(p.id, p.email);
    if (saved.firstName !== name) throw Error('Name save could not be verified');
    return { ok: true, saved: 'firstName', calendar: CAMPAIGNS[p.campaign].calendar };
  }
  return { saveEmail, saveName, saveDetails };
}
module.exports = { config, ready, CAMPAIGNS, CAPTURED, BOOKED, PublicError, email, firstName, issueSession, readSession, optedOut, createApi, createService };
