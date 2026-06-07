/**
 * Tools menu: API checker, URL status, JSON beautify, base64, QR, etc.
 */
const axios = require('axios');
const config = require('../../config');
const { isUrl } = require('../../lib/functions');

module.exports = [
  {
    name: 'toolsmenu',
    command: ['toolsmenu', 'tools'],
    category: 'tools',
    desc: 'Show tools commands',
    async run(m) {
      const p = config.prefix[0] || '.';
      await m.reply(
        `🛠️ *TOOLS MENU*\n\n` +
        `• ${p}apicheck <url> — check API/endpoint status\n` +
        `• ${p}cek <url> — HTTP status & headers\n` +
        `• ${p}tobase64 <text>\n` +
        `• ${p}frombase64 <b64>\n` +
        `• ${p}qr <text> — generate QR code\n` +
        `• ${p}json <url> — fetch & pretty-print JSON`,
      );
    },
  },
  {
    name: 'apicheck',
    command: ['apicheck', 'cekapi'],
    category: 'tools',
    desc: 'Check whether an API endpoint is up and measure latency',
    usage: '.apicheck <url>',
    async run(m, { text }) {
      if (!isUrl(text)) return m.reply('Usage: *.apicheck <url>*');
      await m.react('⏳');
      const start = Date.now();
      try {
        const res = await axios.get(text.trim(), { timeout: 15_000, validateStatus: () => true });
        const ms = Date.now() - start;
        await m.reply(
          `🔌 *API CHECK*\n\n` +
          `🌐 ${text}\n` +
          `📶 Status: ${res.status} ${res.statusText || ''}\n` +
          `⚡ Latency: ${ms} ms\n` +
          `📦 Type: ${res.headers['content-type'] || '-'}\n` +
          `🟢 ${res.status < 400 ? 'ONLINE' : 'ERROR'}`,
        );
        await m.react(res.status < 400 ? '✅' : '⚠️');
      } catch (e) {
        await m.react('❌');
        await m.reply(`🔴 *OFFLINE / UNREACHABLE*\n${e.message}`);
      }
    },
  },
  {
    name: 'cek',
    command: ['cek', 'httpstatus'],
    category: 'tools',
    desc: 'Show HTTP status & headers of a URL',
    async run(m, { text }) {
      if (!isUrl(text)) return m.reply('Usage: *.cek <url>*');
      try {
        const res = await axios.head(text.trim(), { timeout: 15_000, validateStatus: () => true });
        const headers = Object.entries(res.headers).slice(0, 12).map(([k, v]) => `${k}: ${v}`).join('\n');
        await m.reply(`🌐 ${text}\nStatus: ${res.status}\n\n${headers}`);
      } catch (e) { await m.reply(`❌ ${e.message}`); }
    },
  },
  {
    name: 'tobase64',
    command: ['tobase64', 'b64encode'],
    category: 'tools',
    desc: 'Encode text to base64',
    async run(m, { text }) {
      if (!text) return m.reply('Provide text to encode.');
      await m.reply(Buffer.from(text).toString('base64'));
    },
  },
  {
    name: 'frombase64',
    command: ['frombase64', 'b64decode'],
    category: 'tools',
    desc: 'Decode base64 to text',
    async run(m, { text }) {
      if (!text) return m.reply('Provide base64 to decode.');
      try { await m.reply(Buffer.from(text, 'base64').toString('utf-8')); }
      catch { await m.reply('Invalid base64.'); }
    },
  },
  {
    name: 'qr',
    command: ['qr', 'qrcode'],
    category: 'tools',
    desc: 'Generate a QR code',
    usage: '.qr <text>',
    async run(m, { text }) {
      if (!text) return m.reply('Provide text for the QR code.');
      const url = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(text)}`;
      await m.replyMedia({ image: { url }, caption: `🔳 QR: ${text}` });
    },
  },
  {
    name: 'json',
    command: ['json'],
    category: 'tools',
    desc: 'Fetch a URL and pretty-print JSON',
    async run(m, { text }) {
      if (!isUrl(text)) return m.reply('Usage: *.json <url>*');
      try {
        const { data } = await axios.get(text.trim(), { timeout: 15_000 });
        await m.reply('```json\n' + JSON.stringify(data, null, 2).slice(0, 4000) + '\n```');
      } catch (e) { await m.reply(`❌ ${e.message}`); }
    },
  },
];
