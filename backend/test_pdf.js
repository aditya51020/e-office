
const { getPdfPageCount } = require('./src/utils/pdf-helper');
const path = require('path');

async function test() {
  const filePath = 'uploads/1775231255240-901400484.pdf';
  const count = await getPdfPageCount(filePath);
  console.log('PDF Page Count:', count);
}

test().catch(console.error);
