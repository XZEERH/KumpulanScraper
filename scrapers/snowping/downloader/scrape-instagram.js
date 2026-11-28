#!/usr/bin/env node
'use strict';

/**
 * Name : Media Instagram
 * Creator : lmavour
 * Source : https://www.npmjs.com/package/snowping-apis
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Mengambil metadata dan tautan media dari postingan atau reel Instagram publik yang berizin.
 * Note : node scrapers/snowping/downloader/scrape-instagram.js --help
 */

const { httpsUrl } = require('../../lib/scraper-utils');
const { snowpingEndpoint } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/downloader/instagram';
const { scrape: snowpingInstagram, cli } = snowpingEndpoint(ENDPOINT, {
  params: {
    url: { required: true, type: 'https-url', hosts: ['instagram.com', 'www.instagram.com'], path: /^\/(?:p|reel)\/[\w-]+\/?$/ }
  },
  validateData: (data) => data?.status === true && !!httpsUrl(data.media)
});

module.exports = { snowpingInstagram };
if (require.main === module) cli();
