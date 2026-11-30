const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {aiRoute} = require('../lib/ai-routing.cjs');
const files = require('../lib/campus-gallery-smu-files.json');
const {handlerWith} = require('../api/campus-gallery-smu');
const route=(p,host='markandrew.ai')=>aiRoute(new URL(p,'https://'+host));
test('SMU and BC are isolated, unlisted and share style assets only', () => {
  for (const p of ['/campus/gallery/smu','/campus/gallery/smu/']) assert.deepEqual(route(p),{type:'rewrite',path:'/ai-site/campus-gallery-smu/index.html'});
  assert.equal(route('/campus/gallery/').path,'/ai-site/campus-gallery/index.html');
  assert.equal(route('/api/campus-gallery-smu-load').type,'not-found');
  assert.equal(route('/api/campus-gallery-smu','www.markandrewboudoir.com').type,'not-found');
  assert.equal(route('/ai-site/campus-gallery-smu/index.html').type,'not-found');
  assert.equal(route('/campus/gallery/smu/photos/private.jpg').type,'not-found');
  assert.equal(route('/api/campus-gallery-smu').type,'next');
});
test('all 98 edited portraits have a separate thumbnail and downloadable full-size image', () => {
  const html=fs.readFileSync('ai-site/campus-gallery-smu/index.html','utf8');
  assert.match(html,/SMU · NOVEMBER 21, 2026/);
  assert.match(html,/noindex,nofollow,noimageindex/);
  assert.doesNotMatch(html,/20261114|BOSTON COLLEGE/);
  assert.match(html,/download.download=links\[index\].dataset.file/);
  assert.equal(files.length,98);
  assert.equal(new Set(files).size,98);
  assert.deepEqual([...html.matchAll(/kind=photos&amp;file=([^"]+)/g)].map(m=>m[1]),files);
  assert.deepEqual([...html.matchAll(/kind=thumbs&amp;file=([^"]+)/g)].map(m=>m[1]),files);
});
test('read handler accepts only allowlisted names on the right host',async () => {
 let requested=[];
 const handler=handlerWith(async(path,opts)=>{requested.push([path,opts.access]); return {statusCode:200,stream:new ReadableStream()};});
 for(const [file,host,expected] of [[files.at(0),'markandrew.ai',200],['20261114-6X0A3484.jpg','markandrew.ai',404],[files.at(0),'www.markandrewboudoir.com',404]]){
   const res={setHeader(){},end(){}};
   await handler({method:'HEAD',headers:{host},url:'/api/campus-gallery-smu?kind=photos&file='+file},res);
   assert.equal(res.statusCode,expected);
 }
 assert.deepEqual(requested,[['game-day/20261121/photos/'+files.at(0),'private']]);
});
