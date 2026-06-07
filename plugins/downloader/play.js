/**
 * Play — search YouTube by keyword, then send audio (mp3) or video (mp4).
 * WORKS WITHOUT API WEBSITE — uses yt-search + ytdl-core directly.
 *
 *   .play <judul lagu>     -> kirim audio (mp3)
 *   .playvid <judul>       -> kirim video (mp4)
 */
const fs = require('fs');
const config = require('../../config');
const { isUrl, tmpFile } = require('../../lib/functions');

let ytSearch, ytdl;
try { ytSearch = require('yt-search'); } catch { ytSearch = null; }
try { ytdl = require('ytdl-core'); } catch { ytdl = null; }

async function findVideo(query) {
  if (isUrl(query)) return { url: query, title: 'YouTube', timestamp: '' };
  if (!ytSearch) throw new Error('yt-search belum terinstall. Jalankan: npm install yt-search');
  const r = await ytSearch(query);
  const v = r.videos?.[0];
  if (!v) throw new Error('Lagu/video gak ditemukan.');
  return v;
}

async function downloadYt(url, type = 'audio') {
  if (!ytdl) throw new Error('ytdl-core belum terinstall. Jalankan: npm install ytdl-core');
  const info = await ytdl.getInfo(url);
  const title = info.videoDetails.title || 'audio';

  let format;
  if (type === 'audio') {
    format = ytdl.chooseFormat(info.formats, { quality: 'highestaudio', filter: 'audioonly' });
  } else {
    format = ytdl.chooseFormat(info.formats, { quality: 'highest', filter: 'videoandaudio' });
    if (!format) format = ytdl.chooseFormat(info.formats, { quality: 'highest' });
  }

  const ext = type === 'audio' ? 'mp3' : 'mp4';
  const filePath = tmpFile(ext);

  await new Promise((resolve, reject) => {
    const stream = ytdl.downloadFromInfo(info, { format });
    const ws = fs.createWriteStream(filePath);
    stream.pipe(ws);
    stream.on('error', reject);
    ws.on('finish', resolve);
    ws.on('error', reject);
  });

  return { filePath, title, ext };
}

module.exports = [
  {
    name: 'play',
    command: ['play', 'ytplay', 'song'],
    category: 'downloader',
    desc: 'Cari & kirim audio/musik dari YouTube',
    usage: '.play <judul lagu>',
    limit: 1,
    async run(m, { text }) {
      if (!text) return m.reply('🎵 Mau putar lagu apa?\nContoh: *.play melukis senja*');
      await m.react('🔎');
      try {
        const v = await findVideo(text);

        // kirim info lagu dulu
        if (v.thumbnail || v.image) {
          await m.replyMedia({
            image: { url: v.thumbnail || v.image },
            caption:
              `🎵 *${v.title}*\n` +
              `👤 ${v.author?.name || '-'}\n` +
              `⏱️ ${v.timestamp || '-'} | 👁️ ${v.views?.toLocaleString?.('id-ID') || '-'}\n\n` +
              `⏳ Mengunduh audio...`,
          }).catch(() => {});
        }

        const { filePath, title } = await downloadYt(v.url, 'audio');
        const buffer = fs.readFileSync(filePath);
        await m.replyMedia({
          audio: buffer,
          mimetype: 'audio/mpeg',
          fileName: `${title.slice(0, 40)}.mp3`,
        });
        await m.react('✅');
        try { fs.unlinkSync(filePath); } catch {}
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Gagal.\n_${e.message}_`);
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
        const { filePath, title } = await downloadYt(v.url, 'video');
        const buffer = fs.readFileSync(filePath);
        await m.replyMedia({
          video: buffer,
          caption: `🎬 *${title}*\n\n_${config.botName}_`,
        });
        await m.react('✅');
        try { fs.unlinkSync(filePath); } catch {}
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Gagal.\n_${e.message}_`);
      }
    },
  },
];
