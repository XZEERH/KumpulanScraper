#!/usr/bin/env node
'use strict';

/**
 * Name : Qu.ax
 * Creator : lmavour
 * Source : https://qu.ax/tos
 * Base Web : https://qu.ax/
 * Type : Scraper
 * Description : Mengunggah satu file ke Qu.ax. Expiry dalam hari; -1 bukan jaminan penyimpanan permanen.
 * Note : node scrapers/uploader/cdn/scrape-quax.js --file ./foto.png --expiry 7
 */

const { multipartUploader } = require('../../lib/cdn-upload');
const ENDPOINT = 'https://qu.ax/upload';
const { upload: uploadQuax, cli } = multipartUploader('quax', ENDPOINT, {
  field: 'files[]', hosts: ['qu.ax'], maxFileBytes: 256 * 1024 * 1024,
  expiry: { field: 'expiry', default: '30', choices: ['1', '7', '30', '365', '-1'] },
  selectUrl: result => result.success === true && result.files?.[0]?.url
});

module.exports = { uploadQuax };
if (require.main === module) cli();
