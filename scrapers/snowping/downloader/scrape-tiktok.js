#!/usr/bin/env node
'use strict';

/**
 * Name : Video TikTok
 * Creator : lmavour
 * Source : https://www.npmjs.com/package/snowping-apis
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Mengambil metadata dan tautan pemutaran video TikTok publik yang berizin.
 * Note : node scrapers/snowping/downloader/scrape-tiktok.js --help
 */

const { httpsUrl } = require('../../lib/scraper-utils');
const { snowpingEndpoint } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/downloader/tiktok';
const { scrape: snowpingTikTok, cli } = snowpingEndpoint(ENDPOINT, {
  params: {
    url: { required: true, type: 'https-url', hosts: ['tiktok.com', 'www.tiktok.com', 'm.tiktok.com'], path: /^\/@[\w.-]+\/video\/\d+\/?$/ }
  },
  validateData: (data) => !!httpsUrl(data?.play)
});

module.exports = { snowpingTikTok };
if (require.main === module) cli();
