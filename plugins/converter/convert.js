/**
 * Audio/Video converter using ffmpeg (fluent-ffmpeg).
 * Requires ffmpeg installed on the system (install.sh handles it).
 */
const fs = require('fs');
const config = require('../../config');
const { tmpFile } = require('../../lib/functions');

let ffmpeg;
try { ffmpeg = require('fluent-ffmpeg'); } catch { ffmpeg = null; }

function convert(inputBuffer, inExt, outExt, args = []) {
  return new Promise((resolve, reject) => {
    if (!ffmpeg) return reject(new Error('fluent-ffmpeg / ffmpeg is not installed.'));
    const input = tmpFile(inExt);
    const output = tmpFile(outExt);
    fs.writeFileSync(input, inputBuffer);
    let cmd = ffmpeg(input);
    if (args.length) cmd = cmd.outputOptions(args);
    cmd
      .on('end', () => {
        const buff = fs.readFileSync(output);
        try { fs.unlinkSync(input); fs.unlinkSync(output); } catch {}
        resolve(buff);
      })
      .on('error', (err) => {
        try { fs.unlinkSync(input); } catch {}
        reject(err);
      })
      .save(output);
  });
}

async function getMediaBuffer(m) {
  const target = m.quoted || m;
  if (!['videoMessage', 'audioMessage', 'imageMessage'].includes(target.type)) return null;
  return m.quoted ? m.quoted.download() : m.download();
}

module.exports = [
  {
    name: 'toaudio',
    command: ['toaudio', 'tomp3'],
    category: 'converter',
    desc: 'Convert video/voice note to mp3 audio',
    async run(m) {
      const buffer = await getMediaBuffer(m);
      if (!buffer) return m.reply('🔄 Reply to a video/voice note with *.toaudio*');
      await m.react('⏳');
      try {
        const out = await convert(buffer, 'mp4', 'mp3', ['-vn', '-ab', '128k', '-ar', '44100']);
        await m.replyMedia({ audio: out, mimetype: 'audio/mpeg', fileName: 'converted.mp3' });
        await m.react('✅');
      } catch (e) { await m.react('❌'); await m.reply(`❌ ${e.message}`); }
    },
  },
  {
    name: 'tovn',
    command: ['tovn', 'toptt'],
    category: 'converter',
    desc: 'Convert audio to voice note (ptt)',
    async run(m) {
      const buffer = await getMediaBuffer(m);
      if (!buffer) return m.reply('🔄 Reply to an audio/video with *.tovn*');
      await m.react('⏳');
      try {
        const out = await convert(buffer, 'mp4', 'opus', ['-c:a', 'libopus', '-b:a', '128k', '-vn']);
        await m.replyMedia({ audio: out, mimetype: 'audio/ogg; codecs=opus', ptt: true });
        await m.react('✅');
      } catch (e) { await m.react('❌'); await m.reply(`❌ ${e.message}`); }
    },
  },
  {
    name: 'tovideo',
    command: ['tovideo', 'tomp4'],
    category: 'converter',
    desc: 'Convert/normalize a clip to mp4',
    async run(m) {
      const buffer = await getMediaBuffer(m);
      if (!buffer) return m.reply('🔄 Reply to a media file with *.tovideo*');
      await m.react('⏳');
      try {
        const out = await convert(buffer, 'tmp', 'mp4', ['-c:v', 'libx264', '-c:a', 'aac', '-movflags', 'faststart']);
        await m.replyMedia({ video: out, caption: `🔄 ${config.botName}` });
        await m.react('✅');
      } catch (e) { await m.react('❌'); await m.reply(`❌ ${e.message}`); }
    },
  },
];
