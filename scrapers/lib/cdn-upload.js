'use strict';

const { openAsBlob } = require('node:fs');
const { stat } = require('node:fs/promises');
const { basename, extname } = require('node:path');
const { choice, failure, hasText, httpsUrl, imageData, request, runOptionsCLI } = require('./scraper-utils');
const { providers } = require('../uploader/cdn/providers.json');

const IMAGE_TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' };

function multipartUploader(source, endpoint, {
  field, hosts, fields = {}, expiry, imageTypes, maxFileBytes, extensionLimits = {},
  format = 'json', selectUrl, relativeLink = false, resultPath
}) {
  const provider = providers.find(entry => entry.id === source);
  if (!provider || !httpsUrl(endpoint)) throw new Error(`Konfigurasi uploader ${source} tidak valid`);
  const limit = maxFileBytes ?? provider.maxBytes ?? Infinity;

  async function upload(options = {}) {
    try {
      if (provider.status === 'offline') throw new Error('Provider ditandai offline; file tidak dikirim');
      if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error('Opsi unggah harus berupa objek');
      const { file, filename, expiry: requestedExpiry, timeout } = options;
      if (!expiry && requestedExpiry !== undefined) throw new Error('Provider ini tidak menerima opsi expiry');
      const lifetime = expiry && choice(requestedExpiry, expiry.default, expiry.choices, 'Masa simpan');
      let blob, name;
      if (hasText(file)) {
        if (/^[a-z][\w+.-]*:\/\/|^(?:\\\\|\/\/)/i.test(file)) throw new Error('Gunakan path file lokal, bukan URL atau path jaringan');
        if (filename !== undefined) throw new Error('Nama file lokal diambil dari path');
        if (!(await stat(file)).isFile()) throw new Error('Path harus menunjuk ke satu file biasa');
        name = basename(file);
        blob = await openAsBlob(file, { type: IMAGE_TYPES[extname(name).toLowerCase()] ?? 'application/octet-stream' });
      } else if (file instanceof Blob) {
        name = filename ?? file.name ?? 'upload.bin';
        blob = file;
      } else throw new Error('Pilih satu file lewat --file <path> atau file: Blob/File');

      if (!hasText(name) || name.length > 255 || /[\\/\x00-\x1f\x7f]/.test(name) || /^\.{1,2}$/.test(name)) throw new Error('Nama file tidak valid');
      if (!blob.size) throw new Error('File kosong tidak dapat diunggah');
      const ext = extname(name).toLowerCase();
      const fileLimit = Math.min(limit, extensionLimits[ext] ?? Infinity);
      if (blob.size > fileLimit) throw new Error(`Ukuran file melebihi batas ${fileLimit} byte`);
      if (imageTypes) {
        const mime = IMAGE_TYPES[ext];
        if (!imageTypes.includes(mime) || !imageData({ contentType: mime, buffer: Buffer.from(await blob.slice(0, 64).arrayBuffer()) })) {
          throw new Error(`Gunakan gambar dengan format dan ekstensi yang sesuai: ${imageTypes.join(', ')}`);
        }
        if (blob.type !== mime) blob = blob.slice(0, blob.size, mime);
      }

      const formData = new FormData();
      for (const [key, value] of Object.entries(fields)) formData.set(key, value);
      if (expiry) formData.set(expiry.field, lifetime);
      formData.set(field, blob, name);
      const response = await request(endpoint, {
        formData, format, redirect: 'error', cache: false, timeout: timeout ?? 60000,
        maxBytes: 256 * 1024, contact: '', headers: { Accept: format === 'text' ? 'text/plain' : 'application/json' }
      });
      if (format === 'json' && (!response || response.error || response.success === false || response.ok === false)) {
        throw new Error('Provider menolak unggahan');
      }
      const result = selectUrl ? selectUrl(response) : response;
      const link = typeof result === 'string' ? result.trim() : '';
      const url = httpsUrl(relativeLink && /^\/(?![\\/])/.test(link) ? new URL(endpoint).origin + link : link);
      if (!url || !hosts.some(host => host.startsWith('*.') ? url.hostname.endsWith(host.slice(1)) : url.hostname === host) ||
          (!url.search && url.pathname === '/') || (resultPath && !resultPath.test(url.pathname))) {
        throw new Error('Provider tidak mengembalikan tautan file publik yang valid');
      }
      return { status: true, source, data: { url: url.href, name, size: blob.size, ...(expiry ? { expiry: lifetime } : {}) } };
    } catch (error) { return failure(source, error); }
  }

  function cli() {
    const flags = ['file'];
    let usage = '--file <path-file-lokal>';
    if (expiry) { flags.push('expiry'); usage += ` [--expiry <${expiry.choices.join('|')}>]`; }
    return runOptionsCLI(source, `${usage}\nFile yang dipilih akan dikirim ke layanan publik.`, upload, flags, endpoint);
  }

  return { upload, cli };
}

module.exports = { multipartUploader };
