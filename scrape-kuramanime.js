/**
 * Name : scrape-kuramanime
 * Creator : Razeerh
 * Source : https://whatsapp.com/channel/0029VbCN4sQLo4hhDCkOHX1m
 * Base Web/Apps : https://v20(.)kuramanime(.)ing
 * Type : Scraper/JSON
 * Description : Streaming anime kuramanime
 * Note : Udah lengkap lah ya (harusnya). Btw Error fix sendiri.
 **/

import * as cheerio from 'cheerio';
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const BASE_URL = 'https://v20.kuramanime.ing';
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const TIMEOUT = 25000;

const AUTH = {
  key: 'rFj8fp1nxMuNfKq',
  token: 'ijjAwj6Jze0kscx',
  pageKey: 'Ub3BzhijicHXZdv',
  serverKey: 'C2XAPerzX1BM7V9',
  authorization: 'kJuHHkaqcBFXiGMHQf6bJw8YAyDcwGD8Ur',
  tokenPath: '/assets/Ks6sqSgloPTlHMl.txt',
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

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
const randomId = (length) => Math.random().toString(36).slice(2, 2 + length);

const absolute = (href) => {
  if (!href || href === '#' || href.startsWith('javascript:')) {
    return null;
  }
  try {
    return new URL(href, BASE_URL).href;
  } catch {
    return null;
  }
};

const stripQuery = (url) => {
  const parsed = new URL(url);
  parsed.search = '';
  parsed.hash = '';
  return parsed.href;
};

const parseAnimeLink = (url) => {
  const match = String(url || '').match(/\/anime\/(\d+)\/([^/?#]+)/);
  if (!match) {
    return {
      id: null,
      slug: null,
    };
  }
  return {
    id: Number(match[1]),
    slug: match[2],
  };
};

const parseEpisodeNumber = (url) => {
  const match = String(url || '').match(/\/episode\/(\d+)/);
  return match ? Number(match[1]) : null;
};

const parsePageNumber = (text) => {
  try {
    return Number(JSON.parse(String(text || '').trim())) || 1;
  } catch {
    return 1;
  }
};

const toUrl = (input) => {
  const value = clean(input);
  if (/^https?:\/\//i.test(value)) {
    return value;
  }
  if (value.startsWith('/')) {
    return BASE_URL + value;
  }
  if (/^\d+$/.test(value)) {
    return `${BASE_URL}/anime/${value}`;
  }
  if (/^anime\//i.test(value) || /^\d+\//.test(value)) {
    return `${BASE_URL}/anime/${value.replace(/^anime\//i, '')}`;
  }
  return `${BASE_URL}/${value}`;
};

const collect = ($, $scope, selector, map) => $scope
  .find(selector)
  .map((_, element) => map($(element)))
  .get();

const texts = ($, $scope, selector) => collect($, $scope, selector, (element) => clean(element.text())).filter(Boolean);

const httpError = (status, message) => Object.assign(new Error(message), {
  status,
});

const scrapeError = (message, status = 200) => Object.assign(new Error(message), {
  status,
});

function createSession() {
  const cookies = new Map();
  return {
    save(response) {
      for (const value of response.headers.getSetCookie?.() || []) {
        const [pair] = value.split(';');
        const index = pair.indexOf('=');
        if (index > 0) {
          cookies.set(pair.slice(0, index).trim(), pair.slice(index + 1).trim());
        }
      }
    },
    headers(extra = {}) {
      const headers = {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        ...extra,
      };
      if (cookies.size) {
        headers.Cookie = [...cookies]
          .map(([key, value]) => `${key}=${value}`)
          .join('; ');
      }
      return headers;
    },
  };
}

async function request(session, url, options = {}) {
  const { headers = {}, ...rest } = options;
  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(url, {
        redirect: 'follow',
        signal: AbortSignal.timeout(TIMEOUT),
        ...rest,
        headers: session.headers(headers),
      });
      session.save(response);
      return response;
    } catch (error) {
      lastError = error;
      if (attempt === 0) {
        await delay(400);
      }
    }
  }
  throw lastError;
}

async function getHtml(session, url, options = {}) {
  const response = await request(session, url, options);
  if (!response.ok) {
    const message = response.status === 404
      ? 'Halaman tidak ditemukan'
      : HTTP_STATUS[response.status] || 'Request gagal';
    throw httpError(response.status, message);
  }
  const html = await response.text();
  if (html.includes('Galat 404')) {
    throw httpError(404, 'Halaman tidak ditemukan');
  }
  return html;
}

function result(status, data, extra = {}) {
  return [
    {
      status,
      response: HTTP_STATUS[status] || 'Unknown',
      ...extra,
    },
    {
      data,
    },
  ];
}

const ok = (status, data, page) => result(status, data, page === undefined ? {} : {
  page,
});

function fail(error, page) {
  const status = Number(error?.status) || 500;
  const response = HTTP_STATUS[status] || 'Unknown';
  const message = error?.message || 'Terjadi kesalahan';
  return result(status, [], {
    error: message.startsWith('ERROR ') ? message : `ERROR ${status} ${response}: ${message}`,
    ...(page === undefined ? {} : {
      page,
    }),
  });
}

const fragment = (content) => cheerio.load(content || '', null, false);

function parseCard($, element, section = null) {
  const $card = $(element);
  const $title = $card.find('.product__item__text h5 a').first();
  const url = absolute($title.attr('href') || $card.find('a').first().attr('href'));
  const { id, slug } = parseAnimeLink(url);
  const $episode = $card.find('.ep').first();
  const episode = clean($episode.text());
  const labels = texts($, $card, '.product__item__text ul li');

  return {
    id,
    slug,
    title: clean($title.text()),
    url,
    image: absolute($card.find('.product__item__pic').first().attr('data-setbg')),
    type: labels[0] || null,
    quality: labels[1] || null,
    episode: /^Ep\s/i.test(episode) ? episode : null,
    score: $episode.find('.fa-star').length ? Number(clean($episode.find('span').first().text())) || null : null,
    status: section || null,
  };
}

function parseTextItem($, element) {
  const $link = $(element).find('a.anime__list__link').first();
  const url = absolute($link.attr('href'));
  const { id, slug } = parseAnimeLink(url);
  const $clone = $link.clone();
  $clone.find('span').remove();
  const episodeText = clean($link.find('span.text-white').text());

  return {
    id,
    slug,
    title: clean($clone.text()),
    url,
    type: null,
    quality: null,
    episode: episodeText.match(/\(Ep\s+([^)]+)\)/i)?.[1] || null,
    score: null,
    status: null,
  };
}

function parseScheduleCard($, element, section = null) {
  const card = parseCard($, element, section);
  const info = texts($, $(element), '[class*="actual-schedule-info-"]');
  const next = clean($(element).find('[class*="actual-schedule-ep-"]').first().text()).replace(/^Selanjutnya:\s*/i, '');

  return {
    ...card,
    schedule_day: info[0] || null,
    schedule_time: info[1] || null,
    next_episode: next || null,
  };
}

function parseHero($, element) {
  const $item = $(element);
  const url = absolute($item.find('.hero__details__button').closest('a').attr('href'));
  const { id, slug } = parseAnimeLink(url);

  return {
    id,
    slug,
    title: clean($item.find('h2').first().text()),
    url,
    image: absolute($item.attr('data-setbg')),
    synopsis: clean($item.find('p').first().text()),
    genres: texts($, $item, '.hero__text .label'),
  };
}

function parseTopAnime($, element) {
  const $item = $(element);
  const url = absolute($item.attr('href'));
  const { id, slug } = parseAnimeLink(url);

  return {
    id,
    slug,
    title: clean($item.find('h5').first().text()),
    url,
    image: absolute($item.find('.product__sidebar__view__item').first().attr('data-setbg')),
    score: Number(clean($item.find('.ep').text())) || null,
  };
}

function parseComment($, element) {
  const $item = $(element);
  const $info = $item.find('.comment__info');
  const $link = $info.find('a').first();
  const url = absolute($link.attr('href'));
  const { id, slug } = parseAnimeLink(url);
  const labels = texts($, $item, '.product__sidebar__comment__item__text ul li');
  const spans = texts($, $info, 'span');
  const meta = spans.find((text) => /Dikomentari/i.test(text)) || '';
  const metaMatch = meta.match(/Dikomentari\s+(.+?)\s+oleh\s+(.+)$/i);
  const score = spans.find((text) => /^\d+(?:\.\d+)?$/.test(text));

  return {
    id,
    slug,
    title: clean($link.find('h5').text()),
    url,
    image: absolute($item.find('.product__sidebar__comment__item__pic').first().attr('data-setbg')),
    type: labels[0] || null,
    quality: labels[1] || null,
    episode: spans.find((text) => /^Episode\s+\d+/i.test(text)) || null,
    score: score ? Number(score) : null,
    commented_at: metaMatch ? clean(metaMatch[1]) : null,
    user: metaMatch ? clean(metaMatch[2]).replace(/\)$/, '') : null,
  };
}

function pushSection(data, section, items, seeAll) {
  if (!items.length) {
    return;
  }
  if (seeAll === undefined) {
    data.push({
      section,
      items,
    });
    return;
  }
  data.push({
    section,
    see_all: seeAll,
    items,
  });
}

function parseHomeSections($) {
  const data = [];
  const heroes = collect($, $.root(), '.hero__items', (element) => parseHero($, element))
    .filter((item) => item.title && item.url);
  pushSection(data, 'Rekomendasi', heroes);

  $('.trending__product').each((_, element) => {
    const $section = $(element);
    const section = clean($section.find('.section-title h4').first().text());
    const items = collect($, $section, '.product__item', (item) => parseCard($, item, section))
      .filter((item) => item.title && item.url);
    pushSection(data, section, items, absolute($section.find('.btn__all a').first().attr('href')));
  });

  const topItems = collect($, $.root(), '#topAnimesSection > a', (element) => parseTopAnime($, element))
    .filter((item) => item.title && item.url);
  pushSection(data, 'Dilihat Terbanyak Musim Ini', topItems, absolute($('.product__sidebar__view .btn__all__left a').first().attr('href')));

  $('.product__sidebar__view').each((_, element) => {
    const $section = $(element);
    const section = clean($section.find('.section-title h5').first().text());
    if (!/^Komentar Terbaru/i.test(section)) {
      return;
    }
    const items = collect($, $section, '.product__sidebar__comment__item', (item) => parseComment($, item))
      .filter((item) => item.title && item.url);
    pushSection(data, section, items);
  });

  return data;
}

function parsePagination($, currentPage) {
  const pages = collect($, $.root(), '.product__pagination a', (element) => {
    const text = Number(clean(element.text()));
    const href = absolute(element.attr('href'));
    return text || (href ? Number(new URL(href).searchParams.get('page')) : 0) || null;
  }).filter(Boolean);
  const unique = [...new Set([currentPage, ...pages])].sort((a, b) => a - b);

  return {
    total_pages: unique.length ? Math.max(...unique) : null,
    pages: unique,
  };
}

function parseListing($, currentPage, cardParser = parseCard) {
  const section = clean($('.product__page__title .section-title h4').first().text());
  const cards = collect($, $.root(), '.product__page__content .product__item', (element) => cardParser($, element, section))
    .filter((item) => item.title && item.url);
  const textItems = cards.length ? [] : collect($, $.root(), '.product__page__content .anime__text', (element) => parseTextItem($, element))
    .filter((item) => item.title && item.url);

  return {
    section,
    mode: cards.length ? 'grid' : textItems.length ? 'text' : 'empty',
    items: cards.length ? cards : textItems,
    pagination: {
      current: currentPage,
      ...parsePagination($, currentPage),
    },
  };
}

function parseWidget($) {
  const fields = {};
  $('.anime__details__widget li').each((_, element) => {
    const $item = $(element);
    const label = clean($item.find('.col-3 span').first().text()).replace(/:$/, '');
    if (!label) {
      return;
    }
    const $value = $item.find('.col-9').first();
    fields[label] = {
      text: clean($value.text()),
      links: $value
        .find('a')
        .map((__, link) => ({
          text: clean($(link).text()),
          url: absolute($(link).attr('href')),
        }))
        .get(),
    };
  });
  return fields;
}

const widgetText = (fields, key) => {
  const value = fields[key]?.text;
  return value && value !== '?' ? value : null;
};

const widgetLinks = (fields, key) => (fields[key]?.links || [])
  .map((link) => clean(link.text).replace(/,$/, ''))
  .filter((text) => text && text !== '?');

function parseAnimeDetail($, url) {
  const { id, slug } = parseAnimeLink(url);
  const fields = parseWidget($);
  const genres = widgetLinks(fields, 'Genre');
  const genreText = widgetText(fields, 'Genre');
  const scoreBadge = clean($('.anime__details__pic .ep').first().text());
  const scoreField = widgetText(fields, 'Skor');
  const related = [];

  $('.anime__details__review__related_anime .breadcrumb__links__v2').each((_, element) => {
    const $item = $(element);
    const relation = clean($item.find('span b').first().text()).replace(/:$/, '');
    $item.find('div a').each((__, link) => {
      related.push({
        relation,
        title: clean($(link).text()).replace(/^-\s*/, ''),
        url: absolute($(link).attr('href')),
      });
    });
  });

  return {
    id,
    slug,
    url,
    title: clean($('.anime__details__title h3').first().text()),
    alternative_title: clean($('.anime__details__title > span').first().text()) || null,
    synopsis: clean(fragment(($('#synopsisField').html() || '').replace(/<br\s*\/?>/gi, ' ')).text()) || null,
    image: absolute($('.anime__details__pic').first().attr('data-setbg')),
    score: Number(scoreBadge.match(/\d+(?:\.\d+)?/)?.[0] || scoreField?.match(/\d+(?:\.\d+)?/)?.[0]) || null,
    quality: clean($('.anime__details__pic .ep-v2').first().text()) || widgetText(fields, 'Kualitas'),
    type: widgetText(fields, 'Tipe'),
    total_episodes: Number(String(widgetText(fields, 'Episode') || '').match(/\d+/)?.[0]) || null,
    status: widgetText(fields, 'Status'),
    aired: widgetText(fields, 'Tayang'),
    season: widgetText(fields, 'Musim'),
    duration: widgetText(fields, 'Durasi'),
    country: widgetText(fields, 'Negara'),
    source: widgetText(fields, 'Adaptasi'),
    genres: genres.length ? genres : genreText ? genreText.split(',').map(clean).filter(Boolean) : [],
    explicit: widgetText(fields, 'Eksplisit'),
    demographic: widgetText(fields, 'Demografis'),
    themes: widgetText(fields, 'Tema'),
    studio: widgetText(fields, 'Studio'),
    members: Number(String(widgetText(fields, 'Peminat') || '').replace(/[^\d]/g, '')) || null,
    rating: widgetText(fields, 'Rating'),
    credit: widgetText(fields, 'Kredit'),
    episodes: [],
    batches: [],
    related: related.filter((item) => item.title && item.url),
    episode_pages: 1,
  };
}

function extractLinks($element, marker) {
  const content = $element.attr('data-content') || '';
  if (!content.trim()) {
    return [];
  }
  const $content = fragment(content);
  return $content(`a[href*="${marker}"]`)
    .map((_, link) => ({
      url: absolute($content(link).attr('href')),
      label: clean($content(link).text()),
    }))
    .get()
    .filter((link) => link.url);
}

function extractEpisodes($) {
  const episodes = new Map();
  for (const link of extractLinks($('#episodeLists'), '/episode/')) {
    const number = parseEpisodeNumber(link.url) || Number(link.label.match(/\d+/)?.[0]);
    if (number && !episodes.has(number)) {
      episodes.set(number, {
        number,
        url: link.url,
      });
    }
  }
  return [...episodes.values()].sort((a, b) => a.number - b.number);
}

function extractBatches($) {
  const batches = new Map();
  for (const link of extractLinks($('#episodeBatchLists'), '/batch/')) {
    const range = link.url.match(/\/batch\/([^/?#]+)/)?.[1] || link.label;
    if (range && !batches.has(range)) {
      batches.set(range, {
        range,
        label: link.label,
        url: link.url,
      });
    }
  }
  return [...batches.values()].sort((a, b) => {
    const first = Number(a.range.match(/\d+/)?.[0]) || 0;
    const second = Number(b.range.match(/\d+/)?.[0]) || 0;
    return first - second;
  });
}

function nextEpisodePage($) {
  const content = $('#episodeLists').attr('data-content') || '';
  if (!content.trim()) {
    return null;
  }
  const $content = fragment(content);
  const forward = $content('a.page__link__episode')
    .filter((_, link) => $content(link).find('.fa-forward').length > 0)
    .first();
  const href = absolute(forward.attr('href'));
  return href ? Number(new URL(href).searchParams.get('page')) || null : null;
}

async function resolveAnimeUrl(session, input) {
  let url = toUrl(input).replace(/\/(episode|batch)\/.*$/, '');
  if (/\/anime\/\d+\/?$/.test(url)) {
    const response = await request(session, url);
    if (!response.ok) {
      throw httpError(response.status, response.status === 404
        ? 'Halaman tidak ditemukan'
        : HTTP_STATUS[response.status] || 'Request gagal');
    }
    url = response.url;
  }
  return stripQuery(url);
}

async function resolveMediaUrl(session, input, options) {
  const url = toUrl(input);
  if (options.direct.test(url)) {
    return stripQuery(url);
  }
  const animeUrl = await resolveAnimeUrl(session, input);
  const $ = cheerio.load(await getHtml(session, animeUrl));
  const chosen = options.pick(extractLinks($(options.selector), options.marker));
  if (!chosen) {
    throw scrapeError(options.message, 404);
  }
  return stripQuery(chosen.url);
}

const resolveEpisodeUrl = (session, input) => resolveMediaUrl(session, input, {
  direct: /\/episode\/\d+/,
  selector: '#episodeLists',
  marker: '/episode/',
  pick: (links) => links.find((link) => /Terbaru/i.test(link.label))
    || links.sort((a, b) => (parseEpisodeNumber(b.url) || 0) - (parseEpisodeNumber(a.url) || 0))[0],
  message: 'Episode tidak ditemukan untuk anime ini',
});

const resolveBatchUrl = (session, input) => resolveMediaUrl(session, input, {
  direct: /\/batch\//,
  selector: '#episodeBatchLists',
  marker: '/batch/',
  pick: (links) => links[0],
  message: 'Batch belum tersedia untuk anime ini',
});

async function getToken(session, referer) {
  const response = await request(session, BASE_URL + AUTH.tokenPath, {
    headers: {
      'X-Fuck-ID': `${AUTH.key}:${AUTH.token}`,
      'X-Request-ID': randomId(6),
      'X-Request-Index': '0',
      Referer: referer,
      Accept: '*/*',
    },
  });
  const token = (await response.text()).trim();
  if (!response.ok || !token || token.length > 40 || /[<>\s]/.test(token)) {
    throw scrapeError('Gagal mengambil token autentikasi');
  }
  return token;
}

function parseStream($) {
  const $player = $('#animeVideoPlayer').first();
  if (!$player.length) {
    return {
      type: null,
      url: null,
      hls: null,
      embed: null,
      sources: [],
    };
  }
  const hls = clean($player.find('video').first().attr('data-hls-src')) || null;
  const sources = collect($, $player, 'source', (element) => {
    const url = absolute(element.attr('src'));
    if (!url) {
      return null;
    }
    const size = clean(element.attr('size'));
    return {
      quality: size ? `${size}p` : null,
      type: clean(element.attr('type')) || null,
      url,
    };
  }).filter(Boolean);
  const embed = absolute($player.find('iframe').first().attr('src'));

  return {
    type: hls ? 'hls' : sources.length ? 'mp4' : embed ? 'embed' : null,
    url: hls || sources[0]?.url || embed || null,
    hls,
    embed,
    sources,
  };
}

function parseDownloads($) {
  const groups = [];
  let current = null;
  $('#animeDownloadLink').children().each((_, element) => {
    const tag = element.tagName?.toLowerCase();
    if (tag === 'h6') {
      const text = clean($(element).text());
      const quality = clean(text.split('—')[0]);
      current = {
        quality,
        format: quality.match(/^([A-Za-z0-9]+)/)?.[1] || null,
        resolution: quality.match(/(\d{3,4}p)/i)?.[1] || null,
        subtitle: quality.match(/\((Softsub|Hardsub)\)/i)?.[1] || null,
        size: clean(text.match(/\(([^)]+)\)\s*$/)?.[1] || '') || null,
        links: [],
      };
      groups.push(current);
      return;
    }
    if (tag === 'a' && current) {
      const url = absolute($(element).attr('href'));
      if (url) {
        current.links.push({
          mirror: clean($(element).text()),
          url,
          recommended: $(element).find('.fa-fire').length > 0,
        });
      }
    }
  });
  return groups.filter((group) => group.links.length);
}

function parseNavigation($) {
  const $navigation = $('#animeVideoPlayer .episode__navigations').first();
  if (!$navigation.length) {
    return null;
  }
  const read = (selector) => {
    const $link = $navigation.find(selector).first();
    if (!$link.length) {
      return null;
    }
    return {
      url: absolute($link.attr('href')),
      label: clean($link.text()),
      disabled: $link.hasClass('nav__disabled'),
    };
  };

  return {
    previous: read('.before__nav'),
    detail: read('.center__nav'),
    next: read('.after__nav'),
  };
}

async function secureLoad(session, url, checkSelector, resolveServer) {
  const $ = cheerio.load(await getHtml(session, url));
  const csrf = $('meta[name="csrf-token"]').attr('content') || '';
  const checkUrl = absolute($(checkSelector).val());
  if (!checkUrl) {
    throw scrapeError('Endpoint tidak ditemukan', 404);
  }
  const context = resolveServer($);
  const checkResponse = await request(session, checkUrl, {
    headers: {
      'X-Requested-With': 'XMLHttpRequest',
      'X-CSRF-TOKEN': csrf,
      Referer: url,
      Accept: 'application/json, text/javascript, */*; q=0.01',
    },
  });
  const page = parsePageNumber(await checkResponse.text());
  const token = await getToken(session, url);
  const postUrl = new URL(url);
  postUrl.searchParams.set(AUTH.pageKey, token);
  postUrl.searchParams.set(AUTH.serverKey, context.server);
  postUrl.searchParams.set('page', String(page));

  const postResponse = await request(session, postUrl.href, {
    method: 'POST',
    headers: {
      'X-CSRF-TOKEN': csrf,
      'X-Requested-With': 'XMLHttpRequest',
      Referer: url,
      Origin: BASE_URL,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'text/html, */*; q=0.01',
    },
    body: new URLSearchParams({
      authorization: AUTH.authorization,
    }).toString(),
  });
  if (!postResponse.ok) {
    throw httpError(postResponse.status, HTTP_STATUS[postResponse.status] || 'Request gagal');
  }
  const resultHtml = await postResponse.text();

  return {
    page,
    base: $,
    context,
    result: cheerio.load(resultHtml),
    resultHtml,
  };
}

async function loadEpisode(session, input, server) {
  const episodeUrl = await resolveEpisodeUrl(session, input);
  const { page, base, context, result, resultHtml } = await secureLoad(
    session,
    episodeUrl,
    '#checkEp',
    ($) => {
      const servers = collect($, $.root(), '#changeServer option', (option) => ({
        value: clean(option.attr('value')),
        label: clean(option.text()),
      })).filter((item) => item.value);
      return {
        server: servers.some((item) => item.value === server) ? server : servers[0]?.value || 'kuramadrive',
        servers,
      };
    },
  );
  if (/Terjadi kesalahan saat mengambil video/i.test(resultHtml)) {
    throw scrapeError(`Gagal mengambil video dari server ${context.server}`);
  }
  const title = clean(base('#episodeTitle').text());

  return {
    page,
    data: {
      anime_id: Number(clean(base('#animeId').val())) || null,
      post_id: Number(clean(base('#postId').val())) || null,
      anime_title: clean(base('.breadcrumb__links a[href*="/anime/"]').last().text())
        || title.replace(/\s*\(Episode.*$/i, ''),
      episode: parseEpisodeNumber(episodeUrl),
      title,
      url: episodeUrl,
      server: context.server,
      servers: context.servers,
      stream: parseStream(result),
      downloads: parseDownloads(result),
      navigation: parseNavigation(result),
    },
  };
}

async function loadBatch(session, input) {
  const batchUrl = await resolveBatchUrl(session, input);
  const { page, base, result, resultHtml } = await secureLoad(
    session,
    batchUrl,
    '#checkBatch',
    () => ({
      server: 'kuramadrive',
    }),
  );
  if (/Terjadi kesalahan saat mengambil tautan unduh/i.test(resultHtml)) {
    throw scrapeError('Gagal mengambil tautan unduhan batch');
  }
  const title = clean(base('#episodeTitle').text()) || clean(base('title').text());

  return {
    page,
    data: {
      anime_id: Number(clean(base('#animeId').val())) || null,
      post_id: Number(clean(base('#postId').val())) || null,
      anime_title: clean(base('.breadcrumb__links a[href*="/anime/"]').last().text())
        || title.replace(/^\[BATCH\]\s*/i, '').replace(/\s*\(Episode.*$/i, ''),
      title,
      range: batchUrl.match(/\/batch\/([^/?#]+)/)?.[1] || null,
      label: title.match(/\(Episode\s+([^)]+)\)/i)?.[1] || null,
      url: batchUrl,
      downloads: parseDownloads(result),
    },
  };
}

async function run(mode, input, options = {}) {
  const session = createSession();
  let page;

  try {
    if (mode === 'home') {
      const current = Math.max(1, Number(input) || 1);
      page = current;
      if (current > 1) {
        const url = `${BASE_URL}/quick/ongoing?order_by=updated&page=${current}`;
        const $ = cheerio.load(await getHtml(session, url));
        const section = clean($('.product__page__title .section-title h4').first().text());
        const items = collect($, $.root(), '.product__page__content .product__item', (item) => parseCard($, item, section))
          .filter((item) => item.title && item.url);
        const data = items.length ? [
          {
            section,
            items,
            pagination: {
              current,
              ...parsePagination($, current),
            },
          },
        ] : [];
        return ok(200, data, current);
      }
      const $ = cheerio.load(await getHtml(session, `${BASE_URL}/`));
      return ok(200, parseHomeSections($), current);
    }

    if (!input) {
      const messages = {
        anime: 'URL atau ID anime wajib diisi',
        episode: 'URL episode wajib diisi',
        download: 'URL episode wajib diisi',
        batch: 'URL batch wajib diisi',
      };
      throw scrapeError(messages[mode], 400);
    }

    if (mode === 'anime') {
      const detailUrl = await resolveAnimeUrl(session, input);
      let $ = cheerio.load(await getHtml(session, detailUrl));
      const data = parseAnimeDetail($, detailUrl);
      if (!data.title) {
        throw httpError(404, 'Anime tidak ditemukan');
      }
      let current = 1;
      let totalPages = 1;
      while (true) {
        for (const episode of extractEpisodes($)) {
          if (!data.episodes.some((item) => item.number === episode.number)) {
            data.episodes.push(episode);
          }
        }
        for (const batch of extractBatches($)) {
          if (!data.batches.some((item) => item.range === batch.range)) {
            data.batches.push(batch);
          }
        }
        const next = nextEpisodePage($);
        if (!next || next <= current) {
          break;
        }
        current = next;
        totalPages = Math.max(totalPages, current);
        $ = cheerio.load(await getHtml(session, `${detailUrl}?page=${current}`));
        await delay(150);
      }
      data.episodes.sort((a, b) => a.number - b.number);
      data.batches.sort((a, b) => {
        const first = Number(a.range.match(/\d+/)?.[0]) || 0;
        const second = Number(b.range.match(/\d+/)?.[0]) || 0;
        return first - second;
      });
      data.episode_pages = totalPages;
      return ok(200, [data]);
    }

    if (mode === 'episode' || mode === 'download') {
      const loaded = await loadEpisode(session, input, options.server || 'kuramadrive');
      page = loaded.page;
      if (mode === 'episode') {
        if (!loaded.data.stream.url && !loaded.data.downloads.length) {
          throw scrapeError('Data streaming dan unduhan tidak ditemukan');
        }
        return ok(200, [loaded.data], page);
      }
      if (!loaded.data.downloads.length) {
        throw scrapeError('Tautan unduhan tidak ditemukan');
      }
      const { data } = loaded;
      return ok(200, [
        {
          anime_id: data.anime_id,
          post_id: data.post_id,
          anime_title: data.anime_title,
          episode: data.episode,
          title: data.title,
          url: data.url,
          server: data.server,
          downloads: data.downloads,
        },
      ], page);
    }

    const loaded = await loadBatch(session, input);
    page = loaded.page;
    if (!loaded.data.downloads.length) {
      throw scrapeError('Tautan unduhan batch tidak ditemukan');
    }
    return ok(200, [loaded.data], page);
  } catch (error) {
    return fail(error, page);
  }
}

export const home = (page = 1) => run('home', page);
export const anime = (input) => run('anime', input);
export const episode = (input, options = {}) => run('episode', input, options);
export const download = (input, options = {}) => run('download', input, options);
export const batch = (input) => run('batch', input);

async function loadListing(session, input, options = {}) {
  const currentPage = Math.max(1, Number(options.page) || 1);
  const url = new URL(toUrl(input), BASE_URL);
  if (options.order_by) {
    url.searchParams.set('order_by', options.order_by);
  }
  url.searchParams.set('page', String(currentPage));
  const $ = cheerio.load(await getHtml(session, url.href));
  const cardParser = $('.actual-schedule-info').length ? parseScheduleCard : parseCard;

  return {
    page: currentPage,
    data: {
      url: url.href,
      ...parseListing($, currentPage, cardParser),
    },
  };
}

export async function browse(input, options = {}) {
  const session = createSession();
  const page = Math.max(1, Number(options.page) || 1);
  try {
    if (!input) {
      throw scrapeError('URL listing wajib diisi', 400);
    }
    const result = await loadListing(session, input, {
      ...options,
      page,
    });
    return ok(200, [result.data], page);
  } catch (error) {
    return fail(error, page);
  }
}

export async function search(query, options = {}) {
  const value = clean(query);
  if (!value) {
    return fail(scrapeError('Kata kunci pencarian wajib diisi', 400));
  }
  const url = new URL(`${BASE_URL}/anime`);
  url.searchParams.set('search', value);
  return browse(url.href, {
    ...options,
    order_by: options.order_by || 'oldest',
  });
}

const QUICK_TYPES = ['ongoing', 'finished', 'upcoming', 'movie', 'donghua'];

export async function quick(type = 'ongoing', options = {}) {
  const value = clean(type).toLowerCase();
  if (!QUICK_TYPES.includes(value)) {
    return fail(scrapeError(`Tipe quick tidak dikenal: ${type}`, 400));
  }
  return browse(`/quick/${value}`, options);
}

const PROPERTY_TYPES = ['genre', 'season', 'studio', 'type', 'quality', 'source', 'country'];

export async function properties(type = 'genre') {
  const value = clean(type).toLowerCase();
  if (!PROPERTY_TYPES.includes(value)) {
    return fail(scrapeError(`Tipe properti tidak dikenal: ${type}`, 400));
  }
  const session = createSession();
  try {
    const $ = cheerio.load(await getHtml(session, `${BASE_URL}/properties/${value}`));
    const title = clean($('.section-title h4').first().text()) || `Daftar Properti Anime: ${value}`;
    const items = collect($, $.root(), '.kuramanime__genres ul li a', (element) => {
      const url = absolute(clean(element.attr('href')));
      return {
        name: clean(element.text()),
        slug: url?.match(/\/properties\/[^/]+\/([^/?#]+)/)?.[1] || null,
        url,
      };
    }).filter((item) => item.name && item.url);

    return ok(200, [
      {
        type: value,
        title,
        items,
      },
    ]);
  } catch (error) {
    return fail(error);
  }
}

const DAYS = {
  senin: 'monday',
  selasa: 'tuesday',
  rabu: 'wednesday',
  kamis: 'thursday',
  jumat: 'friday',
  sabtu: 'saturday',
  minggu: 'sunday',
  monday: 'monday',
  tuesday: 'tuesday',
  wednesday: 'wednesday',
  thursday: 'thursday',
  friday: 'friday',
  saturday: 'saturday',
  sunday: 'sunday',
};

export async function schedule(day, options = {}) {
  const key = clean(day).toLowerCase();
  const today = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][new Date().getDay()];
  const value = DAYS[key] || (key ? null : today);
  if (!value) {
    return fail(scrapeError(`Hari tidak dikenal: ${day}`, 400));
  }
  const session = createSession();
  const page = Math.max(1, Number(options.page) || 1);
  try {
    const url = new URL(`${BASE_URL}/schedule`);
    url.searchParams.set('scheduled_day', value);
    url.searchParams.set('page', String(page));
    const $ = cheerio.load(await getHtml(session, url.href));
    return ok(200, [
      {
        day: value,
        url: url.href,
        ...parseListing($, page, parseScheduleCard),
      },
    ], page);
  } catch (error) {
    return fail(error, page);
  }
}

export const genre = (slug, options = {}) => browse(`/properties/genre/${slug}`, options);
export const season = (slug, options = {}) => browse(`/properties/season/${slug}`, options);
export const studio = (slug, options = {}) => browse(`/properties/studio/${slug}`, options);
export const type = (slug, options = {}) => browse(`/properties/type/${slug}`, options);
export const quality = (slug, options = {}) => browse(`/properties/quality/${slug}`, options);
export const source = (slug, options = {}) => browse(`/properties/source/${slug}`, options);
export const country = (slug, options = {}) => browse(`/properties/country/${slug}`, options);
export const ongoing = (options = {}) => quick('ongoing', options);
export const finished = (options = {}) => quick('finished', options);
export const upcoming = (options = {}) => quick('upcoming', options);
export const movie = (options = {}) => quick('movie', options);
export const donghua = (options = {}) => quick('donghua', options);

const USAGE = `Kuramanime scraper

Usage:
  node scrape-kuramanime.js home [page]
  node scrape-kuramanime.js anime <url|id>
  node scrape-kuramanime.js episode <url|anime-url|id> [--server=kuramadrive]
  node scrape-kuramanime.js download <url|anime-url|id> [--server=kuramadrive]
  node scrape-kuramanime.js batch <url|anime-url|id>
  node scrape-kuramanime.js search <query> [--page=2] [--order_by=oldest]
  node scrape-kuramanime.js browse <url|path> [--page=2] [--order_by=...]
  node scrape-kuramanime.js quick <ongoing|finished|upcoming|movie|donghua> [--page=2]
  node scrape-kuramanime.js properties <genre|season|studio|type|quality|source|country>
  node scrape-kuramanime.js schedule [day] [--page=2]
  node scrape-kuramanime.js genre|season|studio|type|quality|source|country <slug> [--page=2]
  node scrape-kuramanime.js ongoing|finished|upcoming|movie|donghua [--page=2]

Options:
  --page=N        Halaman listing
  --order_by=...  ascending|descending|oldest|latest|popular|most_viewed|updated|text
  --server=...    Server episode: kuramadrive|mega|doodstream|filemoon
  --out=...       Path output JSON (default result.json)

Examples:
  node scrape-kuramanime.js search naruto
  node scrape-kuramanime.js quick ongoing
  node scrape-kuramanime.js properties genre
  node scrape-kuramanime.js genre action
  node scrape-kuramanime.js schedule sabtu
  node scrape-kuramanime.js browse /properties/season/fall-2026 --order_by=popular`;

function parseFlags(args) {
  const flags = {};
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (!argument.startsWith('--')) {
      continue;
    }
    const [key, value] = argument.slice(2).split('=');
    if (value !== undefined) {
      flags[key] = value;
    } else if (args[index + 1] && !args[index + 1].startsWith('--')) {
      flags[key] = args[++index];
    } else {
      flags[key] = true;
    }
  }
  return flags;
}

async function main() {
  const args = process.argv.slice(2);
  const mode = (args[0] || '').toLowerCase();
  if (!mode || ['-h', '--help', 'help'].includes(mode)) {
    console.log(USAGE);
    return;
  }
  const input = args[1] && !args[1].startsWith('--') ? args[1] : undefined;
  const flags = parseFlags(args.slice(input ? 2 : 1));
  const required = ['anime', 'episode', 'stream', 'download', 'batch', 'search', 'browse', 'genre', 'season', 'studio', 'type', 'quality', 'source', 'country'];
  if (required.includes(mode) && !input) {
    console.log(USAGE);
    process.exitCode = 1;
    return;
  }
  const listingOptions = {
    page: flags.page,
    order_by: flags.order_by,
  };
  const handlers = {
    home: () => home(Number(flags.page || input || 1)),
    anime: () => anime(input),
    episode: () => episode(input, {
      server: flags.server,
    }),
    stream: () => episode(input, {
      server: flags.server,
    }),
    download: () => download(input, {
      server: flags.server,
    }),
    batch: () => batch(input),
    search: () => search(input, listingOptions),
    browse: () => browse(input, listingOptions),
    quick: () => quick(input || 'ongoing', listingOptions),
    properties: () => properties(input || 'genre'),
    schedule: () => schedule(input, listingOptions),
    genre: () => genre(input, listingOptions),
    season: () => season(input, listingOptions),
    studio: () => studio(input, listingOptions),
    type: () => type(input, listingOptions),
    quality: () => quality(input, listingOptions),
    source: () => source(input, listingOptions),
    country: () => country(input, listingOptions),
    ongoing: () => ongoing(listingOptions),
    finished: () => finished(listingOptions),
    upcoming: () => upcoming(listingOptions),
    movie: () => movie(listingOptions),
    donghua: () => donghua(listingOptions),
  };
  const handler = handlers[mode];
  if (!handler) {
    throw new Error(`Mode tidak dikenal: ${mode}`);
  }
  const output = await handler();
  const json = JSON.stringify(output, null, 2);
  await writeFile(flags.out || 'result.json', `${json}\n`);
  console.log(json);
}

const isDirectRun = process.argv[1]
  && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

export default {
  home,
  anime,
  episode,
  download,
  batch,
  browse,
  search,
  quick,
  properties,
  schedule,
  genre,
  season,
  studio,
  type,
  quality,
  source,
  country,
  ongoing,
  finished,
  upcoming,
  movie,
  donghua,
};
