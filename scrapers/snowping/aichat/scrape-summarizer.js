#!/usr/bin/env node
'use strict';

/**
 * Name : AI Summarizer
 * Creator : lmavour
 * Source : https://api.snowping.cfd/docs
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Meringkas teks dan mengembalikan ringkasannya di data.text.
 * Note : node scrapers/snowping/aichat/scrape-summarizer.js --help
 */

const { snowpingChat } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/aichat/summarizer';
const { scrape: snowpingSummarizer, cli } = snowpingChat(ENDPOINT, {
  params: {
    text: { required: true, maxLength: 12000 },
    mode: { choices: ['ai'] },
    length: { min: 1, max: 1000 },
    lang: { maxLength: 16, pattern: /^[a-z]{2,3}(?:-[a-z0-9]+)?$/i }
  },
  answer: result => result?.summary
});

module.exports = { snowpingSummarizer };
if (require.main === module) cli();
