<img src="assets/logo.svg" alt="KumpulanScraper logo" width="88" height="88">

# KumpulanScraper

[Bahasa Indonesia](README.md) · [English](README.en.md)

![KumpulanScraper: 1,014 Node.js scripts across 10 categories](assets/banner.svg)

A collection of **1,014 Node.js scripts** for searching public data, exploring catalogs, retrieving media links, generating content, and sharing files. Browse the files in [`scrapers/`](scrapers/).

## Categories

These counts combine every provider. Each `scrape-*.js` file is counted once; [shared helpers](scrapers/lib/) are excluded.

| Category | Scripts | Example features |
| --- | ---: | --- |
| AI & audio | 146 | AI chat, transcription, text-to-speech |
| Entertainment & games | 145 | Anime, manga, quizzes, game references, TV schedules |
| Search & catalogs | 137 | Articles, books, datasets, packages, public profiles |
| Images & design | 122 | Canvas, stickers, posters, illustrations |
| Utilities | 121 | Format conversion, QR, time zones, software versions |
| News & public data | 119 | News, weather, ocean waves, earthquakes, Indonesian regions |
| Media & downloads | 103 | Audio, video, or file metadata and links |
| Islamic & culture | 60 | Qur'an, prayer times, Javanese script, museums, literature |
| [Legacy scripts](scrapers/legacy/) | 47 | Mixed features; some need extra dependencies |
| [Uploader/CDN](scrapers/uploader/cdn/) | 14 | Catalog of 57 providers and 13 file uploaders |
| **Total** | **1,014** | |

## Usage

Use **Node.js 20.18.1 or newer**. From the project root, install dependencies and use `--help` to see a script's arguments:

```sh
npm ci
node scrapers/wilayah/scrape-kecamatan.js --help
node scrapers/wilayah/scrape-kecamatan.js --kode 31.71
node scrapers/nexray/search/scrape-wikipedia.js --q Indonesia
node scrapers/ikhlas/info/scrape-bmkg.js
node scrapers/public-data/data/scrape-elevasi-medan.js --latitude -6.2088 --longitude 106.8456
```

Modules that support CommonJS can also be imported from a JavaScript file in the project root:

```js
const { daftarKecamatan } = require('./scrapers/wilayah/scrape-kecamatan');

daftarKecamatan({ kode: '31.71' }).then(console.log);
```

Every Kyio script uses a single `KYIO_API_KEY`. Set it in the environment, or put it in a local `.env` file as shown in [`.env.example`](.env.example) and load it with `--env-file`:

```sh
node --env-file=.env scrapers/kyio/search/scrape-wikipedia.js --q Indonesia
```

## Testing

`npm test` runs offline tests with mocked responses. `npm run test:live` is optional and contacts third-party services.

## Usage & License

Use public data, and download only content you are allowed to use. Respect each provider's access limits and terms.
Do not resell access to the Ikhlas API without written permission, per the [provider's terms](https://ikhlasapi.web.id/terms-of-service).
The public [Open-Meteo](https://open-meteo.com/) API is intended for non-commercial use. Credit Open-Meteo and [Sunrise-Sunset](https://sunrise-sunset.org/) when displaying results from each provider.

The [MIT License](LICENSE) covers original contributions to the project. Third-party code and content follow their own licenses; creator credits, including **Razeerh**, remain in each script's header.
