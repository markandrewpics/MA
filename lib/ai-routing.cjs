// Keep the AI domain separate while preserving the existing private critique store.
function aiRoute(url) {
  if ((/^\/selected-work(?:\/|$)/.test(url.pathname) || url.pathname.startsWith('/ai-site/selected-work/')) && !['markandrew.ai','www.markandrew.ai'].includes(url.hostname)) return {type:'not-found'};
  if (url.pathname.startsWith('/lib/leads/') || url.pathname.startsWith('/tests/lead')) return {type:'not-found'};
  if ((url.pathname === '/api/leads' || url.pathname.startsWith('/leads')) && !['markandrew.ai','www.markandrew.ai'].includes(url.hostname)) return {type:'not-found'};
  if ((/^\/api\/campus-gallery-smu(?:\/|$)/.test(url.pathname) || url.pathname.startsWith('/ai-site/campus-gallery-smu/')) && !['markandrew.ai','www.markandrew.ai'].includes(url.hostname)) return {type:'not-found'};
  if ((url.pathname === '/api/campus-gallery' || url.pathname.startsWith('/api/campus-gallery/') || url.pathname.startsWith('/ai-site/campus-gallery/')) && !['markandrew.ai','www.markandrew.ai'].includes(url.hostname)) return {type:'not-found'};
  if (!['markandrew.ai', 'www.markandrew.ai'].includes(url.hostname)) return {type:'next'};
  if (url.hostname === 'www.markandrew.ai') {
    url.hostname = 'markandrew.ai';
    return {type:'redirect',url:url.href};
  }
  const path = url.pathname;
  if (['/selected-work/photography','/selected-work/photography/','/commercialportfolio','/commercialportfolio/'].includes(path)) return {type:'rewrite',path:'/ai-site/selected-work/photography.html'};
  if (path === '/selected-work/styling-guide' || path === '/selected-work/styling-guide/') return {type:'rewrite',path:'/ai-site/selected-work/styling-guide.html'};
  if (['/ai-site/selected-work/Styling-Guide.pdf','/ai-site/selected-work/Photography-Portfolio.pdf'].includes(path)) return {type:'next'};
  if (/^\/ai-site\/selected-work\/guide\/(?:logo\.png|(?:bodoni-moda-display|jost-normal|cormorant-garamond-normal)-latin\.woff2|look-(?:0[1-9]|[1-3][0-9]|4[0-3])\.(?:webp|jpg))$/.test(path)) return {type:'next'};
  if (path === '/selected-work' || path === '/selected-work/') return {type:'rewrite',path:'/ai-site/selected-work/index.html'};
  if (/^\/ai-site\/selected-work\/reels\/(marines|skit|fashionista|herban|westcott|spider)\.(mp4|jpg)$/.test(path)) return {type:'next'};
  if (/^\/ai-site\/selected-work\/photography\/(architecture|combat-sports|football-fans|football-sideline|marine-band|marine-community|marine-musician|martial-arts-class|outdoor-business-portrait|outdoor-headshot|race-finish|ringside|sports-broadcast|studio-headshot|swimmer-portrait|volleyball-team)\.webp$/.test(path)) return {type:'next'};
  if (['/ai-site/selected-work/mark-boughton.jpg','/ai-site/selected-work/Mark-Boughton-Resume.pdf','/ai-site/selected-work/Mark-Boughton-Food-Bank-Media-Kit.pdf'].includes(path)) return {type:'next'};
  if (path === '/links' || path === '/links/') return {type:'rewrite',path:'/ai-site/links/index.html'};
  if (path === '/ai-site/links/mark-andrew-photography.webp') return {type:'next'};
  if (['/campus/gallery','/campus/gallery/','/campus/gallery/index.html'].includes(path)) return {type:'rewrite',path:'/ai-site/campus-gallery/index.html'};
  if (path === '/campus/gallery/smu' || path === '/campus/gallery/smu/') return {type:'rewrite',path:'/ai-site/campus-gallery-smu/index.html'};
  if (path === '/api/campus-gallery-smu') return {type:'next'};
  if (path === '/api/campus-gallery' || /^\/ai-site\/campus-gallery\/assets\/(?:logo\.png|fonts\.css|[a-z-]+\.woff2)$/.test(path)) return {type:'next'};
  if (path === '/campus' || path === '/campus/') return {type:'rewrite',path:'/campus/index.html'};
  if (['/campus/index.html','/campus/game-day-fashion-qr.png'].includes(path)) return {type:'next'};
  if (path === '/leads' || path === '/leads/') return {type:'rewrite',path:'/leads/index.html'};
  if (['/leads/index.html','/leads/style.css','/leads/app.js','/api/leads'].includes(path)) return {type:'next'};
  if (path === '/' || path === '/index.html') return {type:'rewrite',path:'/ai-site/coming-soon.html'};
  if (path === '/ancient-greece' || path === '/ancient-greece/') return {type:'rewrite',path:'/ancient-greece/index.html'};
  if (['/ancient-greece/index.html', '/ancient-greece/illustrations.png', '/ancient-greece/picture-guide.pdf'].includes(path)) return {type:'next'};
  if (path === '/webinar' || path === '/webinar/') return {type:'rewrite',path:'/ai-site/webinar/index.html'};
  if (path === '/webinar/setup' || path === '/webinar/setup/') return {type:'rewrite',path:'/ai-site/webinar/setup.html'};
  if (path === '/webinar/privacy' || path === '/webinar/privacy/') return {type:'rewrite',path:'/ai-site/webinar/privacy.html'};
  if (path === '/ai-site/webinar/styles.css' || /^\/ai-site\/webinar\/assets\/(mark-neutral\.jpg|mark-pointing\.jpg|event-cover-v3\.png)$/.test(path)) return {type:'next'};
  if (path === '/image-critique' || path === '/image-critique/') return {type:'rewrite',path:'/image-critique/index.html'};
  if (path === '/image-critique/review' || path === '/image-critique/review/') return {type:'rewrite',path:'/image-critique/review/index.html'};
  if (path.startsWith('/image-critique/') || path === '/ai-site/coming-soon.css' || path === '/api/photo-critiques') return {type:'next'};
  return {type:'not-found'};
}
module.exports = {aiRoute};
