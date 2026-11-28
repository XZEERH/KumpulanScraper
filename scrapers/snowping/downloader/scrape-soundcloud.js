#!/usr/bin/env node
'use strict';

/**
 * Name : SoundCloud Downloader
 * Creator : lmavour
 * Source : https://api.snowping.cfd/docs
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Mengambil tautan media publik berizin melalui SoundCloud Downloader tanpa mengunduh berkasnya.
 * Note : node scrapers/snowping/downloader/scrape-soundcloud.js --help
 */

const { httpsUrl } = require('../../lib/scraper-utils');
const { snowpingEndpoint } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/downloader/soundcloud';
const { scrape: snowpingDownloaderSoundcloud, cli } = snowpingEndpoint(ENDPOINT, {
  params: {
    url: { required: true, type: 'https-url', hosts: ['soundcloud.com', 'www.soundcloud.com'], path: /^\/[\w-]+\/[\w-]+\/?$/ }
  },
  validateData: data => !!httpsUrl(data?.download)
});

module.exports = { snowpingDownloaderSoundcloud };
if (require.main === module) cli();
