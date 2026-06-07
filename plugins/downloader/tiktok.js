/**
 * TikTok downloader (no watermark).
 */
const scraper = require('../../lib/scraper');
const { isUrl } = require('../../lib/functions');

module.exports = {
  name: 'tiktok',
  command: ['tiktok', 'tt', 'ttdl'],
  category: 'downloader',
  desc: 'Download TikTok video without watermark',
  usage: '.tiktok <url>',
  limit: 1,
  async run(m, { text }) {
    if (!isUrl(text)) return m.reply('📥 Send a TikTok link.\nExample: *.tiktok https://vt.tiktok.com/xxxx*');
    await m.react('⏳');
    try {
      const res = await scraper.tiktok(text.trim());
      const videoUrl = res.video || res.url || res.play || res.nowm;
      if (!videoUrl) throw new Error('Could not resolve the video URL.');
      await m.replyMedia({
        video: { url: videoUrl },
        caption: `🎬 *${res.title || 'TikTok'}*\n👤 ${res.author || '-'}\n\n_${require('../../config').botName}_`,
      });
      await m.react('✅');
    } catch (e) {
      await m.react('❌');
      await m.reply(`❌ Failed to download.\n${e.code === 'NO_API' ? e.message : `_${e.message}_`}`);
    }
  },
};
