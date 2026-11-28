#!/usr/bin/env node
'use strict';

/**
 * Name : Open AI
 * Creator : lmavour
 * Source : https://api.snowping.cfd/docs
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Mengirim pesan ke Open AI dan mengembalikan jawaban di data.text.
 * Note : node scrapers/snowping/aichat/scrape-openai.js --help
 */

const { snowpingChat } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/aichat/openai';
const { scrape: snowpingOpenAI, cli } = snowpingChat(ENDPOINT, {
  params: {
    q: { required: true, maxLength: 6000 },
    session: { maxLength: 8192 }
  }
});

module.exports = { snowpingOpenAI };
if (require.main === module) cli();
