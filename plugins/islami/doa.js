/**
 * Doa harian — from a bundled local dataset (offline, fast, never down).
 */
const config = require('../../config');
const doaList = require('./data/doa.json');

function formatDoa(d) {
  return (
    `🤲 *Doa ${d.nama}*\n\n` +
    `${d.arab}\n\n` +
    `_${d.latin}_\n\n` +
    `📝 ${d.arti}\n\n_${config.footer}_`
  );
}

module.exports = [
  {
    name: 'doa',
    command: ['doa'],
    category: 'islami',
    desc: 'Kumpulan doa harian',
    usage: '.doa <kata kunci> | .doa list',
    async run(m, { text }) {
      if (!text || text.toLowerCase() === 'list') {
        const list = doaList.map((d, i) => `${i + 1}. ${d.nama}`).join('\n');
        return m.reply(
          `🤲 *DAFTAR DOA HARIAN*\n\n${list}\n\n` +
          `Ketik *.doa <kata kunci>*\nContoh: *.doa makan* atau *.doa orang tua*`,
        );
      }
      const q = text.toLowerCase();
      const found = doaList.find((d) => d.nama.toLowerCase().includes(q));
      if (!found) {
        return m.reply(`Doa "*${text}*" gak ketemu. Ketik *.doa list* untuk lihat semua.`);
      }
      await m.reply(formatDoa(found));
    },
  },
];
