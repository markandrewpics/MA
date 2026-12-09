// Reads Grok's post files. Runs in the browser; nothing is uploaded from here.
(function (root) {
  const TYPES = { 2: 'Image as a reel', 3: 'Image reel with text' };
  const field = (block, name) => (new RegExp('^\\*\\*' + name + ':\\*\\*[ \\t]*(.+)$', 'm').exec(block)?.[1] || '').trim();
  const linked = v => (/\]\(([^)]+)\)/.exec(v)?.[1] || v).trim();
  const base = p => p.split('/').pop();
  function parseGrok(path, text) {
    const head = text.split('\n', 1)[0], posts = [], problems = [];
    const date = /\d{4}-\d{2}-\d{2}/.exec(head + ' ' + path)?.[0], num = /type\s*(\d+)/i.exec(head)?.[1];
    if (!date || !num) return { posts, problems: [base(path) + ' has no date or post type in its first line.'] };
    text.replace(/\r/g, '').split(/^## Post \d+.*$/m).slice(1).forEach((block, i) => {
      const where = 'Post ' + (i + 1) + ' in ' + path.split('/').slice(-2).join('/');
      const caption = /^```(?:text)?[ \t]*\n([\s\S]*?)\n```/m.exec(block)?.[1].trim();
      if (!caption) return problems.push(where + ' has no caption.');
      const video = linked(field(block, 'Reel')), photo = linked(field(block, 'Photo') || field(block, 'Picture'));
      if (!video && !photo) return problems.push(where + ' doesn’t name a picture or video.');
      const source = /^[\w.-]+/.exec(field(block, 'Source') || base(photo || video))?.[0] || String(i + 1);
      const id = (date + '-type' + num + '-' + source.replace(/\.\w+$/, '')).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '').slice(0, 100);
      const sound = field(block, 'Sound'), post = { id, type: TYPES[num] || 'Type ' + num, caption };
      const first = caption.replace(/^["“]+/, '').split('\n')[0];
      post.title = first.length > 60 ? first.slice(0, 60).replace(/\s+\S*$/, '') + '…' : first;
      if (sound && !/adds? in app/i.test(sound)) post.sound = sound;
      if (field(block, 'On-screen text')) post.screenText = field(block, 'On-screen text');
      posts.push({ post, dir: path.split('/').slice(0, -1).join('/'), video, photo, tags: (caption.match(/#\w+/g) || []).length });
    });
    return { posts, problems };
  }
  root.parseGrok = parseGrok;
  if (typeof module !== 'undefined') module.exports = { parseGrok };
})(globalThis);
