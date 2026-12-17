const {test}=require('node:test');
const assert=require('node:assert/strict');
const {makeHandler}=require('../api/casting-intake/index.js');
const locationId='Q6lVK1sfocdqesjFfFhK';
const env={PHOTO_GHL_TOKEN:'test',PHOTO_LINK_SECRET:'x'.repeat(32)};
const input={firstName:'Test',email:'TEST@example.invalid',preference:'pending'};
const headers={origin:'https://link.disruptormarketing.io','content-type':'application/json'};
const req={method:'POST',headers,body:input};
async function run(handler,opts={}){
 const res={headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(s){this.data=s},end(){}};
 await handler({...req,...opts},res);return res;
}
test('quiz details can save without an entry or a marketing choice',async ()=>{
 let calls=[],row={id:'exampleid',locationId};
 const handler=makeHandler(env,()=>async (path,method,body)=>{
  calls.push([path,method,body]);
  if(path==='/contacts/upsert'){
   Object.assign(row,{email:body.email,customFields:body.customFields.map(f=>({id:f.id,value:f.field_value}))});
  }else if(method==='PUT') Object.assign(row,body);
  return {contact:row};
 });
 const r=await run(handler);assert.equal(r.code,200);assert.deepEqual(r.data,{ok:true});
 assert.deepEqual(calls.map(c=>c[0]),['/contacts/upsert','/contacts/exampleid','/contacts/exampleid','/contacts/exampleid']);
 assert.deepEqual(Object.keys(calls[0][2]).sort(),['createNewIfDuplicateAllowed','customFields','email','locationId']);
 assert.deepEqual(calls[2][2],{firstName:'Test'});
 assert.match(row.customFields[0].value,/No contact permission yet/);
 row.firstName='Existing';row.dnd=true;
 for(const [preference,expected] of [['results','Selection updates only'],['offers','Selection updates and studio promotions']]){
  calls=[];assert.equal((await run(handler,{body:{...input,preference}})).code,200);
  assert.equal(calls.length,2);assert.equal(row.firstName,'Existing');assert.equal(row.dnd,true);
  assert.ok(row.customFields[0].value.includes(expected));
 }
});
test('early contact endpoint limits origin, payload and fields before any writes',async ()=>{
 let writes=0;const h=makeHandler(env,()=>()=>{writes++});
 const pre=await run(h,{method:'OPTIONS'});assert.equal(pre.code,204);assert.equal(pre.headers['Access-Control-Allow-Origin'],headers.origin);
 for(const opts of [{headers:{...headers,origin:'https://wrong.invalid'}},{headers:{origin:headers.origin}}, {body:'bad'}, {body:{...input,firstName:''}},{body:{...input,email:'bad'}},{body:{...input,preference:'yes'}},{body:{...input,tags:['submitted']}},{body:{...input,phone:'123'}}]){
  assert.ok((await run(h,opts)).code>=400);
 }
 assert.equal(writes,0);
});
test('no successful save claim on unverified receipt or a CRM error',async ()=>{
 for(const api of [async()=>({contact:{id:'exampleid',locationId}}),async()=>{throw Error('private')}]){
  const r=await run(makeHandler(env,()=>api));assert.equal(r.code,503);assert.deepEqual(r.data,{ok:false});
 }
});
