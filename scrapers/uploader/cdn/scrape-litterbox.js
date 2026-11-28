#!/usr/bin/env node
'use strict';

/**
 * Name : Litterbox
 * Creator : lmavour
 * Source : https://litterbox.catbox.moe/tools.php
 * Base Web : https://litterbox.catbox.moe/
 * Type : Scraper
 * Description : Mengunggah satu file sementara. Masa simpan bawaan adapter adalah satu jam.
 * Note : node scrapers/uploader/cdn/scrape-litterbox.js --file ./contoh.txt --expiry 1h
 */

const { multipartUploader } = require('../../lib/cdn-upload');
const ENDPOINT = 'https://litterbox.catbox.moe/resources/internals/api.php';
const { upload: uploadLitterbox, cli } = multipartUploader('litterbox', ENDPOINT, {
  field: 'fileToUpload', fields: { reqtype: 'fileupload' }, format: 'text', hosts: ['litter.catbox.moe'],
  expiry: { field: 'time', default: '1h', choices: ['1h', '12h', '24h', '72h'] }
});

module.exports = { uploadLitterbox };
if (require.main === module) cli();
