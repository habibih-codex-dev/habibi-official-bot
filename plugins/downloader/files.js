/**
 * File downloaders: MediaFire & Google Drive.
 * Returns a document/file the provider resolves to a direct link.
 */
const config = require('../../config');
const scraper = require('../../lib/scraper');
const { isUrl, formatSize } = require('../../lib/functions');

async function sendFile(m, res) {
  const url = res.url || res.link || res.download;
  if (!url) throw new Error('Link unduhan gak ditemukan.');
  const filename = res.filename || res.name || 'file';
  await m.replyMedia({
    document: { url },
    fileName: filename,
    mimetype: res.mimetype || 'application/octet-stream',
    caption:
      `📁 *${filename}*\n` +
      (res.size ? `📦 ${typeof res.size === 'number' ? formatSize(res.size) : res.size}\n` : '') +
      `_${config.botName}_`,
  });
}

module.exports = [
  {
    name: 'mediafire',
    command: ['mediafire', 'mf'],
    category: 'downloader',
    desc: 'Download file dari MediaFire',
    usage: '.mediafire <url>',
    limit: 1,
    async run(m, { text }) {
      if (!isUrl(text)) return m.reply('📁 Kirim link MediaFire.\nContoh: *.mediafire https://www.mediafire.com/file/xxxx*');
      await m.react('⏳');
      try {
        await sendFile(m, await scraper.mediafire(text.trim()));
        await m.react('✅');
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Gagal.\n${e.code === 'NO_API' ? e.message : `_${e.message}_`}`);
      }
    },
  },
  {
    name: 'gdrive',
    command: ['gdrive', 'gd', 'drive'],
    category: 'downloader',
    desc: 'Download file dari Google Drive',
    usage: '.gdrive <url>',
    limit: 1,
    async run(m, { text }) {
      if (!isUrl(text)) return m.reply('📁 Kirim link Google Drive.\nContoh: *.gdrive https://drive.google.com/file/d/xxxx*');
      await m.react('⏳');
      try {
        await sendFile(m, await scraper.gdrive(text.trim()));
        await m.react('✅');
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Gagal.\n${e.code === 'NO_API' ? e.message : `_${e.message}_`}`);
      }
    },
  },
];
