#!/usr/bin/env node
'use strict';

/**
 * Name : x0.at
 * Creator : lmavour
 * Source : https://x0.at/
 * Base Web : https://x0.at/
 * Type : Scraper
 * Description : Berbagi satu file sementara; masa simpan ditentukan oleh ukuran file.
 * Note : node scrapers/uploader/cdn/scrape-x0.js --file ./contoh.txt
 */

const { multipartUploader } = require('../../lib/cdn-upload');
const ENDPOINT = 'https://x0.at/';
const { upload: uploadX0, cli } = multipartUploader('x0', ENDPOINT, {
  field: 'file', format: 'text', hosts: ['x0.at']
});

module.exports = { uploadX0 };
if (require.main === module) cli();
