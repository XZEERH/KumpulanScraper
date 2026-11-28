#!/usr/bin/env node
'use strict';

/**
 * Name : Img402 Free Upload
 * Creator : lmavour
 * Source : https://img402.dev/docs#free-upload
 * Base Web : https://img402.dev/
 * Type : Scraper
 * Description : Mengunggah satu PNG, JPEG, GIF, atau WebP melalui endpoint gratis tanpa pembayaran.
 * Note : node scrapers/uploader/cdn/scrape-img402.js --file ./foto.png
 */

const { multipartUploader } = require('../../lib/cdn-upload');
const ENDPOINT = 'https://img402.dev/api/free';
const { upload: uploadImg402, cli } = multipartUploader('img402', ENDPOINT, {
  field: 'image', maxFileBytes: 10 * 1024 * 1024, imageTypes: ['image/png', 'image/jpeg', 'image/gif', 'image/webp'],
  hosts: ['i.img402.dev'], resultPath: /^\/[^/]+\.(?:png|jpe?g|gif|webp)$/i, selectUrl: result => result.url
});

module.exports = { uploadImg402 };
if (require.main === module) cli();
