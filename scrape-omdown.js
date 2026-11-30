/**
 * Name : omdown-fixed
 * Creator : Razeerh
 * Source : https://whatsapp.com/channel/0029VbCN4sQLo4hhDCkOHX1m
 * Base Web/Apps : https://omdown(.)site
 * Type : Scraper/JSON
 * Description : All-in-one omdown downloader resolver for every supported platform. Reverse engineered from the Next.js server action.
 * Note : Direct stream URL memakai cookie sesi dan kedaluwarsa sekitar 15 menit serta terikat ke jaringan peminta. Ada 5 platform gagal karena sisi server omdown nya, bukan engine scrape berikut: douyin, rednote, snackvideo, mangadex dan pinedrama.
 **/

import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const BASE_URL = 'https://www.omdown.site';
const LOCALE = 'id';
const ACTION_FALLBACK = '70516a7ceba440173e417c61be9db79a38ee7b121d';
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const TIMEOUT = 30000;
const DOWNLOAD_TIMEOUT = 300000;
const HTTP_STATUS = {
  200: 'OK',
  301: 'Moved Permanently',
  302: 'Found',
  400: 'Bad Request',
  403: 'Forbidden',
  404: 'Not Found',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  503: 'Service Unavailable',
  504: 'Gateway Timeout',
};

let actionId = ACTION_FALLBACK;

function fail(message, status = 500) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function statusFromMessage(message = '') {
  if (/batas permintaan|rate.?limit|too many|terlalu banyak|coba lagi dalam/i.test(message)) return 429;
  if (/akses ditolak|access forbidden|forbidden|origin tidak valid/i.test(message)) return 403;
  if (/tidak ditemukan|tidak ada|dihapus|not found|404/i.test(message)) return 404;
  if (/tidak didukung|tidak valid|format tautan|wajib diisi|belum berupa|invalid|unsupported/i.test(message)) return 400;
  if (/timeout|terlalu lama|timed out/i.test(message)) return 504;
  return 500;
}

async function request(url, options = {}, timeout = TIMEOUT) {
  return fetch(url, {
    ...options,
    signal: AbortSignal.timeout(timeout),
  });
}

function readCookies(response) {
  const list = typeof response.headers.getSetCookie === 'function'
    ? response.headers.getSetCookie()
    : (response.headers.get('set-cookie') ? [response.headers.get('set-cookie')] : []);
  const jar = new Map();
  for (const item of list) {
    const pair = item.split(';')[0];
    const index = pair.indexOf('=');
    if (index > 0) jar.set(pair.slice(0, index), pair.slice(index + 1));
  }
  return [...jar].map(([key, value]) => `${key}=${value}`).join('; ');
}

async function discoverAction() {
  const page = await request(`${BASE_URL}/${LOCALE}`, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml',
    },
  });
  if (!page.ok) throw fail(`Gagal membuka halaman omdown (HTTP ${page.status}).`, page.status);
  const html = await page.text();
  const chunks = [...new Set([...html.matchAll(/\/_next\/static\/chunks\/[A-Za-z0-9_.-]+\.js/g)].map((match) => match[0]))];
  const results = await Promise.all(chunks.map(async (chunk) => {
    try {
      const response = await request(BASE_URL + chunk, {
        headers: {
          'User-Agent': USER_AGENT,
        },
      });
      return response.ok ? await response.text() : '';
    } catch {
      return '';
    }
  }));
  for (const script of results) {
    const match = script.match(/createServerReference\)\("([0-9a-f]{42})"[^)]*resolveMediaAction/);
    if (match) {
      actionId = match[1];
      return actionId;
    }
  }
  return null;
}

function parseFlight(body) {
  const rows = {};
  let position = 0;
  while (position < body.length) {
    if (body[position] === ':') {
      const lineEnd = body.indexOf('\n', position);
      position = lineEnd === -1 ? body.length : lineEnd + 1;
      continue;
    }
    const row = /^([0-9a-f]+):/.exec(body.slice(position));
    if (!row) break;
    const id = row[1];
    const tag = body[position + row[0].length];
    if (tag === 'T') {
      const comma = body.indexOf(',', position + row[0].length);
      const length = parseInt(body.slice(position + row[0].length + 1, comma), 16);
      rows[id] = body.slice(comma + 1, comma + 1 + length);
      position = comma + 1 + length;
    } else {
      const lineEnd = body.indexOf('\n', position);
      const end = lineEnd === -1 ? body.length : lineEnd;
      rows[id] = body.slice(position + row[0].length, end);
      position = end + 1;
    }
  }

  const resultId = Object.keys(rows).find((id) => rows[id].startsWith('{"success"'));
  if (!resultId) return null;
  const raw = JSON.parse(rows[resultId]);

  const resolve = (value) => {
    if (typeof value === 'string') {
      if (value === '$undefined' || value === '$null') return null;
      if (/^\$[0-9a-f]+$/.test(value)) return rows[value.slice(1)] ?? value;
      return value;
    }
    if (Array.isArray(value)) return value.map(resolve);
    if (value && typeof value === 'object') {
      for (const key of Object.keys(value)) value[key] = resolve(value[key]);
      return value;
    }
    return value;
  };
  return resolve(raw);
}

function absoluteUrl(value) {
  if (typeof value !== 'string' || !value) return value;
  if (value.startsWith('/')) return BASE_URL + value;
  return value;
}

function normalizeUrls(value) {
  if (Array.isArray(value)) return value.map(normalizeUrls);
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (typeof child === 'string' && (key === 'url' || key === 'authorAvatar' || /Url$/.test(key))) {
        value[key] = absoluteUrl(child);
      } else {
        value[key] = normalizeUrls(child);
      }
    }
  }
  return value;
}

function expandArchives(data) {
  const formats = Array.isArray(data.formats) ? data.formats : [];
  data.formats = formats;
  const slides = Array.isArray(data.slides) ? data.slides : [];
  data.slides = slides;

  for (const format of formats) {
    format.direct = Boolean(format.downloadUrl && /^https?:\/\//i.test(format.downloadUrl));
  }
  for (const format of formats) {
    if (format.id === 'all-slides' || format.downloadUrl === 'all-slides') {
      format.archive = 'slides';
      format.downloadUrl = null;
      format.files = slides
        .map((slide, index) => ({
          url: slide.url || slide.previewUrl || slide.thumbnailUrl,
          type: slide.type || 'image',
          index: slide.index ?? index,
        }))
        .filter((file) => file.url);
      const audioCount = Number((format.description || '').match(/(\d+)\s*(?:lagu|audio|mp3|musik|music)/i)?.[1] || 0);
      if (audioCount > 0) {
        const audio = formats
          .filter((item) => item !== format && item.kind === 'audio' && item.direct)
          .slice(0, audioCount);
        for (const track of audio) {
          format.files.push({
            url: track.downloadUrl,
            id: track.id,
            label: track.label,
            type: 'audio',
            ext: track.ext || 'mp3',
            index: format.files.length,
          });
        }
      }
    } else if (format.id === 'all-playlist' || format.downloadUrl === 'all-playlist') {
      format.archive = 'playlist';
      format.downloadUrl = null;
      format.files = formats
        .filter((item) => item !== format && item.kind === 'audio' && /^https?:\/\//i.test(item.downloadUrl || ''))
        .map((item) => ({
          url: item.downloadUrl,
          id: item.id,
          label: item.label,
        }));
    }
  }
  return data;
}

export async function resolveMedia(input = '') {
  let url = String(input).trim();
  const found = url.match(/https?:\/\/[^\s]+/i);
  if (found) url = found[0];
  else if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw fail('URL tidak valid. Tempel tautan publik yang lengkap.', 400);
  }
  if (!/^https?:$/.test(parsed.protocol)) throw fail('URL harus memakai http atau https.', 400);

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await request(`${BASE_URL}/${LOCALE}`, {
      method: 'POST',
      headers: {
        'User-Agent': USER_AGENT,
        'Content-Type': 'text/plain;charset=UTF-8',
        Accept: 'text/x-component',
        'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
        'Next-Action': actionId,
        Origin: BASE_URL,
        Referer: `${BASE_URL}/${LOCALE}`,
      },
      body: JSON.stringify([url, '', LOCALE]),
    });

    const body = await response.text();
    const actionMissing = response.headers.get('x-nextjs-action-not-found') === '1' || /Server action not found/i.test(body);
    if (actionMissing && attempt === 0) {
      const discovered = await discoverAction();
      if (discovered) continue;
      throw fail('Server action omdown tidak ditemukan. Website mungkin sedang diperbarui.', 500);
    }
    if (response.status >= 400 && !body.includes('"success"')) {
      throw fail(`Omdown membalas HTTP ${response.status}.`, response.status);
    }

    const flight = parseFlight(body);
    if (!flight) throw fail('Respons mesin omdown tidak dapat dibaca. Coba lagi.', 500);
    if (!flight.success) throw fail(flight.error || 'Gagal mengambil media.', statusFromMessage(flight.error));
    if (!flight.data || (!Array.isArray(flight.data.formats) && !Array.isArray(flight.data.slides))) {
      throw fail('Media tidak ditemukan atau tidak memiliki data unduhan.', 404);
    }

    const data = expandArchives(normalizeUrls(flight.data));
    if (data.formats.length === 0 && data.slides.length === 0) {
      throw fail('Media tidak memiliki format yang bisa diunduh.', 404);
    }
    return {
      data,
      cookie: readCookies(response),
    };
  }
  throw fail('Gagal memanggil mesin omdown.', 500);
}

export async function scrape(input = '') {
  try {
    const { data, cookie } = await resolveMedia(input);
    const meta = {
      status: 200,
      response: 'OK',
      creator: 'Razeerh',
      platform: data.platform || null,
      url: data.rawUrl || String(input).trim(),
    };
    if (cookie) {
      meta.session = {
        cookie,
        userAgent: USER_AGENT,
      };
    }
    return [
      meta,
      {
        data: [data],
      },
    ];
  } catch (error) {
    const status = error.status || statusFromMessage(error.message);
    const response = HTTP_STATUS[status] || 'Unknown';
    return [
      {
        status,
        response,
        error: `ERROR ${status} ${response}: ${error.message}`,
      },
      {
        data: [],
      },
    ];
  }
}

export async function download(input, formatId = '', destination = process.cwd()) {
  const { data, cookie } = await resolveMedia(input);
  const formats = data.formats || [];
  const selected = formatId
    ? formats.find((format) => format.id === formatId)
    : formats.find((format) => format.kind === 'video' && format.direct)
      || formats.find((format) => format.kind === 'audio' && format.direct)
      || formats.find((format) => format.direct);

  if (!selected) throw fail(`Format "${formatId || 'video'}" tidak tersedia.`, 404);
  if (!selected.direct) throw fail('Format ini adalah arsip. Gunakan daftar files di JSON.', 400);

  const response = await request(selected.downloadUrl, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: '*/*',
      Origin: BASE_URL,
      Referer: `${BASE_URL}/${LOCALE}`,
      Cookie: cookie,
    },
  }, DOWNLOAD_TIMEOUT);
  if (!response.ok || !response.body) throw fail(`Gagal mengunduh media (HTTP ${response.status}).`, response.status);

  const type = response.headers.get('content-type') || '';
  const extension = (selected.ext || '').replace(/^\./, '') || (type.includes('video/mp4') ? 'mp4' : type.includes('audio/mpeg') ? 'mp3' : type.includes('image/jpeg') ? 'jpg' : type.includes('image/png') ? 'png' : 'bin');
  const title = String(data.title || 'omdown').replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, ' ').trim().slice(0, 100) || 'omdown';
  const target = path.resolve(destination, `${title}.${extension}`);

  fs.mkdirSync(path.dirname(target), { recursive: true });
  await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(target));
  const size = fs.statSync(target).size;

  return {
    status: 200,
    response: 'OK',
    file: target,
    bytes: size,
    format: selected.id,
    platform: data.platform,
    title: data.title,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const input = args.find((argument) => !argument.startsWith('--'));
  if (!input) {
    console.error('Usage: node scrape-omdownFixed.js "<url>" [--stdout]');
    process.exit(1);
  }

  const result = await scrape(input);
  const output = path.resolve(process.cwd(), 'result.json');
  fs.writeFileSync(output, `${JSON.stringify(result, null, 2)}\n`);

  if (args.includes('--stdout')) {
    console.log(JSON.stringify(result, null, 2));
  } else if (result[0].status === 200) {
    const media = result[1].data[0];
    console.log(`OK ${media.platform} | ${media.title}`);
    console.log(`Formats: ${media.formats.length}`);
    for (const format of media.formats) {
      const link = format.archive ? `archive:${format.archive} (${format.files.length} files)` : format.downloadUrl || '-';
      console.log(`- ${format.id} | ${format.label} | ${link}`);
    }
    console.log(`Saved: ${output}`);
    console.log('Direct stream URLs need meta.session.cookie from result.json.');
  } else {
    console.error(result[0].error);
    console.error(`Saved: ${output}`);
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) await main();
