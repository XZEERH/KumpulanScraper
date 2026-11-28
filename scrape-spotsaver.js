/**
 * Name : Spotsaver
 * Creator : Razeerh
 * Source : https://whatsapp.com/channel/0029VbCN4sQLo4hhDCkOHX1m
 * Base Web/Apps : https://spotsaver(.)net
 * Type : Scraper/JSON
 * Description : SpotSaver engine for search, track, playlist, album, artist, preview stream, and MP3 conversion.
 * Note: URL download/stream memiliki masa berlaku, btw Error fix sendiri.
 **/

import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const BASE_URL = 'https://spotsaver.net';
const TIMEOUT = 30000;
const RETRIES = 3;

const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
  'Origin': BASE_URL,
  'Referer': `${BASE_URL}/results/`,
};

const HTTP_STATUS = {
  200: 'OK',
  301: 'Moved Permanently',
  302: 'Found',
  400: 'Bad Request',
  403: 'Forbidden',
  404: 'Not Found',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  502: 'Bad Gateway',
  503: 'Service Unavailable',
  504: 'Gateway Timeout',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const httpError = (status, message) => Object.assign(new Error(message), { status });

const cleanQuery = (value) =>
  String(value ?? '')
    .replace(/[([{]\s*youtube(?:\.com)?\s*[)\]}]/gi, '')
    .replace(/\s*[-|_]+\s*youtube(?:\.com)?\b/gi, '')
    .replace(/\bby\s+youtube\b/gi, '')
    .replace(/\byoutube\b/gi, '')
    .replace(/\s+/g, ' ')
    .replace(/^\s*[-|_]+\s*/, '')
    .replace(/\s*[-|_]+\s*$/, '')
    .trim();

const safeName = (value) =>
  cleanQuery(value)
    .replace(/[/\\?%*:|"<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const isSpotifyInput = (value) =>
  /^(spotify:|https?:\/\/(open\.spotify\.com|spotify\.link)\/|open\.spotify\.com\/|spotify\.link\/)/i.test(String(value ?? '').trim());

const normalizeSpotify = (value) => {
  const input = String(value ?? '').trim();
  if (/^spotify:(track|album|playlist|artist):/i.test(input)) {
    const [, type, id] = input.split(':');
    return `https://open.spotify.com/${type}/${id}`;
  }
  if (/^spotify:user:[^:]+:(track|album|playlist|artist):/i.test(input)) {
    const parts = input.split(':');
    return `https://open.spotify.com/${parts[parts.length - 2]}/${parts[parts.length - 1]}`;
  }
  if (/^spotify\.link\//i.test(input)) return `https://${input}`;
  if (/^open\.spotify\.com\//i.test(input)) return `https://${input}`;
  if (/^https?:\/\/(open\.spotify\.com|spotify\.link)\//i.test(input)) return input.replace(/^http:/i, 'https:');
  return input;
};

const ok = (status, extra, data, meta) => [
  {
    status,
    response: HTTP_STATUS[status] ?? 'OK',
    ...extra,
  },
  {
    data,
    ...(meta ? { meta } : {}),
  },
];

const fail = (status, message) => [
  {
    status,
    response: HTTP_STATUS[status] ?? 'Error',
    error: `ERROR ${status} ${HTTP_STATUS[status] ?? 'Error'}: ${message}`,
  },
  {
    data: [],
  },
];

const safe = (fn) => async (...args) => {
  try {
    return await fn(...args);
  } catch (err) {
    const status = err?.status ?? 500;
    return fail(status, err?.message ?? 'An unexpected error occurred');
  }
};

async function request(path, { method = 'GET', body, headers = {}, timeout = TIMEOUT } = {}) {
  const url = path.startsWith('http') ? path : BASE_URL + path;
  for (let attempt = 1; attempt <= RETRIES; attempt++) {
    try {
      const res = await fetch(url, {
        method,
        headers: {
          ...DEFAULT_HEADERS,
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeout),
        redirect: 'follow',
      });
      const text = await res.text();
      let data = null;
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
      if ([429, 502, 503, 504].includes(res.status) && attempt < RETRIES) {
        await sleep(1500 * attempt);
        continue;
      }
      return {
        status: res.status,
        ok: res.ok,
        data,
        text,
        headers: res.headers,
      };
    } catch (err) {
      if (attempt === RETRIES) {
        const timedOut = err?.name === 'TimeoutError';
        throw httpError(timedOut ? 504 : 502, timedOut ? 'Request timed out' : err?.message ?? 'Network request failed');
      }
      await sleep(1500 * attempt);
    }
  }
}

async function rawSpotify(params) {
  const query = new URLSearchParams(params).toString();
  const res = await request(`/api/spotify/?${query}`);
  if (!res.ok) throw httpError(res.status, res.data?.error ?? res.text ?? 'Spotify request failed');
  return res.data ?? {};
}

async function rawSearch(query) {
  const data = await rawSpotify({ q: query });
  return {
    type: data.type ?? 'search',
    query: data.query ?? query,
    items: Array.isArray(data.items) ? data.items : [],
  };
}

async function rawResolve(input) {
  const data = await rawSpotify({ url: normalizeSpotify(input) });
  return {
    type: data.type ?? 'unknown',
    meta: data.meta ?? null,
    items: Array.isArray(data.items) ? data.items : [],
  };
}

async function rawVideoId(track) {
  if (track?.videoId) {
    return {
      success: true,
      videoId: track.videoId,
      candidateIds: Array.isArray(track.candidateIds) ? track.candidateIds : [],
    };
  }

  const title = cleanQuery(track?.title);
  const artist = cleanQuery(track?.artist);
  if (!title) throw httpError(400, 'Missing title');

  const res = await request('/api/get-id/', {
    method: 'POST',
    body: {
      title,
      artist,
      duration: Number(track?.duration) || undefined,
    },
  });

  if (!res.ok || !res.data?.success || !res.data?.videoId) {
    throw httpError(res.status || 502, res.data?.error ?? 'Could not resolve a matching YouTube video');
  }

  return {
    success: true,
    videoId: res.data.videoId,
    candidateIds: Array.isArray(res.data.candidateIds) ? res.data.candidateIds : [],
  };
}

async function rawDownload(track, opts = {}) {
  const format = opts.format || 'mp3';
  const licenseKey = opts.licenseKey ?? opts.license ?? null;
  const video = await rawVideoId(track);
  const title = safeName([track?.title, track?.artist].filter(Boolean).join(' - ')) || 'track';

  const res = await request('/api/download/', {
    method: 'POST',
    body: {
      videoId: video.videoId,
      candidateIds: video.candidateIds,
      format,
      title,
      licenseKey,
    },
  });

  if (!res.ok) throw httpError(res.status, res.data?.error ?? 'Conversion failed');

  const data = res.data ?? {};
  const rawUrl = data.downloadUrl || data.url || data.fileUrl || data.mediaUrl;
  if (!rawUrl) throw httpError(res.status || 502, data.error ?? 'No download URL returned');

  const downloadUrl = rawUrl.startsWith('http') ? rawUrl : BASE_URL + rawUrl;
  const streamUrl = `${BASE_URL}/api/download/?url=${encodeURIComponent(downloadUrl)}&name=${encodeURIComponent(title)}&ext=${encodeURIComponent(format)}`;

  let expiresAt = null;
  try {
    const exp = Number(new URL(downloadUrl).searchParams.get('exp'));
    if (exp) expiresAt = new Date(exp).toISOString();
  } catch {
    expiresAt = null;
  }

  return {
    videoId: video.videoId,
    candidateIds: video.candidateIds,
    downloadUrl,
    streamUrl,
    filename: data.filename ?? `${title}.${format}`,
    format,
    expiresAt,
  };
}

async function pickTrack(input, opts = {}) {
  if (input && typeof input === 'object') return { ...input };

  const value = String(input ?? '').trim();
  if (!value) throw httpError(400, 'Provide a search query or Spotify URL');

  if (opts.videoId) {
    return {
      title: cleanQuery(opts.title || value),
      artist: cleanQuery(opts.artist),
      duration: Number(opts.duration) || undefined,
      videoId: opts.videoId,
      candidateIds: [],
      sourceType: 'video-id',
    };
  }

  if (isSpotifyInput(value)) {
    const resolved = await rawResolve(value);
    if (!resolved.items.length) throw httpError(404, 'No tracks found for this Spotify URL');
    const index = Math.max(0, Number(opts.index) || 0);
    const item = resolved.items[index] ?? resolved.items[0];
    return {
      ...item,
      sourceType: resolved.type,
      sourceMeta: resolved.meta,
    };
  }

  const search = await rawSearch(value);
  let items = search.items;

  if (opts.artist) {
    const wanted = String(opts.artist).toLowerCase();
    const filtered = items.filter((item) => String(item?.artist ?? '').toLowerCase().includes(wanted));
    if (filtered.length) items = filtered;
  }

  if (!items.length) {
    return {
      title: cleanQuery(opts.title || value),
      artist: cleanQuery(opts.artist),
      duration: Number(opts.duration) || undefined,
      sourceType: 'query',
    };
  }

  const index = Math.max(0, Number(opts.index) || 0);
  const item = items[index] ?? items[0];
  return {
    ...item,
    sourceType: 'search',
    sourceMeta: null,
  };
}

async function enrichWithMp3(result, opts = {}) {
  const [head, body] = result;
  if (head.status !== 200) return result;

  const items = Array.isArray(body.data) ? body.data : [];
  const limit = opts.limit ? Math.max(1, Number(opts.limit)) : items.length;
  const enriched = [];

  for (const item of items.slice(0, limit)) {
    const [itemHead, itemBody] = await mp3(item, opts);
    if (itemHead.status === 200) {
      enriched.push(itemBody.data[0]);
    } else {
      enriched.push({ ...item, error: itemHead.error });
    }
    await sleep(1200);
  }

  return [
    {
      ...head,
      mp3: true,
      available: items.length,
      requested: Math.min(limit, items.length),
      resolved: enriched.filter((item) => !item.error).length,
    },
    {
      ...body,
      data: enriched,
    },
  ];
}

export const search = safe(async (query) => {
  const value = String(query ?? '').trim();
  if (!value) throw httpError(400, 'Provide a search query');
  const result = await rawSearch(value);
  return ok(200, {
    type: 'search',
    query: result.query,
    page: 1,
    total: result.items.length,
    hasMore: false,
  }, result.items);
});

export const resolve = safe(async (input) => {
  const result = await rawResolve(input);
  return ok(200, {
    type: result.type,
    ...(result.meta ? { meta: result.meta } : {}),
  }, result.items);
});

export const track = safe(async (input) => {
  const result = await rawResolve(input);
  if (result.type !== 'track') throw httpError(400, `Expected a track URL, got ${result.type}`);
  return ok(200, { type: 'track' }, result.items);
});

export const playlist = safe(async (input) => {
  const result = await rawResolve(input);
  if (result.type !== 'playlist') throw httpError(400, `Expected a playlist URL, got ${result.type}`);
  return ok(200, { type: 'playlist', meta: result.meta }, result.items);
});

export const album = safe(async (input) => {
  const result = await rawResolve(input);
  if (result.type !== 'album') throw httpError(400, `Expected an album URL, got ${result.type}`);
  return ok(200, { type: 'album', meta: result.meta }, result.items);
});

export const artist = safe(async (input) => {
  const result = await rawResolve(input);
  if (result.type !== 'artist') throw httpError(400, `Expected an artist URL, got ${result.type}`);
  return ok(200, { type: 'artist', meta: result.meta }, result.items);
});

export const getVideoId = safe(async (title, artist, duration) => {
  const data = await rawVideoId({ title, artist, duration });
  return ok(200, { type: 'video-id' }, [data]);
});

export const mp3 = safe(async (input, opts = {}) => {
  const item = await pickTrack(input, opts);
  const download = await rawDownload(item, opts);
  return ok(200, { type: 'mp3' }, [{ ...item, ...download }]);
});

export const stream = safe(async (input, opts = {}) => {
  const item = await pickTrack(input, opts);
  const download = await rawDownload(item, opts);
  return ok(200, { type: 'stream' }, [{ ...item, previewUrl: item.previewUrl ?? null, ...download }]);
});

export const auto = safe(async (input, opts = {}) => {
  const value = String(input ?? '').trim();
  if (!value) throw httpError(400, 'Provide a query or Spotify URL');
  if (isSpotifyInput(value)) return await resolve(value);
  return await search(value);
});

const HELP = `SpotSaver scraper (no browser required)

Usage:
  node scrape-spotsaver.js search <query>
  node scrape-spotsaver.js track <spotify-url>
  node scrape-spotsaver.js playlist <spotify-url> [--mp3] [--limit N]
  node scrape-spotsaver.js album <spotify-url> [--mp3] [--limit N]
  node scrape-spotsaver.js artist <spotify-url> [--mp3] [--limit N]
  node scrape-spotsaver.js url <spotify-url> [--mp3] [--limit N]
  node scrape-spotsaver.js auto <query-or-spotify-url>
  node scrape-spotsaver.js mp3 <query-or-spotify-url> [options]
  node scrape-spotsaver.js stream <query-or-spotify-url> [options]
  node scrape-spotsaver.js video-id <title> [--artist <name>] [--duration <sec>]

Options:
  --artist <name>     Filter search results or direct lookup
  --title <title>     Override title for direct lookup
  --duration <sec>    Track duration for better matching
  --index <n>         Pick the nth result/track (default: 0)
  --limit <n>         Limit bulk --mp3 resolution
  --video-id <id>     Skip get-id and use a known YouTube videoId
  --format <ext>      Download format (default: mp3)
  --license <key>     Optional licenseKey for /api/download/
  --out <file>        Output JSON file (default: result.json)

Every run writes the same JSON to result.json.`;

const parseArgs = (argv) => {
  const [command, ...rest] = argv;
  const positional = [];
  const opts = {};

  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      const next = rest[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        opts[key] = next;
        i++;
      } else {
        opts[key] = true;
      }
    } else {
      positional.push(arg);
    }
  }

  return {
    command,
    input: positional.join(' '),
    opts,
  };
};

const commands = {
  search: (input) => search(input),
  track: (input) => track(input),
  playlist: (input) => playlist(input),
  album: (input) => album(input),
  artist: (input) => artist(input),
  url: (input) => resolve(input),
  resolve: (input) => resolve(input),
  auto: (input, opts) => auto(input, opts),
  mp3: (input, opts) => mp3(input, opts),
  stream: (input, opts) => stream(input, opts),
  'video-id': (input, opts) => getVideoId(input, opts.artist, opts.duration),
};

const main = async () => {
  const { command, input, opts } = parseArgs(process.argv.slice(2));

  if (!command || command === 'help' || command === '--help') {
    console.log(HELP);
    return;
  }

  const handler = commands[command];
  if (!handler) {
    const result = fail(400, `Unknown command "${command}". Run: node scrape-spotsaver.js help`);
    fs.writeFileSync(opts.out || 'result.json', JSON.stringify(result, null, 2));
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = 1;
    return;
  }

  let result = await handler(input, opts);

  if (opts.mp3 && ['playlist', 'album', 'artist', 'url', 'resolve'].includes(command)) {
    result = await enrichWithMp3(result, opts);
  }

  const outFile = opts.out || 'result.json';
  fs.writeFileSync(outFile, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result[0]?.status >= 400 ? 1 : 0;
};

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  main().catch((err) => {
    const result = fail(err?.status ?? 500, err?.message ?? 'An unexpected error occurred');
    fs.writeFileSync('result.json', JSON.stringify(result, null, 2));
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = 1;
  });
}
