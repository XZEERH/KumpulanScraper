/**
 * Name: tikosa-downloader
 * Creator: Razeerh
 * Source: https://whatsapp.com/channel/0029VbCN4sQLo4hhDCkOHX1m
 * Base Web/Apps: https://tikosa.app/
 * Type: Scraper/JSON
 * Description: TikTok downloader engine (video, HD, watermark, audio, cover, photos) via direct TikWM API.
 * Date: 30-11-2026
 * Note: Reverse-engineered from tikosa.app providers.js. No browser needed. CLI: node scrape-tikosa.js "<tiktok-url>" [output.json]
 **/

import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const API_BASES = ['https://www.tikwm.com/api/', 'https://tikwm.com/api/'];
const TIMEOUT_MS = 12000;
const RETRY_DELAY_MS = 700;
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const HTTP_STATUS = {
  200: 'OK',
  400: 'Bad Request',
  404: 'Not Found',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function extractTiktokUrl(input) {
  const text = String(input ?? '').trim();
  if (!text) return null;

  let candidate = text.match(/https?:\/\/[^\s"'<>]+/i)?.[0];
  if (!candidate) {
    const bare = text.match(/(?:^|\s)((?:www\.|m\.|vt\.|vm\.)?tiktok\.com\/[^\s"'<>]+)/i)?.[1];
    if (!bare) return null;
    candidate = `https://${bare}`;
  }

  candidate = candidate.replace(/[),.;!?]+$/g, '');

  let url;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();
  if (host !== 'tiktok.com' && !host.endsWith('.tiktok.com')) return null;

  url.search = '';
  url.hash = '';
  return url.toString();
}

function isoDate(seconds) {
  const value = Number(seconds);
  return Number.isFinite(value) && value > 0 ? new Date(value * 1000).toISOString() : null;
}

async function requestTikwm(tiktokUrl) {
  const targets = [API_BASES[0], API_BASES[0], API_BASES[1]];
  let lastError;

  for (const base of targets) {
    try {
      const res = await fetch(`${base}?url=${encodeURIComponent(tiktokUrl)}&hd=1`, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json, text/plain, */*',
          Referer: 'https://www.tikwm.com/',
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);

      const json = JSON.parse(await res.text());

      if (json?.code !== 0 && /limit|too many|rate/i.test(json?.msg || '')) {
        lastError = Object.assign(new Error(json.msg), { status: 429 });
        await delay(1500);
        continue;
      }

      return json;
    } catch (err) {
      lastError = err;
      await delay(RETRY_DELAY_MS);
    }
  }

  throw lastError;
}

function normalize(data, sourceUrl) {
  const images = Array.isArray(data.images) ? data.images.filter(Boolean) : [];
  const music = data.music_info || {};
  const author = data.author || {};
  const isPhoto = images.length > 0;

  return {
    id: data.id ?? null,
    type: isPhoto ? 'photo' : 'video',
    title: data.title ?? '',
    region: data.region ?? null,
    duration: data.duration || null,
    created_at: isoDate(data.create_time),
    source_url: sourceUrl,
    author: {
      id: author.id ?? null,
      username: author.unique_id ?? null,
      nickname: author.nickname ?? null,
      avatar: author.avatar ?? null,
    },
    stats: {
      views: data.play_count ?? null,
      likes: data.digg_count ?? null,
      comments: data.comment_count ?? null,
      shares: data.share_count ?? null,
      downloads: data.download_count ?? null,
      saves: data.collect_count ?? null,
    },
    music: {
      id: music.id ?? null,
      title: music.title ?? null,
      author: music.author ?? null,
      album: music.album || null,
      original: music.original ?? null,
      duration: music.duration || null,
      created_at: isoDate(music.create_time),
      cover: music.cover ?? null,
      url: data.music ?? music.play ?? null,
    },
    cover: {
      default: data.cover ?? null,
      origin: data.origin_cover ?? null,
      dynamic: data.ai_dynamic_cover ?? null,
    },
    downloads: {
      video: isPhoto ? null : data.play ?? null,
      video_hd: isPhoto ? null : data.hdplay ?? null,
      video_watermark: isPhoto ? null : data.wmplay ?? null,
      audio: data.music ?? music.play ?? null,
      cover: data.origin_cover ?? data.cover ?? null,
      images,
      size: {
        video: isPhoto ? null : data.size || null,
        video_hd: isPhoto ? null : data.hd_size || null,
        video_watermark: isPhoto ? null : data.wm_size || null,
      },
    },
    provider: 'TikWM',
  };
}

function success(sourceUrl, media) {
  return [
    {
      status: 200,
      response: HTTP_STATUS[200],
      provider: 'TikWM',
      source: sourceUrl,
      scraped_at: new Date().toISOString(),
    },
    {
      data: [media],
    },
  ];
}

function failure(status, message, sourceUrl = null) {
  const response = HTTP_STATUS[status] ?? 'Unknown';
  return [
    {
      status,
      response,
      ...(sourceUrl ? { source: sourceUrl } : {}),
      error: `ERROR ${status} ${response}: ${message}`,
      scraped_at: new Date().toISOString(),
    },
    {
      data: [],
    },
  ];
}

export async function scrapeTikosa(input) {
  const sourceUrl = extractTiktokUrl(input);
  if (!sourceUrl) {
    return failure(400, 'Invalid or missing TikTok URL');
  }

  try {
    const json = await requestTikwm(sourceUrl);

    if (json?.code !== 0 || !json?.data) {
      const message = json?.msg || 'No data returned by provider';
      const status = /url parsing/i.test(message) ? 400 : 404;
      return failure(status, message, sourceUrl);
    }

    const media = normalize(json.data, sourceUrl);
    const hasMedia = Boolean(
      media.downloads.video ||
        media.downloads.video_hd ||
        media.downloads.video_watermark ||
        media.downloads.images.length,
    );

    if (!hasMedia) {
      return failure(404, 'No downloadable media found for this post', sourceUrl);
    }

    return success(sourceUrl, media);
  } catch (err) {
    const status = err?.status === 429 ? 429 : 500;
    const message = err?.name === 'TimeoutError' || err?.name === 'AbortError'
      ? `Request timeout after ${TIMEOUT_MS}ms`
      : err?.message || 'Unexpected error';
    return failure(status, message, sourceUrl);
  }
}

export default scrapeTikosa;

const isCli = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isCli) {
  const input = process.argv[2];
  if (!input) {
    console.error('Usage: node scrape-tikosa.js "<tiktok-url>" [output.json]');
    process.exit(1);
  }

  const outputPath = resolve(process.argv[3] || 'result.json');
  const result = await scrapeTikosa(input);

  writeFileSync(outputPath, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));

  process.exit(result[0].status === 200 ? 0 : 1);
}
