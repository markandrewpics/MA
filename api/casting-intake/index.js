'use strict';
// Only the early contact step. Completed quizzes and private inquiries use
// their own native HighLevel submission records, never this endpoint.
const {config,ready,createApi,firstName,email,PublicError} = require('../../lib/consultation-funnel/core.cjs');
const FORM_ORIGIN = 'https://link.disruptormarketing.io';
const STARTED = 'l0QjW3CNYE6uUOqpjcNv';
const choices = {
 pending: 'No contact permission yet',
 results: 'Selection updates only',
 offers: 'Selection updates and studio promotions'
};
function makeHandler(env = process.env, apiFactory = createApi) {
 const attempts = new Map();
 return async (req,res)=>{
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Vary','Origin');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Robots-Tag','noindex, nofollow');
  const c = config(env);
  if (req.method==='GET' && req.query?.action==='health') return res.status(200).json({ready:ready(c)});
  if (req.headers.origin!==FORM_ORIGIN) return res.status(403).json({ok:false});
  res.setHeader('Access-Control-Allow-Origin',FORM_ORIGIN);
  if (req.method==='OPTIONS') {
   res.setHeader('Access-Control-Allow-Methods','POST');
   res.setHeader('Access-Control-Allow-Headers','Content-Type');
   res.setHeader('Access-Control-Max-Age','600');
   return res.status(204).end();
  }
  if (req.method!=='POST') return res.status(405).json({ok:false});
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')) return res.status(415).json({ok:false});
  const now=Date.now(), ip=String(req.headers['x-forwarded-for']||'unknown').split(',')[0].trim();
  for(const [key,item] of attempts) if(item.until<=now) attempts.delete(key);
  const item=attempts.get(ip)||{until:now+600000,hits:0};
  if(++item.hits>60 || attempts.size>10000) return res.status(429).json({ok:false});
  attempts.set(ip,item);
  if(!ready(c)) return res.status(503).json({ok:false});
  let body;
  try {
   body=typeof req.body==='string'?JSON.parse(req.body):req.body;
   if (!body || Array.isArray(body) || Object.keys(body).sort().join(',')!=='email,firstName,preference' ||
       typeof body.preference!=='string' || !Object.hasOwn(choices,body.preference) ||
       Buffer.byteLength(JSON.stringify(body))>1200) throw Error();
  }catch{return res.status(400).json({ok:false});}
  try {
   const name=firstName(body.firstName),address=email(body.email);
   const value=[new Date(now).toISOString(),choices[body.preference],name].join(' · ');
   const api=apiFactory(c);
   // Match by email. Preserve established names, sources, phone numbers,
   // completed quiz fields and suppression settings on returning contacts.
   const result=await api('/contacts/upsert','POST',{
    locationId:c.location,email:address,createNewIfDuplicateAllowed:false,
    customFields:[{id:STARTED,field_value:value}]
   });
   const id=result.contact?.id;
   if(typeof id!=='string'||!/^[-\w]{8,80}$/.test(id)) throw Error();
   const path='/contacts/'+id;
   async function read() {
    const p=(await api(path)).contact;
    if(p?.id!==id || p.locationId!==c.location || p.email?.toLowerCase()!==address ||
       !p.customFields?.some(f=>f.id===STARTED && f.value===value)) throw Error();
    return p;
   }
   const contact=await read();
   if(!contact.firstName?.trim()){
    await api(path,'PUT',{firstName:name});
    if(!(await read()).firstName?.trim()) throw Error();
   }
   return res.status(200).json({ok:true});
  }catch(e){
   return res.status(e instanceof PublicError?400:503).json({ok:false});
  }
 };
}
module.exports=makeHandler();
module.exports.makeHandler=makeHandler;
