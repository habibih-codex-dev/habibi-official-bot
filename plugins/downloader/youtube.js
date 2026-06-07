/**
 * YouTube downloader: search (yt-search) + mp3/mp4 download.
 */
const config = require('../../config');
const scraper = require('../../lib/scraper');
const { isUrl } = require('../../lib/functions');

let ytSearch;
try { ytSearch = require('yt-search'); } catch { ytSearch = null; }

async function resolveUrl(query) {
  if (isUrl(query)) return query;
  if (!ytSearch) throw new Error('yt-search not installed and no URL provided.');
  const r = await ytSearch(query);
  const vid = r.videos?.[0];
  if (!vid) throw new Error('No results found.');
  return vid.url;
}

module.exports = [
  {
    name: 'ytsearch',
    command: ['yts', 'ytsearch'],
    category: 'downloader',
    desc: 'Search YouTube videos',
    usage: '.yts <query>',
    async run(m, { text }) {
      if (!text) return m.reply('🔎 What do you want to search on YouTube?');
      if (!ytSearch) return m.reply('yt-search module is not installed.');
      await m.react('🔎');
      const r = await ytSearch(text);
      const list = r.videos.slice(0, 8)
        .map((v, i) => `*${i + 1}.* ${v.title}\n⏱️ ${v.timestamp} | 👁️ ${v.views}\n🔗 ${v.url}`)
        .join('\n\n');
      await m.reply(`🔎 *YouTube results for:* ${text}\n\n${list}`);
    },
  },
  {
    name: 'ytmp3',
    command: ['ytmp3', 'ytaudio'],
    category: 'downloader',
    desc: 'Download YouTube audio (mp3)',
    usage: '.ytmp3 <url|query>',
    limit: 1,
    async run(m, { text }) {
      if (!text) return m.reply('🎵 Provide a YouTube URL or search query.');
      await m.react('⏳');
      try {
        const url = await resolveUrl(text);
        const res = await scraper.ytmp3(url);
        await m.replyMedia({
          audio: { url: res.url || res.audio },
          mimetype: 'audio/mpeg',
          fileName: `${(res.title || 'audio').slice(0, 40)}.mp3`,
        });
        await m.react('✅');
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Failed.\n${e.code === 'NO_API' ? e.message : `_${e.message}_`}`);
      }
    },
  },
  {
    name: 'ytmp4',
    command: ['ytmp4', 'ytvideo', 'mp4'],
    category: 'downloader',
    desc: 'Download YouTube video (mp4)',
    usage: '.ytmp4 <url|query>',
    limit: 2,
    async run(m, { text }) {
      if (!text) return m.reply('🎬 Provide a YouTube URL or search query.');
      await m.react('⏳');
      try {
        const url = await resolveUrl(text);
        const res = await scraper.ytmp4(url, '360');
        await m.replyMedia({
          video: { url: res.url || res.video },
          caption: `🎬 *${res.title || 'YouTube'}*\n📺 ${res.quality || '360p'}\n\n_${config.botName}_`,
        });
        await m.react('✅');
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Failed.\n${e.code === 'NO_API' ? e.message : `_${e.message}_`}`);
      }
    },
  },
];
