/**
 * Al-Quran — surah list, surah detail, and a specific ayah.
 * Source: equran.id API v2 (free, no key).
 *   list   : https://equran.id/api/v2/surat
 *   detail : https://equran.id/api/v2/surat/<no>
 */
const axios = require('axios');
const config = require('../../config');

const client = axios.create({
  baseURL: 'https://equran.id/api/v2',
  timeout: 15_000,
  headers: { 'User-Agent': 'Habibi-Official-Bot' },
});

module.exports = [
  {
    name: 'listsurah',
    command: ['listsurah', 'daftarsurah'],
    category: 'islami',
    desc: 'Daftar 114 surah Al-Quran',
    async run(m) {
      await m.react('⏳');
      try {
        const { data } = await client.get('/surat');
        const list = data.data
          .map((s) => `${s.nomor}. ${s.namaLatin} (${s.jumlahAyat}) - ${s.arti}`)
          .join('\n');
        await m.reply(`📖 *DAFTAR SURAH AL-QURAN*\n\n${list}\n\nBuka surah: *.surah <nomor>*`);
        await m.react('✅');
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Gagal: _${e.message}_`);
      }
    },
  },
  {
    name: 'surah',
    command: ['surah', 'surat'],
    category: 'islami',
    desc: 'Tampilkan surah (dengan ayat)',
    usage: '.surah <nomor> [maxAyat]',
    limit: 1,
    async run(m, { args }) {
      const no = Number(args[0]);
      if (!no || no < 1 || no > 114) return m.reply('Masukkan nomor surah 1-114. Contoh: *.surah 1*');
      const max = Math.min(Number(args[1]) || 15, 50);
      await m.react('⏳');
      try {
        const { data } = await client.get(`/surat/${no}`);
        const s = data.data;
        let body =
          `📖 *${s.nomor}. ${s.namaLatin}* (${s.nama})\n` +
          `_${s.arti}_ • ${s.jumlahAyat} ayat • ${s.tempatTurun}\n` +
          `━━━━━━━━━━━━━━\n\n`;
        for (const a of s.ayat.slice(0, max)) {
          body += `*(${a.nomorAyat})* ${a.teksArab}\n_${a.teksLatin}_\n📝 ${a.teksIndonesia}\n\n`;
        }
        if (s.ayat.length > max) body += `_…dan ${s.ayat.length - max} ayat lagi. Pakai_ *.surah ${no} ${s.ayat.length}* _untuk semua._\n\n`;
        body += `_${config.footer}_`;
        await m.reply(body.slice(0, 60000));
        await m.react('✅');
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Gagal: _${e.message}_`);
      }
    },
  },
  {
    name: 'ayat',
    command: ['ayat'],
    category: 'islami',
    desc: 'Tampilkan satu ayat tertentu',
    usage: '.ayat <surah> <ayat>',
    async run(m, { args }) {
      const no = Number(args[0]);
      const ayatNo = Number(args[1]);
      if (!no || !ayatNo) return m.reply('Format: *.ayat <surah> <ayat>*\nContoh: *.ayat 2 255*');
      await m.react('⏳');
      try {
        const { data } = await client.get(`/surat/${no}`);
        const s = data.data;
        const a = s.ayat.find((x) => x.nomorAyat === ayatNo);
        if (!a) return m.reply(`Surah ${s.namaLatin} cuma punya ${s.jumlahAyat} ayat.`);
        await m.reply(
          `📖 *${s.namaLatin} : ${a.nomorAyat}*\n\n` +
          `${a.teksArab}\n\n_${a.teksLatin}_\n\n📝 ${a.teksIndonesia}\n\n_${config.footer}_`,
        );
        await m.react('✅');
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Gagal: _${e.message}_`);
      }
    },
  },
];
