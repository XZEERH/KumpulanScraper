'use strict';

const { hasText, jsonEndpoint } = require('./scraper-utils');

function snowpingEndpoint(url, { field = 'result', selectResult = result => result, ...options }) {
  return jsonEndpoint(url, {
    source: 'snowping', interval: 2500, timeout: 30000, cache: false, ...options,
    selectData: (payload) => {
      if (payload?.status !== 200 || payload.error) return null;
      const result = field ? payload[field] : payload;
      if (result == null || result === false || result.error || result.status === false || result.success === false) return null;
      return selectResult(result, payload);
    }
  });
}

function snowpingChat(url, { params, answer = result => result }) {
  const key = params.sessionId ? 'sessionId' : params.session ? 'session' : null;
  return snowpingEndpoint(url, {
    params,
    selectResult: (result, payload) => {
      const text = answer(result);
      if (!hasText(text) || /^\s*(?:<!doctype html|<html\b|internal server error\s*$|bad gateway\s*$|service unavailable\s*$)/i.test(text)) return null;
      const data = { text };
      if (key) {
        const session = result[key] ?? result.sesiKey ?? payload[key];
        if (hasText(session)) data[key] = session;
      }
      return data;
    }
  });
}

module.exports = { snowpingEndpoint, snowpingChat };
