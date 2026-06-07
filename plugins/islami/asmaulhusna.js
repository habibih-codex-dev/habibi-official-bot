/**
 * Asmaul Husna — 99 names of Allah (bundled local dataset).
 */
const config = require('../../config');
const { pickRandom } = require('../../lib/functions');
const names = require('./data/asmaulhusna.json');

module.exports = [
  {
    name: 'asmaulhusna',
    command: ['asmaulhusna', 'asmaul'],
    category: 'islami',
    desc: 'Asmaul Husna (99 nama Allah)',
    usage: '.asmaulhusna [nomor|all|random]',
    async run(m, { args }) {
      const arg = (args[0] || '').toLowerCase();

      if (arg === 'all') {
        const list = names.map((n) => `${n.no}. ${n.arab} — *${n.latin}* (${n.arti})`).join('\n');
        return m.reply(`📿 *ASMAUL HUSNA*\n\n${list}\n\n_${config.footer}_`);
      }

      if (arg === 'random' || arg === 'acak') {
        const n = pickRandom(names);
        return m.reply(`📿 *Asmaul Husna #${n.no}*\n\n${n.arab}\n*${n.latin}*\n📝 ${n.arti}`);
      }

      const no = Number(arg);
      if (no >= 1 && no <= 99) {
        const n = names[no - 1];
        return m.reply(`📿 *Asmaul Husna #${n.no}*\n\n${n.arab}\n*${n.latin}*\n📝 ${n.arti}`);
      }

      // default: show first 33 + hint to keep messages reasonable
      const preview = names.slice(0, 33).map((n) => `${n.no}. *${n.latin}* — ${n.arti}`).join('\n');
      return m.reply(
        `📿 *ASMAUL HUSNA* (1-33 dari 99)\n\n${preview}\n\n` +
        `Ketik *.asmaulhusna all* untuk semua, *.asmaulhusna <nomor>* untuk detail, atau *.asmaulhusna random*.`,
      );
    },
  },
];
