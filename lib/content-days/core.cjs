'use strict';
const crypto = require('node:crypto');
const shared = require('../consultation-funnel/core.cjs');
const SOURCE = 'Content Days — First Look Sessions';
const TAG = 'content-days-application-2026-12';
const PREFIX = 'MAB_CONTENT_DAYS_V1 ';
const OFFER_VERSION = '2026-12-10-complimentary-v3';
const OFFER = Object.freeze({regularBookingRetainer:499,sessionRetainer:0,bookingRetainerWaived:true,deposit:99,credit:99,creditAppliesTo:'any images purchased from the shoot',hairMakeup:'separate',products:'separate'});
const CONCERNS = ['weight','age','representation','beauty','motherhood','accessibility','other'];
const { PublicError, config, ready, createApi } = shared;
function name(value, label) {
 const v = typeof value === 'string' ? value.trim().replace(/\s+/g,' ') : '';
 if (!v || v.length > 80 || /[<>\x00-\x1f]/.test(v)) throw new PublicError(`Please enter your ${label}.`);
 return v;
}
function validate(input, now = new Date()) {
 if (input.offerVersion !== OFFER_VERSION) throw new PublicError('This offer has been updated. Please refresh the page to review the current session details before submitting.');
 const email = shared.email(input.email);
 const firstName = name(input.firstName, 'first name'), lastName = name(input.lastName, 'last name');
 const digits = typeof input.phone === 'string' ? input.phone.replace(/\D/g,'') : '';
 const phone = digits.length === 10 ? '+1'+digits : digits.length === 11 && digits[0] === '1' ? '+'+digits : '';
 if (!phone) throw new PublicError('Please enter a valid 10-digit US or Canadian phone number.');
 const birthday = typeof input.birthday === 'string' ? input.birthday.trim() : '';
 if (birthday) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthday)) throw new PublicError('Please check your birthday.');
  const date = new Date(birthday+'T12:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== birthday || +birthday.slice(0,4) < 1900) throw new PublicError('Please check your birthday.');
  const today = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Indiana/Indianapolis',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
  const cutoff = (Number(today.slice(0,4))-18)+today.slice(4);
  if (birthday > cutoff) throw new PublicError('First Look Sessions are for adults 18 and older.');
 }
 if (!['yes','maybe','no'].includes(input.sharing)) throw new PublicError('Please tell us how you feel about behind-the-scenes filming.');
 if (!Array.isArray(input.concerns) || !input.concerns.length || input.concerns.length > 7 || input.concerns.some(x => !CONCERNS.includes(x))) throw new PublicError('Please choose at least one answer to “Which of these sound familiar?”');
 const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
 if (!reason || reason.length > 4000 || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(reason)) throw new PublicError('Please tell us why you would like to take part (up to 4,000 characters).');
 if (input.adult !== true || input.agreement !== true || input.contactConsent !== true) throw new PublicError('Please confirm your age, the campaign details, and permission to contact you.');
 if (typeof input.captureId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.captureId)) throw new PublicError('Please reload the page and try again.');
 return {firstName,lastName,email,phone,birthday,sharing:input.sharing,concerns:[...new Set(input.concerns)].sort(),reason,adult:true,agreement:true,contactConsent:true};
}
function createService(c, api, now = () => new Date()) {
 async function readContact(id, data) {
  const p = (await api('/contacts/'+id)).contact;
  if (!p || p.locationId !== c.location || p.email?.toLowerCase() !== data.email || p.firstName !== data.firstName || p.lastName !== data.lastName || String(p.phone).replace(/\D/g,'') !== data.phone.replace(/\D/g,'')) throw Error('Application contact could not be verified');
  return p;
 }
 async function save(input) {
  const data = validate(input, now());
  // This campaign only captures an application. No messages, appointments,
  // follow-up enrollments, or opt-out changes are made here.
  const upsert = await api('/contacts/upsert','POST',{locationId:c.location,firstName:data.firstName,lastName:data.lastName,email:data.email,phone:data.phone,source:SOURCE,createNewIfDuplicateAllowed:false});
  const id = upsert.contact?.id;
  if (typeof id !== 'string' || !/^[\w-]{8,80}$/.test(id)) throw Error('Application contact could not be verified');
  let contact = await readContact(id,data);
  const applicationId = crypto.createHmac('sha256',c.key).update(JSON.stringify([id,input.captureId,OFFER_VERSION,data])).digest('hex');
  const notes = (await api('/contacts/'+id+'/notes')).notes || [];
  let record;
  for (const note of notes) {
   if (!note.body?.startsWith(PREFIX)) continue;
   try {
    const prior = JSON.parse(note.body.slice(PREFIX.length));
    if (prior.applicationId === applicationId) { record = prior; break; }
   } catch (_) { /* Preserve unrelated notes. */ }
  }
  if (!record) {
   record = {applicationId,campaign:SOURCE,submittedAt:now().toISOString(),offer:{...OFFER},answers:data,consentVersion:OFFER_VERSION,status:'application received; not a booking'};
   const body = PREFIX+JSON.stringify(record);
   const response = await api('/contacts/'+id+'/notes','POST',{title:'First Look Sessions — application',body});
   if (!response.note?.id) throw Error('Application note could not be verified');
   const checked = await api('/contacts/'+id+'/notes/'+encodeURIComponent(response.note.id));
   if (checked.note?.body !== body) throw Error('Application note could not be verified');
  }
  if (!contact.tags?.includes(TAG)) {
   await api('/contacts/'+id+'/tags','POST',{tags:[TAG]});
   contact = await readContact(id,data);
   if (!contact.tags?.includes(TAG)) throw Error('Application tag could not be verified');
  }
  return {ok:true,saved:'application',applicationId,submittedAt:record.submittedAt};
 }
 return {save};
}
module.exports = {SOURCE,TAG,PREFIX,CONCERNS,OFFER_VERSION,OFFER,PublicError,config,ready,createApi,validate,createService};
