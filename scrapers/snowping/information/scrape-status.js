#!/usr/bin/env node
'use strict';

/**
 * Name : Status Snowping
 * Creator : lmavour
 * Source : https://www.npmjs.com/package/snowping-apis
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Membaca status layanan, jumlah endpoint, dan jumlah kategori tanpa menampilkan log atau data pengguna.
 * Note : node scrapers/snowping/information/scrape-status.js
 */

const { hasText, jsonEndpoint } = require('../../lib/scraper-utils');
const ENDPOINT = 'https://api.snowping.cfd/api/status';
const { scrape: snowpingStatus, cli } = jsonEndpoint(ENDPOINT, {
  source: 'snowping', interval: 2500, cache: false,
  selectData: (payload) => {
    const { status, totalEndpoint, totalMenu } = payload ?? {};
    if (!hasText(status) || ![totalEndpoint, totalMenu].every(n => Number.isSafeInteger(n) && n >= 0)) return null;
    return { status, totalEndpoint, totalMenu };
  }
});

module.exports = { snowpingStatus };
if (require.main === module) cli();
