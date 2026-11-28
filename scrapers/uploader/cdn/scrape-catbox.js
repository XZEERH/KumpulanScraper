#!/usr/bin/env node
'use strict';

/**
 * Name : Catbox
 * Creator : lmavour
 * Source : https://catbox.moe/tools.php
 * Base Web : https://catbox.moe/
 * Type : Scraper
 * Description : Mengunggah satu file berizin tanpa akun. Penggunaan komersial memerlukan izin Catbox.
 * Note : node scrapers/uploader/cdn/scrape-catbox.js --file ./contoh.txt
 */

const { multipartUploader } = require('../../lib/cdn-upload');
const ENDPOINT = 'https://catbox.moe/user/api.php';
const { upload: uploadCatbox, cli } = multipartUploader('catbox', ENDPOINT, {
  field: 'fileToUpload', fields: { reqtype: 'fileupload' }, format: 'text', hosts: ['files.catbox.moe'],
  extensionLimits: { '.gif': 20000000 }
});

module.exports = { uploadCatbox };
if (require.main === module) cli();
