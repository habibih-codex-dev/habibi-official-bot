/**
 * Generic helper functions used across plugins.
 */
const fs = require('fs');
const path = require('path');
const axios = require('axios');

const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

/** Format bytes to human readable */
const formatSize = (bytes) => {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${units[i]}`;
};

/** Format seconds/ms uptime to human readable */
const formatUptime = (seconds) => {
  seconds = Math.floor(seconds);
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [d && `${d}d`, h && `${h}h`, m && `${m}m`, `${s}s`].filter(Boolean).join(' ');
};

/** Detect URL */
const isUrl = (text) =>
  typeof text === 'string' &&
  /https?:\/\/[^\s/$.?#].[^\s]*/i.test(text);

/** Get the first URL in a string */
const extractUrl = (text) => {
  const m = String(text || '').match(/https?:\/\/[^\s]+/i);
  return m ? m[0] : null;
};

/** Download a remote file into a Buffer */
const getBuffer = async (url, options = {}) => {
  const res = await axios.get(url, {
    responseType: 'arraybuffer',
    headers: { 'User-Agent': 'Mozilla/5.0 (Habibi-Official Bot)' },
    ...options,
  });
  return Buffer.from(res.data);
};

/** GET JSON */
const fetchJson = async (url, options = {}) => {
  const res = await axios.get(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Habibi-Official Bot)', Accept: 'application/json' },
    ...options,
  });
  return res.data;
};

/** Ensure a temp directory exists and return a unique path */
const tmpFile = (ext = 'tmp') => {
  const dir = path.join(__dirname, '..', 'tmp');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, `${Date.now()}_${randomInt(1000, 9999)}.${ext}`);
};

/** Convert ms timestamp to readable WIB time */
const toDate = (ts) => new Date(ts).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });

/** Clean phone number to JID-friendly digits */
const normalizeNumber = (num) => String(num).replace(/[^0-9]/g, '');

/** Build a WhatsApp jid from a phone number */
const toJid = (num) => `${normalizeNumber(num)}@s.whatsapp.net`;

/** Runtime in seconds since process start */
const runtime = () => formatUptime(process.uptime());

module.exports = {
  sleep,
  randomInt,
  pickRandom,
  formatSize,
  formatUptime,
  isUrl,
  extractUrl,
  getBuffer,
  fetchJson,
  tmpFile,
  toDate,
  normalizeNumber,
  toJid,
  runtime,
};
