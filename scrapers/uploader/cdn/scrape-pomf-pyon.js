#!/usr/bin/env node
'use strict';

/**
 * Name : Pomf Pyon
 * Creator : lmavour
 * Source : https://pyon.eu.org/docs
 * Base Web : https://pyon.eu.org/
 * Type : Scraper
 * Description : Mengunggah satu file dan mengembalikan tautan /u/ beserta token akses publiknya.
 * Note : node scrapers/uploader/cdn/scrape-pomf-pyon.js --file ./contoh.txt
 */

const { multipartUploader } = require('../../lib/cdn-upload');
const ENDPOINT = 'https://pyon.eu.org/upload.php';
const { upload: uploadPomfPyon, cli } = multipartUploader('pomf-pyon', ENDPOINT, {
  field: 'files[]', hosts: ['pyon.eu.org'], relativeLink: true, resultPath: /^\/u\/.+/,
  selectUrl: result => result.success === true && result.files?.[0]?.url
});

module.exports = { uploadPomfPyon };
if (require.main === module) cli();
