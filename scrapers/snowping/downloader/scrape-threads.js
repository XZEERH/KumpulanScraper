#!/usr/bin/env node
'use strict';

/**
 * Name : Threads Downloader
 * Creator : lmavour
 * Source : https://api.snowping.cfd/docs
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Mengambil tautan media publik berizin melalui Threads Downloader tanpa mengunduh berkasnya.
 * Note : node scrapers/snowping/downloader/scrape-threads.js --help
 */

const { httpsUrl } = require('../../lib/scraper-utils');
const { snowpingEndpoint } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/downloader/threads';
const { scrape: snowpingDownloaderThreads, cli } = snowpingEndpoint(ENDPOINT, {
  params: {
    url: { required: true, type: 'https-url', hosts: ['www.threads.net', 'www.threads.com', 'threads.net', 'threads.com'], path: /^\/@[\w.]+\/post\/[\w-]+\/?$/ }
  },
  validateData: data => Array.isArray(data?.media) && data?.media.some(item => !!httpsUrl(item?.url))
});

module.exports = { snowpingDownloaderThreads };
if (require.main === module) cli();
