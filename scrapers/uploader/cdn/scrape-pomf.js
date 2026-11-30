#!/usr/bin/env node
'use strict';

/**
 * Name : Pomf @ Lain
 * Creator : lmavour
 * Source : https://pomf.lain.la/f/faq.html
 * Base Web : https://pomf.lain.la/
 * Type : Scraper
 * Description : Mengunggah satu file ke Pomf Lain. Layanan untuk pengguna 18+; penggunaan komersial memerlukan izin.
 * Note : node scrapers/uploader/cdn/scrape-pomf.js --file ./foto.png
 */

const { multipartUploader } = require('../../lib/cdn-upload');
const ENDPOINT = 'https://pomf.lain.la/upload.php';
const { upload: uploadPomf, cli } = multipartUploader('pomf', ENDPOINT, {
  field: 'files[]', hosts: ['pomf2.lain.la'], resultPath: /^\/f\/.+/,
  selectUrl: result => result.success === true && result.files?.[0]?.url
});

module.exports = { uploadPomf };
if (require.main === module) cli();
