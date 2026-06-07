/**
 * YouTube downloader: search (yt-search) + mp3/mp4 download.
 * WORKS WITHOUT API WEBSITE — uses ytdl-core directly.
 */
const fs = require('fs');
const config = require('../../config');
const { isUrl, tmpFile } = require('../../lib/functions');

let ytSearch, ytdl;
try { ytSearch = require('yt-search'); } catch { ytSearch = null; }
try { ytdl = require('ytdl-core'); } catch { ytdl = null; }

async function resolveUrl(query) {
  if (isUrl(query)) return query;
  if (!ytSearch) throw new Error('yt-search not installed.');
  const r = await ytSearch(query);
  const vid = r.videos?.[0];
  if (!vid) throw new Error('No results found.');
  return vid.url;
}

async function downloadYt(url, type = 'audio') {
  if (!ytdl) throw new Error('ytdl-core belum terinstall. Jalankan: npm install ytdl-core');
  const info = await ytdl.getInfo(url);
  const title = info.videoDetails.title || 'media';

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
        const { filePath, title } = await downloadYt(url, 'audio');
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
        await m.reply(`❌ Failed.\n_${e.message}_`);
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
        const { filePath, title } = await downloadYt(url, 'video');
        const buffer = fs.readFileSync(filePath);
        await m.replyMedia({
          video: buffer,
          caption: `🎬 *${title}*\n\n_${config.botName}_`,
        });
        await m.react('✅');
        try { fs.unlinkSync(filePath); } catch {}
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Failed.\n_${e.message}_`);
      }
    },
  },
];
