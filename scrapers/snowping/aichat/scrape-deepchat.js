#!/usr/bin/env node
'use strict';

/**
 * Name : DeepAI Chat
 * Creator : lmavour
 * Source : https://api.snowping.cfd/docs
 * Base Web : https://api.snowping.cfd
 * Type : Scraper
 * Description : Mengirim pesan ke DeepAI Chat dan mengembalikan jawaban di data.text.
 * Note : node scrapers/snowping/aichat/scrape-deepchat.js --help
 */

const { snowpingChat } = require('../../lib/snowping');
const ENDPOINT = 'https://api.snowping.cfd/api/aichat/deepchat';
const { scrape: snowpingDeepChat, cli } = snowpingChat(ENDPOINT, {
  params: {
    prompt: { required: true, maxLength: 6000 },
    image: { type: 'image-url' },
    model: { maxLength: 120, pattern: /^[\w.:/-]+$/ },
    preset: { maxLength: 64, pattern: /^[\w-]+$/ },
    webAccess: { type: 'boolean' },
    session: { maxLength: 8192 }
  },
  answer: result => result?.text
});

module.exports = { snowpingDeepChat };
if (require.main === module) cli();
