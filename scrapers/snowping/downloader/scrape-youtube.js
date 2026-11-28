#!/usr/bin/env node
'use strict';

/**
 * Name : Audio dan Video YouTube
 * Creator : lmavour
 * Source : https://api.snowping.cfd/api/downloader/youtube
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Mengambil metadata dan tautan audio atau video YouTube berizin tanpa mengunduh berkasnya.
 * Note : node scrapers/snowping/downloader/scrape-youtube.js --url "https://www.youtube.com/watch?v=aqz-KE-bpKQ" --format mp3
 */

const { hasText, httpsUrl } = require('../../lib/scraper-utils');
const { snowpingEndpoint } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/downloader/youtube';
const { scrape: snowpingYouTube, cli } = snowpingEndpoint(ENDPOINT, {
  params: {
    url: {
      required: true, type: 'https-url', hosts: ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'], queryKeys: ['v'],
      validateUrl: ({ hostname, pathname, searchParams }) => hostname === 'youtu.be' ? /^\/[\w-]{11}\/?$/.test(pathname)
        : pathname === '/watch' && /^[\w-]{11}$/.test(searchParams.get('v') ?? '')
    },
    format: { default: 'mp3', choices: ['mp3', '144', '240', '360', '480', '720', '1080'] }
  },
  validateData: (data) => hasText(data?.video?.title) && !!httpsUrl(data.download?.url)
});

module.exports = { snowpingYouTube };
if (require.main === module) cli();
