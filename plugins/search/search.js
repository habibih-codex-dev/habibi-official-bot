/**
 * Search plugins: Google, Image, Wikipedia, Play Store.
 * Remote searches route through config.apikey.customApiBase.
 */
const axios = require('axios');
const config = require('../../config');

async function apiSearch(endpoint, params) {
  const base = config.apikey.customApiBase;
  if (!base) throw new Error('Set config.apikey.customApiBase to enable search.');
  const { data } = await axios.get(`${base.replace(/\/$/, '')}${endpoint}`, {
    params,
    headers: config.apikey.customApiKey ? { 'x-api-key': config.apikey.customApiKey } : {},
  });
  return data?.result || data;
}

module.exports = [
  {
    name: 'google',
    command: ['google', 'g', 'search'],
    category: 'search',
    desc: 'Search the web with Google',
    usage: '.google <query>',
    limit: 1,
    async run(m, { text }) {
      if (!text) return m.reply('🔎 What do you want to search?');
      await m.react('🔎');
      try {
        const res = await apiSearch('/search/google', { q: text });
        const items = (Array.isArray(res) ? res : res.items || []).slice(0, 6);
        if (!items.length) return m.reply('No results found.');
        const out = items.map((r, i) => `*${i + 1}.* ${r.title}\n${r.snippet || ''}\n🔗 ${r.link || r.url}`).join('\n\n');
        await m.reply(`🔎 *Results for:* ${text}\n\n${out}`);
      } catch (e) { await m.react('❌'); await m.reply(`❌ ${e.message}`); }
    },
  },
  {
    name: 'image',
    command: ['image', 'img', 'gimage'],
    category: 'search',
    desc: 'Search for images',
    usage: '.image <query>',
    limit: 1,
    async run(m, { text }) {
      if (!text) return m.reply('🖼️ What image do you want?');
      await m.react('🔎');
      try {
        const res = await apiSearch('/search/image', { q: text });
        const urls = (Array.isArray(res) ? res : res.images || []).slice(0, 5);
        if (!urls.length) return m.reply('No images found.');
        for (const u of urls) await m.replyMedia({ image: { url: u.url || u }, caption: `🖼️ ${text}` });
      } catch (e) { await m.react('❌'); await m.reply(`❌ ${e.message}`); }
    },
  },
  {
    name: 'wikipedia',
    command: ['wiki', 'wikipedia'],
    category: 'search',
    desc: 'Search Wikipedia',
    usage: '.wiki <query>',
    async run(m, { text }) {
      if (!text) return m.reply('📚 What should I look up?');
      await m.react('🔎');
      try {
        const res = await apiSearch('/search/wikipedia', { q: text });
        await m.reply(`📚 *${res.title || text}*\n\n${res.summary || res.extract || 'No summary.'}`);
      } catch (e) { await m.react('❌'); await m.reply(`❌ ${e.message}`); }
    },
  },
];
