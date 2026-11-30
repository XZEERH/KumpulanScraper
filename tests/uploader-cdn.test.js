'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { readdirSync } = require('node:fs');
const { join } = require('node:path');
const { spawnSync } = require('node:child_process');

const root = join(__dirname, '..');
const folder = 'scrapers/uploader/cdn';
const { scrapeKatalogCdn } = require(`../${folder}/scrape-katalog`);
const { providers } = require(`../${folder}/providers.json`);
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO9gdAoAAAAASUVORK5CYII=', 'base64');
const sample = () => new File([png], 'sample.png', { type: 'image/png' });

const nativeFetch = global.fetch;
before(() => { global.fetch = async () => { throw new Error('NETWORK_DISABLED'); }; });
after(() => { global.fetch = nativeFetch; });

test('CDN catalog searches offline, keeps unavailable providers and distinguishes unknown size limits', async () => {
  const all = await scrapeKatalogCdn();
  assert.equal(all.status, true);
  assert.equal(all.mode, 'snapshot');
  assert.equal(all.data.length, providers.length);
  assert.equal(new Set(all.data.map(p => p.id)).size, all.total);
  const offline = await scrapeKatalogCdn({ status: 'offline', limit: 1 });
  assert.equal(offline.matched, providers.filter(p => p.status === 'offline').length);
  assert.equal(offline.data.length, 1);
  assert.equal(offline.data[0].status, 'offline');
  const found = await scrapeKatalogCdn({ q: 'LITTERBOX', retention: 'temporary', minBytes: 1 });
  assert.deepEqual(found.data.map(p => p.id), ['litterbox']);
  const unknown = providers.find(p => p.maxBytes === null);
  assert.equal((await scrapeKatalogCdn({ id: unknown.id })).data[0].maxBytes, null);
  assert.equal((await scrapeKatalogCdn({ id: unknown.id, minBytes: 1 })).matched, 0);
  assert.equal((await scrapeKatalogCdn({ minBytes: -1 })).status, false);
  const supported = await scrapeKatalogCdn({ uploaders: true });
  assert.deepEqual(supported.data.map(p => p.id).sort(), cases.map(([id]) => id).sort());
  assert.ok(supported.data.every(p => p.uploadScript === `${folder}/scrape-${p.id}.js`));
  assert.equal((await scrapeKatalogCdn({ id: 'fileditch' })).data[0].uploadScript, null);
});

test('CDN live mode reads only the catalog literal and reports invalid or duplicate data', async t => {
  let body = `window.PROVIDERS = Object.freeze([${JSON.stringify(providers[0])},]);`;
  const fetchMock = t.mock.method(global, 'fetch', async (url, options) => {
    assert.equal(url, 'http://localhost:3000/providers.js');
    assert.equal(options.method ?? 'GET', 'GET');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers.Authorization, undefined);
    return new Response(body, { headers: { 'Content-Type': 'application/javascript' } });
  });
  const result = await scrapeKatalogCdn({ live: true });
  assert.equal(result.status, true);
  assert.equal(result.mode, 'live');
  assert.equal(result.total, 1);
  assert.equal(result.data[0].id, providers[0].id);
  body = `window.PROVIDERS = Object.freeze(${JSON.stringify([providers[0], providers[0]])});`;
  assert.equal((await scrapeKatalogCdn({ live: true })).status, false);
  body = 'window.PROVIDERS = Object.freeze([readProvider()]);';
  assert.equal((await scrapeKatalogCdn({ live: true })).status, false);
  body = 'window.PROVIDERS = Object.freeze([]); anotherStatement();';
  assert.equal((await scrapeKatalogCdn({ live: true })).status, false);
  assert.equal(fetchMock.mock.callCount(), 4);
});

const cases = [
  ['catbox', 'https://catbox.moe/user/api.php', 'fileToUpload', { reqtype: 'fileupload' }, 'https://files.catbox.moe/sample.png', url => `${url}\n`],
  ['litterbox', 'https://litterbox.catbox.moe/resources/internals/api.php', 'fileToUpload', { reqtype: 'fileupload', time: '1h' }, 'https://litter.catbox.moe/sample.png', url => url],
  ['pone', 'https://pone.rs/upload?output=text', 'files[]', {}, 'https://u.pone.rs/sample.png', url => url],
  ['x0', 'https://x0.at/', 'file', {}, 'https://x0.at/sample.png', url => `${url}\n`],
  ['uguu', 'https://uguu.se/upload', 'files[]', {}, 'https://a.uguu.se/sample.png', url => ({ success: true, files: [{ url }] })],
  ['quax', 'https://qu.ax/upload', 'files[]', { expiry: '30' }, 'https://qu.ax/sample.png', url => ({ success: true, files: [{ url }] })],
  ['pomf', 'https://pomf.lain.la/upload.php', 'files[]', {}, 'https://pomf2.lain.la/f/sample.png', url => ({ success: true, files: [{ url }] })],
  ['img402', 'https://img402.dev/api/free', 'image', {}, 'https://i.img402.dev/sample.png', url => ({ url })],
  ['pixelhop', 'https://pixel.hel.ink/api/v1/upload', 'file', {}, 'https://p.hel.ink/i/sample.png', url => ({ success: true, data: { url, view_url: 'view', delete_url: 'private' } })],
  ['pomf-pyon', 'https://pyon.eu.org/upload.php', 'files[]', {}, 'https://pyon.eu.org/u/sample.png/read-id', () => ({ success: true, files: [{ url: '/u/sample.png/read-id', deletion_key: 'private' }] })],
  ['meowbox', 'https://meowbox.dpdns.org/user/api.php', 'fileToUpload', { reqtype: 'fileupload' }, 'https://meowbox.dpdns.org/f/example', () => '/f/example\n'],
  ['yukisbox', 'https://yukiapi.site/upload', 'file', {}, 'https://yukiapi.site/file/sample', url => ({ success: true, url, admin_url: 'private' })],
  ['616169', 'https://616169.xyz/', 'files[]', { formatted: 'true' }, 'https://616169.xyz/sample', url => ({ success: true, results: [{ success: true, url }] }), 207]
];

for (const [id, endpoint, field, fields, publicUrl, response, httpStatus = 200] of cases) {
  test(`CDN ${id}: sends one multipart file and returns only the public link`, async t => {
    const exports = Object.values(require(`../${folder}/scrape-${id}`));
    assert.equal(exports.length, 1);
    const fetchMock = t.mock.method(global, 'fetch', async (url, options) => {
      assert.equal(url, endpoint);
      assert.equal(options.method, 'POST');
      assert.equal(options.redirect, 'error');
      assert.equal(options.headers.Authorization, undefined);
      assert.equal(options.headers.Cookie, undefined);
      const wire = new Request(url, options);
      assert.match(wire.headers.get('content-type'), /^multipart\/form-data; boundary=/);
      const form = await wire.formData();
      assert.deepEqual([...form.keys()].sort(), [...Object.keys(fields), field].sort());
      for (const [key, value] of Object.entries(fields)) assert.equal(form.get(key), value);
      const part = form.get(field);
      assert.equal(part.name, 'sample.png');
      assert.deepEqual(Buffer.from(await part.arrayBuffer()), png);
      const data = response(publicUrl);
      return new Response(typeof data === 'string' ? data : JSON.stringify(data), { status: httpStatus });
    });
    const result = await exports[0]({ file: sample() });
    assert.equal(result.status, true, result.message);
    assert.equal(result.source, id);
    const lifetime = fields.time ?? fields.expiry;
    assert.deepEqual(result.data, { url: publicUrl, name: 'sample.png', size: png.length, ...(lifetime ? { expiry: lifetime } : {}) });
    assert.equal(fetchMock.mock.callCount(), 1);
  });
}

test('CDN uploader rejects bad inputs before making any request', async t => {
  const { uploadLitterbox } = require(`../${folder}/scrape-litterbox`);
  const { uploadImg402 } = require(`../${folder}/scrape-img402`);
  const { upload616169 } = require(`../${folder}/scrape-616169`);
  const fetchMock = t.mock.method(global, 'fetch', () => { throw new Error('Unexpected request'); });
  const tooBig = new Blob(['x']);
  Object.defineProperty(tooBig, 'size', { value: 50000001 });
  for (const args of [null, {}, { file: 'https://example.net/photo.png' }, { file: root }, { file: new Blob() },
    { file: sample(), filename: '../sample.png' }, { file: sample(), expiry: 'forever' }]) {
    assert.equal((await uploadLitterbox(args)).status, false);
  }
  assert.equal((await upload616169({ file: tooBig })).status, false);
  assert.equal((await uploadImg402({ file: new File(['not an image'], 'image.png', { type: 'image/png' }) })).status, false);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('CDN uploader rejects errors, foreign hosts and private management links', async t => {
  const { uploadMeowbox } = require(`../${folder}/scrape-meowbox`);
  const { uploadYukisbox } = require(`../${folder}/scrape-yukisbox`);
  let body = '//example.org/f/test';
  t.mock.method(global, 'fetch', async () => new Response(body));
  assert.equal((await uploadMeowbox({ file: sample() })).status, false);
  body = 'https://meowbox.dpdns.org.example.net/f/test';
  assert.equal((await uploadMeowbox({ file: sample() })).status, false);
  body = '/delete/example';
  assert.equal((await uploadMeowbox({ file: sample() })).status, false);
  body = JSON.stringify({ success: false, url: 'https://yukiapi.site/file/test' });
  assert.equal((await uploadYukisbox({ file: sample() })).status, false);
});

test('CDN uploader sends the chosen expiry and does not retry a rate-limited upload', async t => {
  const { uploadLitterbox } = require(`../${folder}/scrape-litterbox`);
  const mock = t.mock.method(global, 'fetch', async (url, options) => {
    assert.equal(options.body.get('time'), '24h');
    return new Response('Rate limited', { status: 429, headers: { 'Retry-After': '60' } });
  });
  const result = await uploadLitterbox({ file: sample(), expiry: '24h' });
  assert.equal(result.status, false);
  assert.equal(result.httpStatus, 429);
  assert.equal(result.retryAfter, 60);
  assert.equal(mock.mock.callCount(), 1);
});

test('Every CDN module exposes CLI help without a network call; --file reads a local file only when given', () => {
  const files = readdirSync(join(root, folder)).filter(file => /^scrape-.+\.js$/.test(file)).sort();
  assert.deepEqual(files, [...cases.map(([id]) => `scrape-${id}.js`), 'scrape-katalog.js'].sort());
  const guard = 'data:text/javascript,' + encodeURIComponent('globalThis.fetch=()=>process.exit(97)');
  const spawn = args => spawnSync(process.execPath, args, { cwd: root, timeout: 10000, encoding: 'utf8' });
  for (const file of files) {
    const help = spawn(['--import', guard, `${folder}/${file}`, '--help']);
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /Usage:/);
  }
  const noFile = spawn(['--import', guard, `${folder}/scrape-catbox.js`]);
  assert.equal(noFile.status, 1);
  assert.match(JSON.parse(noFile.stdout).message, /--file/);
  const stub = 'data:text/javascript,' + encodeURIComponent("globalThis.fetch=async(url,{body})=>{const file=body.get('fileToUpload');if(file.name!=='LICENSE'||!(await file.text()).includes('MIT License'))throw Error('Wrong file');return new Response('https://files.catbox.moe/demo.txt');}");
  const fromPath = spawn(['--import', stub, `${folder}/scrape-catbox.js`, '--file', 'LICENSE']);
  assert.equal(fromPath.status, 0, fromPath.stderr);
  assert.equal(JSON.parse(fromPath.stdout).data.name, 'LICENSE');
});
