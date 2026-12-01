<img src="assets/logo.svg" alt="Logo KumpulanScraper" width="88" height="88">

# KumpulanScraper

[Bahasa Indonesia](README.md) · [English](README.en.md)

![KumpulanScraper: 1.014 skrip Node.js dalam 10 kategori](assets/banner.svg)

Kumpulan **1.014 skrip Node.js** untuk mencari data publik, menjelajahi katalog, mengambil tautan media, membuat konten, dan berbagi file. Lihat daftar file di [`scrapers/`](scrapers/).

## Kategori

Jumlah berikut menggabungkan semua penyedia. Setiap file `scrape-*.js` dihitung sekali; [helper](scrapers/lib/) tidak termasuk.

| Kategori | Skrip | Contoh fitur |
| --- | ---: | --- |
| AI & suara | 146 | Chat AI, transkripsi, text-to-speech |
| Hiburan & gim | 145 | Anime, manga, kuis, referensi gim, jadwal TV |
| Pencarian & katalog | 137 | Artikel, buku, dataset, paket, profil publik |
| Gambar & desain | 122 | Canvas, stiker, poster, ilustrasi |
| Utilitas | 121 | Konversi format, QR, zona waktu, versi perangkat lunak |
| Berita & data publik | 119 | Berita, cuaca, gelombang laut, gempa, wilayah Indonesia |
| Media & unduhan | 103 | Metadata dan tautan audio, video, atau file |
| Islami & budaya | 60 | Al-Qur'an, jadwal salat, aksara Jawa, museum, sastra |
| [Skrip lama](scrapers/legacy/) | 47 | Beragam fitur; sebagian perlu dependensi tambahan |
| [Uploader/CDN](scrapers/uploader/cdn/) | 14 | Katalog 57 provider dan 13 uploader file |
| **Total** | **1.014** | |

## Cara Pakai

Gunakan **Node.js 20.18.1 atau lebih baru**. Dari root proyek, pasang dependensi dan gunakan `--help` untuk melihat argumen skrip:

```sh
npm ci
node scrapers/wilayah/scrape-kecamatan.js --help
node scrapers/wilayah/scrape-kecamatan.js --kode 31.71
node scrapers/nexray/search/scrape-wikipedia.js --q Indonesia
node scrapers/ikhlas/info/scrape-bmkg.js
node scrapers/public-data/data/scrape-elevasi-medan.js --latitude -6.2088 --longitude 106.8456
```

Modul yang mendukung CommonJS juga bisa diimpor dari file JavaScript di root proyek:

```js
const { daftarKecamatan } = require('./scrapers/wilayah/scrape-kecamatan');

daftarKecamatan({ kode: '31.71' }).then(console.log);
```

Semua skrip Kyio memakai satu `KYIO_API_KEY`. Atur di environment, atau isi di `.env` lokal sesuai [`.env.example`](.env.example) dan muat dengan `--env-file`:

```sh
node --env-file=.env scrapers/kyio/search/scrape-wikipedia.js --q Indonesia
```

## Pengujian

`npm test` menjalankan uji offline dengan respons tiruan. `npm run test:live` bersifat opsional dan menghubungi layanan pihak ketiga.

## Penggunaan & Lisensi

Gunakan data publik dan unduh hanya konten yang diizinkan. Hormati batas akses dan ketentuan penyedia.
Jangan menjual ulang akses Ikhlas API tanpa izin tertulis, sesuai [ketentuan penyedia](https://ikhlasapi.web.id/terms-of-service).
API publik [Open-Meteo](https://open-meteo.com/) diperuntukkan bagi penggunaan nonkomersial. Cantumkan atribusi Open-Meteo dan [Sunrise-Sunset](https://sunrise-sunset.org/) jika menampilkan hasil dari masing-masing penyedia.

[Lisensi MIT](LICENSE) berlaku untuk kontribusi asli proyek. Kode dan konten pihak ketiga mengikuti lisensinya masing-masing; kredit pembuat, termasuk **Razeerh**, tercantum di header skrip.
