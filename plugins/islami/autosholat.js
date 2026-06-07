/**
 * Auto Sholat — subscribe a group to automatic prayer-time reminders.
 * The actual reminders are sent by lib/scheduler.js.
 */
const { resolveCityId } = require('../../lib/sholat');

module.exports = [
  {
    name: 'setkota',
    command: ['setkota', 'setcity'],
    category: 'islami',
    group: true,
    admin: true,
    desc: 'Atur kota grup untuk jadwal & auto sholat',
    usage: '.setkota <nama kota>',
    async run(m, { text, db }) {
      if (!text) return m.reply('Ketik nama kota. Contoh: *.setkota Surabaya*');
      await m.react('⏳');
      const found = await resolveCityId(text).catch(() => null);
      if (!found) return m.reply(`❌ Kota "*${text}*" gak ketemu.`);
      db.updateGroup(m.chat, { city: found.lokasi, cityId: found.id });
      await m.react('✅');
      await m.reply(`✅ Kota grup di-set ke *${found.lokasi}* (ID: ${found.id}).\nAktifkan pengingat dengan *.autosholat on*`);
    },
  },
  {
    name: 'autosholat',
    command: ['autosholat', 'autoshalat'],
    category: 'islami',
    group: true,
    admin: true,
    desc: 'Aktifkan/matikan pengingat sholat otomatis di grup',
    usage: '.autosholat on|off',
    async run(m, { args, db }) {
      const on = (args[0] || '').toLowerCase() === 'on';
      const off = (args[0] || '').toLowerCase() === 'off';
      if (!on && !off) return m.reply('Gunakan: *.autosholat on* atau *.autosholat off*');

      const group = db.getGroup(m.chat);
      if (on && !group.cityId) {
        return m.reply('⚠️ Set kota dulu: *.setkota <nama kota>*');
      }
      db.updateGroup(m.chat, { autoSholat: on });
      await m.reply(
        on
          ? `✅ *Auto Sholat AKTIF* untuk kota *${group.city}*.\nBot akan kirim pengingat tiap masuk waktu sholat. 🕌`
          : '🔕 Auto Sholat dimatikan untuk grup ini.',
      );
    },
  },
];
