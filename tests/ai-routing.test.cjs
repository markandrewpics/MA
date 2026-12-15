const {test}=require('node:test');const assert=require('node:assert/strict');const {aiRoute}=require('../lib/ai-routing.cjs');
const route=(path,host='markandrew.ai')=>aiRoute(new URL('https://'+host+path));
test('study guide resolves its page and assets without opening other AI host paths',()=>{
 for(const path of ['/ancient-greece', '/ancient-greece/'])assert.equal(route(path).path,'/ancient-greece/index.html');
 for(const path of ['/ancient-greece/index.html','/ancient-greece/illustrations.png','/ancient-greece/picture-guide.pdf'])assert.equal(route(path).type,'next');
 for(const path of ['/ancient-greece/private.json','/ancient-greece-other','/api/car-funnel'])assert.equal(route(path).type,'not-found');
 assert.equal(route('/ancient-greece/','www.markandrew.ai').url,'https://markandrew.ai/ancient-greece/');
 assert.equal(route('/','www.markandrewboudoir.com').type,'next');
});
test('AI homepage and critique routes are separate from the photography site',()=>{
 assert.equal(route('/').path,'/ai-site/coming-soon.html');
 assert.equal(route('/image-critique').path,'/image-critique/index.html');
 assert.equal(route('/image-critique/review/').path,'/image-critique/review/index.html');
 assert.equal(route('/image-critique/assets/mark.jpg').type,'next');
 assert.equal(route('/api/photo-critiques?action=list').type,'next');
 for(const path of ['/','/api/car-funnel','/groceries','/blog'])assert.equal(route(path,'www.markandrewboudoir.com').type,'next');
 for(const path of ['/api/car-funnel','/groceries','/uploads/test.jpg','/blog','/ai-site/coming-soon.html'])assert.equal(route(path).type,'not-found');
 assert.equal(route('/image-critique?ref=test','www.markandrew.ai').url,'https://markandrew.ai/image-critique?ref=test');
});

test('webinar routes preserve host isolation and expose only intended public assets',()=>{
 for(const suffix of ['', '/']){
  assert.equal(route('/webinar'+suffix).path,'/ai-site/webinar/index.html');
  assert.equal(route('/webinar/setup'+suffix).path,'/ai-site/webinar/setup.html');
  assert.equal(route('/webinar/privacy'+suffix).path,'/ai-site/webinar/privacy.html');
 }
 for(const path of ['/ai-site/webinar/styles.css','/ai-site/webinar/assets/mark-neutral.jpg','/ai-site/webinar/assets/mark-pointing.jpg','/ai-site/webinar/assets/event-cover-v3.png'])assert.equal(route(path).type,'next');
 for(const path of ['/webinar/admin','/ai-site/webinar/private.json','/ai-site/webinar/index.html','/api/car-funnel'])assert.equal(route(path).type,'not-found');
 assert.equal(route('/webinar','www.markandrewboudoir.com').type,'next');
 assert.equal(route('/webinar?source=test','www.markandrew.ai').url,'https://markandrew.ai/webinar?source=test');
});

test('AI gallery is isolated from the existing photography gallery',()=>{
 for(const path of ['/campus/gallery','/campus/gallery/','/campus/gallery/index.html']){
  assert.equal(route(path).path,'/ai-site/campus-gallery/index.html');
  assert.equal(route(path,'www.markandrewboudoir.com').type,'next');
 }
 for(const path of ['/api/campus-gallery?kind=photos&file=20261114-6X0A3484.jpg','/ai-site/campus-gallery/assets/logo.png','/ai-site/campus-gallery/assets/fonts.css','/ai-site/campus-gallery/assets/jost-normal-latin.woff2'])assert.equal(route(path).type,'next');
 for(const path of ['/api/campus-gallery','/ai-site/campus-gallery/index.html','/ai-site/campus-gallery/assets/logo.png'])assert.equal(route(path,'www.markandrewboudoir.com').type,'not-found');
 for(const path of ['/ai-site/campus-gallery/photos/20261114-6X0A3484.jpg','/ai-site/campus-gallery/thumbs/20261114-6X0A3484.jpg','/campus/gallery/private.json','/campus/review/','/ai-site/campus-gallery/manifest.json','/ai-site/campus-gallery/index.html','/ai-site/campus-gallery/photos/test.raw','/ai-site/campus-gallery/assets/secret.json'])assert.equal(route(path).type,'not-found');
 assert.equal(route('/campus/gallery/?ref=test','www.markandrew.ai').url,'https://markandrew.ai/campus/gallery/?ref=test');
});

test('Mark Andrew links page resolves on the AI domain without adding neighboring routes',()=>{
 for(const path of ['/links','/links/','/links?source=instagram']){
  assert.deepEqual(route(path),{type:'rewrite',path:'/ai-site/links/index.html'});
  assert.equal(route(path,'www.markandrewboudoir.com').type,'next');
 }
 assert.equal(route('/ai-site/links/mark-andrew-photography.webp').type,'next');
 assert.equal(route('/links/other').type,'not-found');
 assert.equal(route('/links?source=instagram','www.markandrew.ai').url,'https://markandrew.ai/links?source=instagram');
 const html=require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../ai-site/links/index.html'),'utf8');
 assert.deepEqual([...html.matchAll(/<a href="([^"]+)"/g)].map(m=>m[1]),[
  'https://www.instagram.com/game.day.fashion/',
  'https://www.instagram.com/mark.andrew.photography/',
  'https://www.markandrewboudoir.com/'
 ]);
});

test('selected work page exposes only intended portfolio files on the AI domain',()=>{
 for(const path of ['/selected-work','/selected-work/','/selected-work?from=qr']) assert.deepEqual(route(path),{type:'rewrite',path:'/ai-site/selected-work/index.html'});
 for(const path of ['/ai-site/selected-work/mark-boughton.jpg','/ai-site/selected-work/Mark-Boughton-Resume.pdf','/ai-site/selected-work/Mark-Boughton-Food-Bank-Media-Kit.pdf']){
  assert.equal(route(path).type,'next');
  assert.equal(route(path,'www.markandrewboudoir.com').type,'not-found');
 }
 const fs = require('node:fs');
 const root = require('node:path').resolve(__dirname,'..');
 const html = fs.readFileSync(root + '/ai-site/selected-work/index.html','utf8');
 const media = [...html.matchAll(/(?:src|poster)="(\/ai-site\/selected-work\/(?:reels|photography)\/[^"]+)"/g)].map(match => match[1]);
 assert.equal(new Set(media.filter(path=>path.endsWith('.mp4'))).size,6);
 for (const path of media) {
  assert.equal(route(path).type,'next',path);
  assert.ok(fs.statSync(root + path).size>0);
  assert.equal(route(path,'www.markandrewboudoir.com').type,'not-found');
 }
 for(const path of ['/ai-site/selected-work/index.html','/ai-site/selected-work/private.json','/selected-work/admin','/ai-site/selected-work/reels/outtake.mp4','/ai-site/selected-work/photography/unapproved.webp'])assert.equal(route(path).type,'not-found');
 assert.equal(route('/selected-work','www.markandrewboudoir.com').type,'not-found');
 assert.equal(route('/selected-work?from=qr','www.markandrew.ai').url,'https://markandrew.ai/selected-work?from=qr');
 assert.equal(route('/').path,'/ai-site/coming-soon.html');
});

test('selected work keeps its photography, guide and media on markandrew.ai',()=>{
 const fs=require('node:fs'), root=require('node:path').resolve(__dirname,'..');
 const read=file=>fs.readFileSync(root+'/ai-site/selected-work/'+file,'utf8');
 const landing=read('index.html'), gallery=read('photography.html'), guide=read('styling-guide.html');
 for(const path of ['/selected-work/photography','/selected-work/photography/','/commercialportfolio','/commercialportfolio/']){
  assert.deepEqual(route(path),{type:'rewrite',path:'/ai-site/selected-work/photography.html'});
 }
 for(const path of ['/selected-work/styling-guide','/selected-work/styling-guide/']) {
  assert.deepEqual(route(path),{type:'rewrite',path:'/ai-site/selected-work/styling-guide.html'});
 }
 assert.equal(route('/commercialportfolio/','www.markandrewboudoir.com').type,'next');
 assert.equal(route('/selected-work/photography','www.markandrewboudoir.com').type,'not-found');
 const portraits=[...gallery.matchAll(/<img [^>]+src="([^"]+\.webp)"/g)].map(m=>m[1]);
 assert.equal(portraits.length,16);
 assert.equal(new Set(portraits).size,16);
 assert.doesNotMatch(gallery,/<figcaption/);
 const mainPhotos=landing.match(/<section class="photos" id="photography">([\s\S]*?)<\/section>/)[1];
 const mainTiles=[...mainPhotos.matchAll(/<img [^>]+src="([^"]+\.webp)"/g)].map(m=>m[1]);
 assert.deepEqual(mainTiles,portraits);
 assert.equal(mainPhotos.match(/class="mosaic-row /g).length,5);
 assert.doesNotMatch(mainPhotos,/View all|<figcaption|href="\/selected-work\/photography|<button/i);
 assert.match(landing,/<dialog aria-label="Photograph viewer">/);
 assert.doesNotMatch(landing,/<details|How I would handle each responsibility|How I would do the job|Get the two-page kit|22 short|46 pieces|A styling question became|25-hour/);
 assert.match(landing,/50\+ short-form posts/);
 assert.match(landing,/26 short-form Reels/);
 assert.match(landing,/26 carousels/);
 assert.equal(landing.split('Mark-Boughton-Food-Bank-Media-Kit.pdf').length-1,1);
 assert.equal(landing.split('class="slide"').length-1,4);
 for(const page of [landing,gallery,guide]){
  for(const [,target] of page.matchAll(/(?:src|href|poster)="([^"]+)"/g)){
   if (/^(mailto:|tel:)/.test(target)) continue;
   if (target.startsWith('#')) {assert.ok(page.includes('id="'+target.slice(1)+'"'),target);continue}
   const u=new URL(target,'https://markandrew.ai');
   assert.equal(u.hostname,'markandrew.ai',target);
   const action=route(u.pathname);
   assert.notEqual(action.type,'not-found',target);
   assert.ok(fs.statSync(root+(action.path||u.pathname)).isFile(),target);
   assert.equal(route(u.pathname,'www.markandrewboudoir.com').type,'not-found');
  }
 }
});
