#!/usr/bin/env node
'use strict';

/**
 * Name : Spotify Downloader
 * Creator : lmavour
 * Source : https://api.snowping.cfd/docs
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Mengambil tautan media publik berizin melalui Spotify Downloader tanpa mengunduh berkasnya.
 * Note : node scrapers/snowping/downloader/scrape-spotify.js --help
 */

const { httpsUrl } = require('../../lib/scraper-utils');
const { snowpingEndpoint } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/downloader/spotify';
const { scrape: snowpingDownloaderSpotify, cli } = snowpingEndpoint(ENDPOINT, {
  params: {
    url: { required: true, type: 'https-url', hosts: ['open.spotify.com'], path: /^\/track\/[a-zA-Z0-9]{22}\/?$/ }
  },
  validateData: data => !!httpsUrl(data?.download_url)
});

module.exports = { snowpingDownloaderSpotify };
if (require.main === module) cli();
