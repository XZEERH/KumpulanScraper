#!/usr/bin/env node
'use strict';

/**
 * Name : MediaFire Downloader
 * Creator : lmavour
 * Source : https://api.snowping.cfd/docs
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Mengambil tautan media publik berizin melalui MediaFire Downloader tanpa mengunduh berkasnya.
 * Note : node scrapers/snowping/downloader/scrape-mediafire.js --help
 */

const { httpsUrl } = require('../../lib/scraper-utils');
const { snowpingEndpoint } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/downloader/mediafire';
const { scrape: snowpingDownloaderMediafire, cli } = snowpingEndpoint(ENDPOINT, {
  params: {
    url: { required: true, type: 'https-url', hosts: ['www.mediafire.com', 'mediafire.com'], path: /^\/file\/[a-zA-Z0-9]+\/[^\/]+(?:\/file)?\/?$/ }
  },
  validateData: data => !!httpsUrl(data?.downloadUrl)
});

module.exports = { snowpingDownloaderMediafire };
if (require.main === module) cli();
