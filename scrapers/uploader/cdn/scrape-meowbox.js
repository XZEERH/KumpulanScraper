#!/usr/bin/env node
'use strict';

/**
 * Name : Meowbox
 * Creator : lmavour
 * Source : https://meowbox.dpdns.org/guides/file-sharing-api
 * Base Web : https://meowbox.dpdns.org/
 * Type : Scraper
 * Description : Mengunggah satu file lokal ke Meowbox tanpa mengimpor URL atau memakai key akun.
 * Note : node scrapers/uploader/cdn/scrape-meowbox.js --file ./foto.png
 */

const { multipartUploader } = require('../../lib/cdn-upload');
const ENDPOINT = 'https://meowbox.dpdns.org/user/api.php';
const { upload: uploadMeowbox, cli } = multipartUploader('meowbox', ENDPOINT, {
  field: 'fileToUpload', fields: { reqtype: 'fileupload' }, format: 'text', hosts: ['meowbox.dpdns.org'],
  relativeLink: true, resultPath: /^\/f\/.+/, extensionLimits: { '.gif': 20000000 }
});

module.exports = { uploadMeowbox };
if (require.main === module) cli();
