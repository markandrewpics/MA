'use strict';
// Native HighLevel submissions create the conversation receipt and trigger the
// campaign. Retire the note-only endpoint so cached tabs cannot bypass that path.
function makeHandler() {
 return async (req,res) => {
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Robots-Tag','noindex, nofollow');
  if (req.method === 'GET' && req.query?.action === 'health') return res.status(200).json({ready:true,capture:'native-form',formId:'jT2zQKCHCvFvNbdhFY3U'});
  return res.status(410).json({error:'We’ve updated this application form. Your answers have not been submitted. Please copy your written answer, refresh this page, and complete the updated form.'});
 };
}
module.exports = makeHandler();
module.exports.makeHandler = makeHandler;
