#!/usr/bin/env node
'use strict';

/**
 * Name : Douyin Downloader
 * Creator : lmavour
 * Source : https://api.snowping.cfd/docs
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Mengambil tautan media publik berizin melalui Douyin Downloader tanpa mengunduh berkasnya.
 * Note : node scrapers/snowping/downloader/scrape-douyin.js --help
 */

const { httpsUrl } = require('../../lib/scraper-utils');
const { snowpingEndpoint } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/downloader/douyin';
const { scrape: snowpingDownloaderDouyin, cli } = snowpingEndpoint(ENDPOINT, {
  params: {
    url: { required: true, type: 'https-url', hosts: ['www.douyin.com', 'jingxuan.douyin.com'], path: /^\/(?:m\/)?video\/\d+\/?$/ }
  },
  validateData: data => Array.isArray(data?.medias) && data?.medias.some(item => !!httpsUrl(item?.url))
});

module.exports = { snowpingDownloaderDouyin };
if (require.main === module) cli();
