/**
 * Instagram downloader (reels, posts, photos).
 */
const config = require('../../config');
const scraper = require('../../lib/scraper');
const { isUrl } = require('../../lib/functions');

module.exports = {
  name: 'instagram',
  command: ['ig', 'instagram', 'igdl', 'reels'],
  category: 'downloader',
  desc: 'Download Instagram media',
  usage: '.ig <url>',
  limit: 1,
  async run(m, { text }) {
    if (!isUrl(text)) return m.reply('📥 Send an Instagram link.\nExample: *.ig https://www.instagram.com/reel/xxxx*');
    await m.react('⏳');
    try {
      const res = await scraper.instagram(text.trim());
      const media = res.media || res.result || (res.url ? [{ url: res.url, type: res.type }] : []);
      if (!media.length) throw new Error('No media found.');
      for (const item of media.slice(0, 10)) {
        const isVideo = /mp4|video/i.test(item.type || item.url || '');
        await m.replyMedia(
          isVideo
            ? { video: { url: item.url }, caption: `📥 ${config.botName}` }
            : { image: { url: item.url }, caption: `📥 ${config.botName}` },
        );
      }
      await m.react('✅');
    } catch (e) {
      await m.react('❌');
      await m.reply(`❌ Failed.\n${e.code === 'NO_API' ? e.message : `_${e.message}_`}`);
    }
  },
};
