#!/usr/bin/env node
'use strict';

/**
 * Name : Gambar HDR
 * Creator : lmavour
 * Source : https://www.npmjs.com/package/snowping-apis
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Menghasilkan tautan gambar HDR dari URL gambar publik tanpa mengunggah file lokal.
 * Note : node scrapers/snowping/imagehd/scrape-hdr.js --url "https://upload.wikimedia.org/wikipedia/commons/a/a9/Example.jpg"
 */

const { httpsUrl } = require('../../lib/scraper-utils');
const { snowpingEndpoint } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/imagehd/hdr';
const { scrape: snowpingHdr, cli } = snowpingEndpoint(ENDPOINT, {
  params: { url: { required: true, type: 'image-url' } },
  validateData: (data) => !!httpsUrl(data?.image_url) && /^image\//i.test(data.info?.mimetype ?? '')
});

module.exports = { snowpingHdr };
if (require.main === module) cli();
