/**
 * Social media downloaders: Facebook, Twitter/X, Pinterest, CapCut,
 * Threads, SnackVideo. All route through the configured REST API.
 */
const config = require('../../config');
const scraper = require('../../lib/scraper');
const { isUrl } = require('../../lib/functions');

/** Send whatever media the provider returns (video preferred, else images). */
async function sendResult(m, res) {
  const videoUrl = res.video || res.url || res.hd || res.sd || res.play;
  const media = res.media || res.images || res.result;

  if (Array.isArray(media) && media.length) {
    for (const item of media.slice(0, 10)) {
      const u = item.url || item;
      const isVid = /\.mp4|video/i.test(item.type || u || '');
      await m.replyMedia(isVid
        ? { video: { url: u }, caption: `📥 ${config.botName}` }
        : { image: { url: u }, caption: `📥 ${config.botName}` });
    }
    return;
  }
  if (videoUrl) {
    await m.replyMedia({ video: { url: videoUrl }, caption: `📥 *${res.title || ''}*\n_${config.botName}_` });
    return;
  }
  throw new Error('Media gak ditemukan di respons provider.');
}

/** Build a URL-based downloader command. */
function urlDownloader({ name, command, label, fn, example }) {
  return {
    name,
    command,
    category: 'downloader',
    desc: `Download dari ${label}`,
    usage: `.${command[0]} <url>`,
    limit: 1,
    async run(m, { text }) {
      if (!isUrl(text)) return m.reply(`📥 Kirim link ${label}.\nContoh: *.${command[0]} ${example}*`);
      await m.react('⏳');
      try {
        const res = await fn(text.trim());
        await sendResult(m, res);
        await m.react('✅');
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Gagal download.\n${e.code === 'NO_API' ? e.message : `_${e.message}_`}`);
      }
    },
  };
}

module.exports = [
  urlDownloader({
    name: 'facebook', command: ['facebook', 'fb', 'fbdl'], label: 'Facebook',
    fn: scraper.facebook, example: 'https://www.facebook.com/xxxx',
  }),
  urlDownloader({
    name: 'twitter', command: ['twitter', 'x', 'twitterdl'], label: 'Twitter/X',
    fn: scraper.twitter, example: 'https://x.com/user/status/xxxx',
  }),
  urlDownloader({
    name: 'capcut', command: ['capcut', 'cc'], label: 'CapCut',
    fn: scraper.capcut, example: 'https://www.capcut.com/xxxx',
  }),
  urlDownloader({
    name: 'threads', command: ['threads', 'thread'], label: 'Threads',
    fn: scraper.threads, example: 'https://www.threads.net/xxxx',
  }),
  urlDownloader({
    name: 'snackvideo', command: ['snackvideo', 'snack'], label: 'SnackVideo',
    fn: scraper.snackvideo, example: 'https://s.snackvideo.com/xxxx',
  }),
  {
    name: 'pinterest',
    command: ['pinterest', 'pin', 'pints'],
    category: 'downloader',
    desc: 'Cari gambar di Pinterest',
    usage: '.pinterest <kata kunci>',
    limit: 1,
    async run(m, { text }) {
      if (!text) return m.reply('📌 Cari gambar apa di Pinterest?\nContoh: *.pinterest aesthetic wallpaper*');
      await m.react('🔎');
      try {
        const res = await scraper.pinterest(text);
        const imgs = (Array.isArray(res) ? res : res.images || res.result || []).slice(0, 5);
        if (!imgs.length) return m.reply('Gak ada hasil.');
        for (const u of imgs) await m.replyMedia({ image: { url: u.url || u }, caption: `📌 ${text}` });
        await m.react('✅');
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Gagal.\n${e.code === 'NO_API' ? e.message : `_${e.message}_`}`);
      }
    },
  },
];
