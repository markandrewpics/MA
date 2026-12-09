const { createHandler } = require('../../lib/post-kit/core.cjs');
const { sha256 } = require('../../lib/post-kit/upload-key.json');
module.exports = createHandler({ blob: () => import('@vercel/blob'), uploadHash: sha256 });
