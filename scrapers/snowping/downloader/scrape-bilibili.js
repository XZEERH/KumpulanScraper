#!/usr/bin/env node
'use strict';

/**
 * Name : Bili Bili Downloader
 * Creator : lmavour
 * Source : https://api.snowping.cfd/docs
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Mengambil tautan media publik berizin melalui Bili Bili Downloader tanpa mengunduh berkasnya.
 * Note : node scrapers/snowping/downloader/scrape-bilibili.js --help
 */

const { httpsUrl } = require('../../lib/scraper-utils');
const { snowpingEndpoint } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/downloader/bilibili';
const { scrape: snowpingDownloaderBilibili, cli } = snowpingEndpoint(ENDPOINT, {
  params: {
    url: { required: true, type: 'https-url', hosts: ['www.bilibili.com', 'bilibili.com'], path: /^\/video\/(?:BV[a-zA-Z0-9]+|av\d+)\/?$/ }
  },
  validateData: data => !!httpsUrl(data?.download)
});

module.exports = { snowpingDownloaderBilibili };
if (require.main === module) cli();
