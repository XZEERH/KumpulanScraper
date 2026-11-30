#!/usr/bin/env node
'use strict';

/**
 * Name : Yuki's Box
 * Creator : lmavour
 * Source : https://yukiapi.site/docs
 * Base Web : https://yukiapi.site/
 * Type : Scraper
 * Description : Mengunggah satu file dan hanya menampilkan URL berbagi, bukan URL admin atau hapus.
 * Note : node scrapers/uploader/cdn/scrape-yukisbox.js --file ./contoh.txt
 */

const { multipartUploader } = require('../../lib/cdn-upload');
const ENDPOINT = 'https://yukiapi.site/upload';
const { upload: uploadYukisbox, cli } = multipartUploader('yukisbox', ENDPOINT, {
  field: 'file', hosts: ['yukiapi.site', 'yukisbox.com'], resultPath: /^\/file\/.+/,
  selectUrl: result => result.success === true && result.url
});

module.exports = { uploadYukisbox };
if (require.main === module) cli();
