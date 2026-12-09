const { createHandler } = require('../../lib/post-kit/core.cjs');
module.exports = createHandler({ blob: () => import('@vercel/blob') });
