#!/usr/bin/env node
'use strict';

/**
 * Name : Claude AI
 * Creator : lmavour
 * Source : https://api.snowping.cfd/docs
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Mengirim pesan ke Claude AI dan mengembalikan jawaban di data.text.
 * Note : node scrapers/snowping/aichat/scrape-aiclaude.js --help
 */

const { snowpingChat } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/aichat/aiclaude';
const { scrape: snowpingClaude, cli } = snowpingChat(ENDPOINT, {
  params: {
    q: { required: true, maxLength: 6000 },
    session: { maxLength: 8192 }
  },
  answer: result => result?.answer
});

module.exports = { snowpingClaude };
if (require.main === module) cli();
