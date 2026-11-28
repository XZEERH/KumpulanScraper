#!/usr/bin/env node
'use strict';

/**
 * Name : Uguu
 * Creator : lmavour
 * Source : https://uguu.se/api.html
 * Base Web : https://uguu.se/
 * Type : Scraper
 * Description : Mengunggah satu file sementara; layanan publik mendokumentasikan masa simpan tiga jam.
 * Note : node scrapers/uploader/cdn/scrape-uguu.js --file ./foto.png
 */

const { multipartUploader } = require('../../lib/cdn-upload');
const ENDPOINT = 'https://uguu.se/upload';
const { upload: uploadUguu, cli } = multipartUploader('uguu', ENDPOINT, {
  field: 'files[]', hosts: ['uguu.se', '*.uguu.se'], selectUrl: result => result.success === true && result.files?.[0]?.url
});

module.exports = { uploadUguu };
if (require.main === module) cli();
