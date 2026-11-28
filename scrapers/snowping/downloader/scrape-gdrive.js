#!/usr/bin/env node
'use strict';

/**
 * Name : Google Drive Downloader
 * Creator : lmavour
 * Source : https://api.snowping.cfd/docs
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Mengambil tautan media publik berizin melalui Google Drive Downloader tanpa mengunduh berkasnya.
 * Note : node scrapers/snowping/downloader/scrape-gdrive.js --help
 */

const { httpsUrl } = require('../../lib/scraper-utils');
const { snowpingEndpoint } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/downloader/gdrive';
const { scrape: snowpingDownloaderGdrive, cli } = snowpingEndpoint(ENDPOINT, {
  params: {
    url: { required: true, type: 'https-url', hosts: ['drive.google.com'], path: /^\/file\/d\/[\w-]+\/view\/?$/ }
  },
  validateData: data => !!httpsUrl(data?.downloadUrl)
});

module.exports = { snowpingDownloaderGdrive };
if (require.main === module) cli();
