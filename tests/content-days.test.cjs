'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../lib/content-days/core.cjs');
const {makeHandler} = require('../api/content-days/index.js');
const c = core.config({PHOTO_GHL_TOKEN:'test',PHOTO_LINK_SECRET:'x'.repeat(32)});
const input = {offerVersion:core.OFFER_VERSION,firstName:'Application',lastName:'Test',email:'application@example.invalid',phone:'202-555-0199',birthday:'1990-01-01',sharing:'maybe',concerns:['other'],reason:'Verification only.',adult:true,agreement:true,contactConsent:true,captureId:'5ab125cd-960b-47cd-aa9b-3517108eb1ae'};
function fixture({wrongNote=false,failTag=false}={}) {
 const p = {id:'contact-test-1234',locationId:c.location,tags:['existing-tag'],dnd:true,dndSettings:{SMS:{status:'active'}}};
 const notes=[]; const calls=[];
 async function api(path,method='GET',body) {
  calls.push({path,method,body});
  if (path==='/contacts/upsert') { Object.assign(p,body); return {contact:{...p}}; }
  if (path==='/contacts/'+p.id) return {contact:{...p}};
  if (path.endsWith('/notes') && method==='GET') return {notes:[...notes]};
  if (path.endsWith('/notes') && method==='POST') { const note={id:'note-'+notes.length,...body}; notes.push(note); return {note}; }
  if (path.includes('/notes/')) return {note:wrongNote ? {body:'wrong'} : notes.find(n=>path.endsWith(n.id))};
  if (path.endsWith('/tags')) { if (failTag) throw Error('unavailable'); p.tags=[...p.tags,...body.tags];return {}; }
  throw Error('Unexpected request: '+path);
 }
 return {p,notes,calls,service:core.createService(c,api,()=>new Date('2026-12-10T18:00:00Z')),api};
}
test('application saves every answer, verifies receipt and preserves opt-outs',async()=>{
 const f=fixture();const result=await f.service.save(input);assert.equal(result.saved,'application');
 const saved=JSON.parse(f.notes[0].body.slice(core.PREFIX.length));
 assert.deepEqual(saved.answers,core.validate(input));assert.equal(saved.offer.sessionRetainer,0);assert.equal(saved.offer.regularBookingRetainer,499);assert.equal(saved.offer.deposit,99);assert.equal(saved.offer.credit,99);assert.equal(saved.offer.creditAppliesTo,'any images purchased from the shoot');assert.equal(saved.offer.collectionCredit,undefined);assert.equal(saved.consentVersion,core.OFFER_VERSION);assert.equal(f.p.dnd,true);assert.equal(f.p.dndSettings.SMS.status,'active');assert(f.p.tags.includes('existing-tag'));
 assert(!f.calls.some(x=>/conversations|appointments|workflows/.test(x.path)));assert(!JSON.stringify(result).includes(input.email));
});
test('a retry reuses the verified application and never duplicates its note or tag',async()=>{const f=fixture();const a=await f.service.save(input);const b=await f.service.save(input);assert.deepEqual(a,b);assert.equal(f.notes.length,1);assert.equal(f.calls.filter(x=>x.path.endsWith('/tags')).length,1);});
test('changed answers with the same request key retain a separate complete receipt',async()=>{const f=fixture();const a=await f.service.save(input);const b=await f.service.save({...input,reason:'A revised answer.'});assert.notEqual(a.applicationId,b.applicationId);assert.equal(f.notes.length,2);});
test('does not claim success when receipt readback fails',async()=>{const f=fixture({wrongNote:true});await assert.rejects(f.service.save(input),/note could not be verified/);assert(!f.p.tags.includes(core.TAG));});
test('does not claim success when application tagging fails',async()=>{const f=fixture({failTag:true});await assert.rejects(f.service.save(input),/unavailable/);assert.equal(f.notes.length,1);});
test('requires valid contact data and all three confirmations before CRM writes',async()=>{for(const patch of [{email:'bad'},{phone:'12'},{firstName:''},{lastName:''},{adult:false},{agreement:false},{contactConsent:false},{sharing:'invalid'},{concerns:[]},{concerns:['unrecognized']},{reason:''},{captureId:'bad'}]){const f=fixture();await assert.rejects(f.service.save({...input,...patch}),core.PublicError);assert.equal(f.calls.length,0);}});
test('rejects underage and impossible birthdays and accepts 18 today',()=>{const now=new Date('2026-12-10T18:00:00Z');assert.throws(()=>core.validate({...input,birthday:'2008-12-11'},now),/18/);assert.throws(()=>core.validate({...input,birthday:'2000-02-31'},now),/birthday/);assert.equal(core.validate({...input,birthday:'2008-12-10'},now).birthday,'2008-12-10');assert.equal(core.validate({...input,birthday:''},now).birthday,'');});
function res(){return {headers:{},setHeader(k,v){this.headers[k]=v;},status(n){this.code=n;return this;},json(o){this.body=o;return this;}};}
test('endpoint rejects foreign origins, bots and oversized payloads without CRM calls',async()=>{let calls=0;const h=makeHandler({PHOTO_GHL_TOKEN:'test',PHOTO_LINK_SECRET:'x'.repeat(32)},()=>{calls++;return async()=>{};});for(const req of [{method:'POST',headers:{origin:'https://example.com','content-type':'application/json'},body:input},{method:'POST',headers:{origin:'https://www.markandrewboudoir.com','content-type':'application/json'},body:{...input,website:'spam'}},{method:'POST',headers:{origin:'https://www.markandrewboudoir.com','content-type':'application/json'},body:{...input,reason:'a'.repeat(17000)}}]){const r=res();await h(req,r);assert([400,403].includes(r.code));}assert.equal(calls,0);});
test('endpoint reports unavailable service without dropping into success',async()=>{const r=res();await makeHandler({})({method:'POST',headers:{origin:'https://www.markandrewboudoir.com','content-type':'application/json'},body:input},r);assert.equal(r.code,503);assert.equal(r.body.ok,undefined);});
test('valid endpoint request only succeeds after contact, note and tag verification',async()=>{const f=fixture();const r=res();await makeHandler({PHOTO_GHL_TOKEN:'test',PHOTO_LINK_SECRET:'x'.repeat(32)},()=>f.api)({method:'POST',headers:{origin:'https://www.markandrewboudoir.com','content-type':'application/json'},body:input},r);assert.equal(r.code,200);assert.equal(r.body.saved,'application');assert.equal(f.notes.length,1);assert.equal(r.headers['Cache-Control'],'private, no-store');});

test('outdated offer consent is rejected before any CRM writes',async()=>{for(const version of [undefined,'2026-12-10','2026-12-10-complimentary-v2']){const f=fixture();await assert.rejects(f.service.save({...input,offerVersion:version}),/offer has been updated/);assert.equal(f.calls.length,0);}});
