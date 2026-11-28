#!/usr/bin/env node
'use strict';

/**
 * Name : Pone
 * Creator : lmavour
 * Source : https://pone.rs/api.html
 * Base Web : https://pone.rs/
 * Type : Scraper
 * Description : Mengunggah satu file dan mengembalikan tautan langsung dari Pone.
 * Note : node scrapers/uploader/cdn/scrape-pone.js --file ./contoh.txt
 */

const { multipartUploader } = require('../../lib/cdn-upload');
const ENDPOINT = 'https://pone.rs/upload?output=text';
const { upload: uploadPone, cli } = multipartUploader('pone', ENDPOINT, {
  field: 'files[]', format: 'text', hosts: ['u.pone.rs']
});

module.exports = { uploadPone };
if (require.main === module) cli();
