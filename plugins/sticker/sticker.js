/**
 * Sticker maker: image/video/gif -> WhatsApp sticker, and sticker -> image.
 */
const config = require('../../config');

let Sticker, StickerTypes;
try {
  ({ Sticker, StickerTypes } = require('wa-sticker-formatter'));
} catch {
  Sticker = null;
}

module.exports = [
  {
    name: 'sticker',
    command: ['sticker', 's', 'stiker'],
    category: 'sticker',
    desc: 'Convert image/short video to a sticker',
    usage: 'send/reply media with caption .sticker',
    async run(m) {
      const target = m.quoted || m;
      const isMedia = ['imageMessage', 'videoMessage'].includes(target.type);
      if (!isMedia) return m.reply('🎨 Send or reply to an image/short video with *.sticker*');
      if (!Sticker) return m.reply('wa-sticker-formatter is not installed.');
      await m.react('⏳');
      try {
        const buffer = await (m.quoted ? m.quoted.download() : m.download());
        const sticker = new Sticker(buffer, {
          pack: config.botName,
          author: config.ownerName,
          type: StickerTypes.FULL,
          quality: 60,
        });
        await global.sock.sendMessage(m.chat, await sticker.toMessage(), { quoted: m });
        await m.react('✅');
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Failed to make sticker: _${e.message}_`);
      }
    },
  },
  {
    name: 'toimg',
    command: ['toimg', 'toimage'],
    category: 'sticker',
    desc: 'Convert a sticker back to an image',
    usage: 'reply a sticker with .toimg',
    async run(m) {
      const target = m.quoted;
      if (!target || target.type !== 'stickerMessage') return m.reply('🖼️ Reply to a sticker with *.toimg*');
      await m.react('⏳');
      try {
        const buffer = await target.download();
        await m.replyMedia({ image: buffer, caption: `🖼️ ${config.botName}` });
        await m.react('✅');
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Failed: _${e.message}_`);
      }
    },
  },
];
