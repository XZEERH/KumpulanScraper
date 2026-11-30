#!/usr/bin/env node
'use strict';

/**
 * Name : Katalog Penyedia CDN
 * Creator : lmavour
 * Source : http://localhost:3000/providers.js
 * Base Web : http://localhost:3000/
 * Type : Scraper
 * Description : Membaca metadata Provider Index dari snapshot atau katalog lokal, tanpa mengunggah file.
 * Note : node scrapers/uploader/cdn/scrape-katalog.js --status active --retention temporary
 */

const JSON5 = require('json5');
const { readdirSync } = require('node:fs');
const { request, text, integer, failure, runCLI } = require('../../lib/scraper-utils');

const SOURCE = 'lain-upload';
const ASSET = 'http://localhost:3000/providers.js';
const USAGE = 'Usage: node scrapers/uploader/cdn/scrape-katalog.js [--id <id>] [--q <teks>] ' +
  '[--retention <jenis>] [--status <status>] [--minBytes <byte>] [--limit <jumlah>] [--uploaders] [--live]';

function slug(value, name) {
  const result = text(value, name, 100).toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(result)) throw new Error(`${name} tidak sesuai format`);
  return result;
}

function httpUrl(value) {
  const input = text(value, 'URL katalog', 2048);
  if (!/^https?:\/\/[^/]/i.test(input) || /[\s\\]/.test(input)) throw new Error('URL katalog harus berupa HTTP(S)');
  const url = new URL(input);
  if (url.username || url.password) throw new Error('URL katalog tidak boleh berisi kredensial');
  return url.href;
}

function normalizeProviders(rows) {
  if (!Array.isArray(rows) || !rows.length) throw new Error('Daftar penyedia kosong atau tidak valid');
  const ids = new Set();
  return rows.map((row) => {
    const id = slug(row?.id, 'ID penyedia');
    if (ids.has(id)) throw new Error(`ID penyedia duplikat: ${id}`);
    ids.add(id);
    const domain = text(row.domain, 'Domain', 253).toLowerCase();
    if (!domain.split('.').every((part) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part))) {
      throw new Error(`Domain ${id} tidak valid`);
    }
    if (row.maxBytes !== null && (!Number.isSafeInteger(row.maxBytes) || row.maxBytes < 0)) {
      throw new Error(`maxBytes ${id} harus berupa byte nonnegatif atau null`);
    }
    const { features = [] } = row;
    if (typeof row.caution !== 'boolean' || !Array.isArray(row.sources) || !row.sources.length ||
      !Array.isArray(features)) throw new Error(`Metadata ${id} tidak valid`);
    const status = slug(row.status, 'Status');

    return {
      id, name: text(row.name, 'Nama'), domain, url: httpUrl(row.url),
      status, statusLabel: row.statusLabel === undefined ? status : text(row.statusLabel, 'Label status'),
      maxBytes: row.maxBytes, maxSize: text(row.maxSize, 'Batas ukuran'),
      retentionKind: slug(row.retentionKind, 'Jenis retensi'), retentionLabel: text(row.retentionLabel, 'Label retensi'),
      account: text(row.account, 'Akun'), api: text(row.api, 'API'), caution: row.caution,
      features: features.map((feature) => text(feature, 'Fitur')),
      sources: row.sources.map((source) => ({ label: text(source?.label, 'Label sumber'), url: httpUrl(source.url) }))
    };
  });
}

async function scrapeKatalogCdn(options = {}) {
  const mode = options?.live === true ? 'live' : 'snapshot';
  try {
    if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error('Opsi katalog harus berupa objek');
    if (options.live !== undefined && typeof options.live !== 'boolean') throw new Error('live harus berupa boolean');
    if (options.uploaders !== undefined && typeof options.uploaders !== 'boolean') throw new Error('uploaders harus berupa boolean');
    const id = options.id === undefined ? null : slug(options.id, 'ID penyedia');
    const q = options.q === undefined ? null : text(options.q, 'Kata kunci').toLowerCase();
    const retention = options.retention === undefined ? null : slug(options.retention, 'Jenis retensi');
    const status = options.status === undefined ? null : slug(options.status, 'Status');
    const min = integer(options.minBytes, 0, 0, Number.MAX_SAFE_INTEGER, 'minBytes');
    const limit = options.limit === undefined ? undefined : integer(options.limit, NaN, 1, Number.MAX_SAFE_INTEGER, 'Limit');
    const timeout = integer(options.timeout, 25000, 1, 120000, 'Timeout');

    let rows;
    if (mode === 'live') {
      const body = await request(ASSET, {
        format: 'text', timeout, maxBytes: 256 * 1024, cache: false, redirect: 'error', contact: '',
        headers: { Accept: 'text/javascript, application/javascript, text/plain' }
      });
      // Hanya terima satu penugasan lengkap; isi array dibaca sebagai data JSON5.
      const match = /^\s*window\.PROVIDERS\s*=\s*Object\.freeze\s*\(\s*(\[[\s\S]*\])\s*\)\s*(?:;\s*)?$/.exec(body);
      if (!match) throw new Error('Format pembungkus providers.js tidak sesuai');
      rows = JSON5.parse(match[1]);
    } else {
      rows = require('./providers.json').providers;
    }

    const scripts = new Set(readdirSync(__dirname).filter(file => file !== 'scrape-katalog.js' && /^scrape-[a-z0-9-]+\.js$/.test(file)));
    const providers = normalizeProviders(rows).map(p => {
      const file = `scrape-${p.id}.js`;
      return { ...p, uploadScript: scripts.has(file) ? `scrapers/uploader/cdn/${file}` : null };
    });
    const matches = providers.filter((p) => (!id || p.id === id) && (!retention || p.retentionKind === retention) &&
      (!options.uploaders || p.uploadScript) && (!status || p.status === status) && (min === 0 || (p.maxBytes !== null && p.maxBytes >= min)) &&
      (!q || [p.id, p.name, p.domain, p.maxSize, p.retentionLabel, p.account, p.api, p.statusLabel, ...p.features]
        .some((value) => value.toLowerCase().includes(q))));
    return { status: true, source: SOURCE, mode, total: providers.length, matched: matches.length, data: matches.slice(0, limit) };
  } catch (error) { return { ...failure(SOURCE, error), mode, total: 0, matched: 0, data: [] }; }
}

module.exports = { scrapeKatalogCdn };
if (require.main === module) runCLI(SOURCE, USAGE, (args) => {
  if (args._.length) throw new Error(USAGE);
  return scrapeKatalogCdn(args);
}, ['id', 'q', 'retention', 'status', 'minBytes'], ['live', 'uploaders'], { allowEmpty: true });
