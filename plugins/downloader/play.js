/**
 * Play — search YouTube by keyword, then send the audio (or video).
 *   .play <judul lagu>     -> kirim audio (mp3)
 *   .playvid <judul>       -> kirim video (mp4)
 *   .spotify <url>         -> download lagu Spotify
 */
const config = require('../../config');
const scraper = require('../../lib/scraper');
const { isUrl } = require('../../lib/functions');

let ytSearch;
try { ytSearch = require('yt-search'); } catch { ytSearch = null; }

async function findVideo(query) {
  if (isUrl(query)) return { url: query };
  if (!ytSearch) throw new Error('yt-search belum terinstall.');
  const r = await ytSearch(query);
  const v = r.videos?.[0];
  if (!v) throw new Error('Lagu/video gak ditemukan.');
  return v;
}

module.exports = [
  {
    name: 'play',
    command: ['play', 'ytplay'],
    category: 'downloader',
    desc: 'Cari & kirim audio dari YouTube',
    usage: '.play <judul lagu>',
    limit: 1,
    async run(m, { text }) {
      if (!text) return m.reply('🎵 Mau putar lagu apa?\nContoh: *.play melukis senja*');
      await m.react('🔎');
      try {
        const v = await findVideo(text);
        if (v.title) {
          await m.replyMedia({
            image: { url: v.thumbnail || v.image },
            caption:
              `🎵 *${v.title}*\n` +
              `👤 ${v.author?.name || '-'}\n` +
              `⏱️ ${v.timestamp || '-'} | 👁️ ${v.views?.toLocaleString?.('id-ID') || '-'}\n\n` +
              `⏳ Mengunduh audio...`,
          }).catch(() => {});
        }
        const res = await scraper.ytmp3(v.url);
        await m.replyMedia({
          audio: { url: res.url || res.audio },
          mimetype: 'audio/mpeg',
          fileName: `${(res.title || v.title || 'audio').slice(0, 40)}.mp3`,
        });
        await m.react('✅');
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Gagal.\n${e.code === 'NO_API' ? e.message : `_${e.message}_`}`);
      }
    },
  },
  {
    name: 'playvid',
    command: ['playvid', 'playvideo', 'pv'],
    category: 'downloader',
    desc: 'Cari & kirim video dari YouTube',
    usage: '.playvid <judul>',
    limit: 2,
    async run(m, { text }) {
      if (!text) return m.reply('🎬 Mau putar video apa?\nContoh: *.playvid tutorial nodejs*');
      await m.react('🔎');
      try {
        const v = await findVideo(text);
        const res = await scraper.ytmp4(v.url, '360');
        await m.replyMedia({
          video: { url: res.url || res.video },
          caption: `🎬 *${res.title || v.title || 'YouTube'}*\n📺 ${res.quality || '360p'}\n\n_${config.botName}_`,
        });
        await m.react('✅');
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Gagal.\n${e.code === 'NO_API' ? e.message : `_${e.message}_`}`);
      }
    },
  },
  {
    name: 'spotify',
    command: ['spotify', 'spotifydl'],
    category: 'downloader',
    desc: 'Download lagu dari Spotify',
    usage: '.spotify <url>',
    limit: 1,
    async run(m, { text }) {
      if (!isUrl(text)) return m.reply('🎧 Kirim link lagu Spotify.\nContoh: *.spotify https://open.spotify.com/track/xxxx*');
      await m.react('⏳');
      try {
        const res = await scraper.spotify(text.trim());
        await m.replyMedia({
          audio: { url: res.url || res.audio },
          mimetype: 'audio/mpeg',
          fileName: `${(res.title || 'spotify').slice(0, 40)}.mp3`,
        });
        await m.react('✅');
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Gagal.\n${e.code === 'NO_API' ? e.message : `_${e.message}_`}`);
      }
    },
  },
];
