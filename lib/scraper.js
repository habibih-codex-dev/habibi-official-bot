/**
 * Thin scraper layer.
 *
 * Downloaders depend on third-party endpoints that change often and may
 * require keys. To keep the bot maintainable, all remote calls go through
 * here. Point `config.apikey.customApiBase` at your own REST API (the
 * Express API in this repo can host these) or any provider you trust.
 *
 * Expected provider response shape (you can adapt mapResponse):
 *   GET {base}/download/tiktok?url=...   -> { video, audio, title, author }
 *   GET {base}/download/ytmp3?url=...     -> { url, title }
 *   GET {base}/download/ytmp4?url=...     -> { url, title, quality }
 *   GET {base}/download/instagram?url=... -> { media: [ {url,type} ] }
 */
const axios = require('axios');
const config = require('../config');

function client() {
  const base = config.apikey.customApiBase;
  if (!base) {
    const err = new Error(
      'No downloader API configured. Set config.apikey.customApiBase to your REST API base URL.',
    );
    err.code = 'NO_API';
    throw err;
  }
  return axios.create({
    baseURL: base.replace(/\/$/, ''),
    timeout: 60_000,
    headers: {
      'User-Agent': 'Habibi-Official-Bot',
      ...(config.apikey.customApiKey ? { 'x-api-key': config.apikey.customApiKey } : {}),
    },
  });
}

/** Generic GET helper that unwraps { result } if present. */
async function get(endpoint, params) {
  const { data } = await client().get(endpoint, { params });
  return data?.result || data;
}

const scraper = {
  get,
  // ----- video / short-video platforms -----
  tiktok: (url) => get('/download/tiktok', { url }),
  instagram: (url) => get('/download/instagram', { url }),
  facebook: (url) => get('/download/facebook', { url }),
  twitter: (url) => get('/download/twitter', { url }),
  capcut: (url) => get('/download/capcut', { url }),
  threads: (url) => get('/download/threads', { url }),
  snackvideo: (url) => get('/download/snackvideo', { url }),

  // ----- YouTube -----
  ytmp3: (url) => get('/download/ytmp3', { url }),
  ytmp4: (url, quality = '360') => get('/download/ytmp4', { url, quality }),

  // ----- music -----
  spotify: (url) => get('/download/spotify', { url }),

  // ----- files -----
  mediafire: (url) => get('/download/mediafire', { url }),
  gdrive: (url) => get('/download/gdrive', { url }),

  // ----- search-based -----
  pinterest: (q) => get('/search/pinterest', { q }),
};

module.exports = scraper;
