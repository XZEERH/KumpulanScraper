#!/usr/bin/env node
'use strict';

/**
 * Name : Felo AI
 * Creator : lmavour
 * Source : https://api.snowping.cfd/docs
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Mengirim pesan ke Felo AI dan mengembalikan jawaban di data.text.
 * Note : node scrapers/snowping/aichat/scrape-feloai.js --help
 */

const { snowpingChat } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/aichat/feloai';
const { scrape: snowpingFeloAI, cli } = snowpingChat(ENDPOINT, {
  params: {
    text: { required: true, maxLength: 6000 }
  },
  answer: result => result?.text
});

module.exports = { snowpingFeloAI };
if (require.main === module) cli();
