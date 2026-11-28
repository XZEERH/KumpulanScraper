#!/usr/bin/env node
'use strict';

/**
 * Name : DeepAI Code
 * Creator : lmavour
 * Source : https://api.snowping.cfd/docs
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Menghasilkan contoh kode sebagai teks tanpa menjalankan kode tersebut.
 * Note : node scrapers/snowping/aichat/scrape-aicode.js --help
 */

const { snowpingChat } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/aichat/aicode';
const { scrape: snowpingDeepAICode, cli } = snowpingChat(ENDPOINT, {
  params: {
    prompt: { required: true, maxLength: 6000 },
    session: { maxLength: 8192 }
  },
  answer: result => result?.text
});

module.exports = { snowpingDeepAICode };
if (require.main === module) cli();
