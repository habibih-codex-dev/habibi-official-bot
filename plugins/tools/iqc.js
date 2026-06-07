/**
 * iQC — iPhone Chat Style.
 * Generates a WhatsApp-on-iPhone style chat bubble image from the given text.
 * Renders via our own REST API (/image/iphonechat), so it's self-hosted.
 *
 * Usage:
 *   .iqc halo                 -> bubble with "halo"
 *   reply a message + .iqc    -> bubble with the quoted text
 */
const axios = require('axios');
const config = require('../../config');

async function fetchChatImage({ text, name, avatar, reactions, picker }) {
  const base = config.apikey.customApiBase;
  if (!base) {
    const err = new Error('Set config.apikey.customApiBase ke REST API kamu dulu untuk pakai .iqc');
    err.code = 'NO_API';
    throw err;
  }
  const res = await axios.get(`${base.replace(/\/$/, '')}/image/iphonechat`, {
    params: { text, name, avatar, reactions, picker },
    responseType: 'arraybuffer',
    timeout: 25_000,
    headers: {
      'User-Agent': 'Habibi-Official-Bot',
      ...(config.apikey.customApiKey ? { 'x-api-key': config.apikey.customApiKey } : {}),
    },
  });
  return Buffer.from(res.data);
}

module.exports = {
  name: 'iqc',
  command: ['iqc', 'iphonechat', 'qc'],
  category: 'tools',
  desc: 'Buat gambar bubble chat ala iPhone + reaction (iPhone Chat Style)',
  usage: '.iqc <teks>  •  .iqc <teks> | <emoji,emoji>  •  reply + .iqc',
  limit: 1,
  async run(m, { text }) {
    let content = text || m.quoted?.text;
    if (!content) {
      return m.reply(
        '📱 *iPhone Chat Style (iQC)*\n\n' +
        '• *.iqc halo* — bubble + reaction bar default (👍❤️😂😮😢🙏)\n' +
        '• *.iqc halo | ❤️,😂* — pilih sendiri emoji reaction-nya\n' +
        '• *.iqc halo | none* — tanpa reaction bar\n' +
        '• Atau balas sebuah pesan lalu ketik *.iqc*',
      );
    }

    // optional reactions after "|"
    let reactions; // undefined -> default set
    let picker;    // undefined -> show
    if (content.includes('|')) {
      const [body, reactPart] = content.split('|');
      content = body.trim();
      const r = reactPart.trim();
      if (r.toLowerCase() === 'none' || r.toLowerCase() === 'off') {
        picker = '0';
      } else if (r) {
        reactions = r.split(/[, ]+/).filter(Boolean).join(',');
      }
    }

    const targetJid = m.quoted?.sender || m.sender;
    const name = (m.quoted ? '' : (m.pushName || '')) || `+${targetJid.split('@')[0]}`;
    let avatar = '';
    try {
      avatar = await global.sock.profilePictureUrl(targetJid, 'image');
    } catch {}

    await m.react('⏳');
    try {
      const img = await fetchChatImage({ text: content.slice(0, 400), name, avatar, reactions, picker });
      await m.replyMedia({ image: img, caption: '📱 iPhone Chat Style' });
      await m.react('✅');
    } catch (e) {
      await m.react('❌');
      await m.reply(`❌ Gagal bikin gambar.\n${e.code === 'NO_API' ? e.message : `_${e.message}_`}`);
    }
  },
};
