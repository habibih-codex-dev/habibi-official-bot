/**
 * Jadwal Sholat — Indonesian prayer times (MyQuran / Kemenag).
 */
const config = require('../../config');
const { searchCity, resolveCityId, getSchedule, PRAYERS } = require('../../lib/sholat');

function formatSchedule(info) {
  const j = info.jadwal;
  const lines = PRAYERS.map((p) => `┃ ${p.emoji} ${p.label.padEnd(8)}: ${j[p.key]}`).join('\n');
  return (
    `╭━━〔 🕌 *JADWAL SHOLAT* 〕━━╮\n` +
    `┃ 📍 ${info.lokasi}\n` +
    `┃ 🗓️ ${j.tanggal}\n` +
    `┃ ─────────────\n` +
    `┃ 🌄 Imsak   : ${j.imsak}\n` +
    `${lines}\n` +
    `┃ ─────────────\n` +
    `╰━━━━━━━━━━━━━━╯\n\n_${config.footer}_`
  );
}

module.exports = [
  {
    name: 'jadwalsholat',
    command: ['jadwalsholat', 'sholat', 'jadwalshalat'],
    category: 'islami',
    desc: 'Lihat jadwal sholat hari ini (kota Indonesia)',
    usage: '.jadwalsholat <kota>',
    async run(m, { text, db }) {
      let cityId, cityName;
      const group = m.isGroup ? db.getGroup(m.chat) : null;

      if (text) {
        await m.react('⏳');
        const found = await resolveCityId(text).catch(() => null);
        if (!found) return m.reply(`❌ Kota "*${text}*" gak ketemu. Coba nama lain, misal: *.jadwalsholat Jakarta*`);
        cityId = found.id; cityName = found.lokasi;
      } else if (group?.cityId) {
        cityId = group.cityId; cityName = group.city;
      } else {
        cityId = config.islamic.defaultCityId;
        cityName = config.islamic.defaultCity;
      }

      try {
        const info = await getSchedule(cityId);
        await m.reply(formatSchedule(info));
        await m.react('✅');
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ Gagal ambil jadwal: _${e.message}_`);
      }
    },
  },
  {
    name: 'caridkota',
    command: ['carikota', 'cekkota'],
    category: 'islami',
    desc: 'Cari ID kota untuk jadwal sholat',
    usage: '.carikota <nama kota>',
    async run(m, { text }) {
      if (!text) return m.reply('Ketik nama kota. Contoh: *.carikota bandung*');
      const list = await searchCity(text).catch(() => []);
      if (!list.length) return m.reply(`Kota "*${text}*" gak ketemu.`);
      const out = list.slice(0, 15).map((c) => `• ${c.lokasi} (ID: ${c.id})`).join('\n');
      await m.reply(`🔎 *Hasil pencarian kota:*\n\n${out}`);
    },
  },
];
