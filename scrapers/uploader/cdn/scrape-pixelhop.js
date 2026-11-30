#!/usr/bin/env node
'use strict';

/**
 * Name : PixelHop Image Upload
 * Creator : lmavour
 * Source : https://pixel.hel.ink/docs#upload
 * Base Web : https://pixel.hel.ink/
 * Type : Scraper
 * Description : Mengunggah satu gambar JPEG, PNG, GIF, atau WebP dan mengembalikan tautan publiknya.
 * Note : node scrapers/uploader/cdn/scrape-pixelhop.js --file ./foto.png
 */

const { multipartUploader } = require('../../lib/cdn-upload');
const ENDPOINT = 'https://pixel.hel.ink/api/v1/upload';
const { upload: uploadPixelHop, cli } = multipartUploader('pixelhop', ENDPOINT, {
  field: 'file', imageTypes: ['image/png', 'image/jpeg', 'image/gif', 'image/webp'],
  hosts: ['p.hel.ink'], resultPath: /^\/i\/.+/, selectUrl: result => result.success === true && result.data?.url
});

module.exports = { uploadPixelHop };
if (require.main === module) cli();
