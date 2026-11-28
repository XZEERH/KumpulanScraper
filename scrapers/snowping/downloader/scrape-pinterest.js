#!/usr/bin/env node
'use strict';

/**
 * Name : Pinterest Downloader
 * Creator : lmavour
 * Source : https://api.snowping.cfd/docs
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Mengambil tautan media publik berizin melalui Pinterest Downloader tanpa mengunduh berkasnya.
 * Note : node scrapers/snowping/downloader/scrape-pinterest.js --help
 */

const { httpsUrl } = require('../../lib/scraper-utils');
const { snowpingEndpoint } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/downloader/pinterest';
const { scrape: snowpingDownloaderPinterest, cli } = snowpingEndpoint(ENDPOINT, {
  params: {
    url: { required: true, type: 'https-url', hosts: ['pinterest.com', 'www.pinterest.com', 'id.pinterest.com'], path: /^\/pin\/\d+\/?$/ }
  },
  validateData: data => !!httpsUrl(data?.media)
});

module.exports = { snowpingDownloaderPinterest };
if (require.main === module) cli();
