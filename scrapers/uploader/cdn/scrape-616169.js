#!/usr/bin/env node
'use strict';

/**
 * Name : 616169 File Share
 * Creator : lmavour
 * Source : https://616169.xyz/
 * Base Web : https://616169.xyz/
 * Type : Scraper
 * Description : Mengunggah satu file hingga 50 MB dan mengembalikan tautan berbagi.
 * Note : node scrapers/uploader/cdn/scrape-616169.js --file ./contoh.txt
 */

const { multipartUploader } = require('../../lib/cdn-upload');
const ENDPOINT = 'https://616169.xyz/';
const { upload: upload616169, cli } = multipartUploader('616169', ENDPOINT, {
  field: 'files[]', fields: { formatted: 'true' }, maxFileBytes: 50000000, hosts: ['616169.xyz'],
  selectUrl: result => result.success === true && result.results?.[0]?.success === true && result.results[0].url
});

module.exports = { upload616169 };
if (require.main === module) cli();
