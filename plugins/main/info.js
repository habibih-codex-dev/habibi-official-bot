/**
 * Basic info / utility commands: ping, runtime, owner, donate, register, profile, limit.
 */
const os = require('os');
const config = require('../../config');
const { runtime } = require('../../lib/functions');

module.exports = [
  {
    name: 'ping',
    command: ['ping', 'speed'],
    category: 'main',
    desc: 'Check bot latency',
    async run(m) {
      const start = Date.now();
      await m.react('🏓');
      const latency = Date.now() - start;
      await m.reply(`🏓 *Pong!*\n⚡ Latency: ${latency} ms\n⏱️ Runtime: ${runtime()}\n💻 Platform: ${os.platform()} ${os.arch()}`);
    },
  },
  {
    name: 'owner',
    command: ['owner', 'creator'],
    category: 'main',
    desc: 'Contact the owner',
    async run(m) {
      const num = config.ownerNumber[0];
      const vcard =
        'BEGIN:VCARD\nVERSION:3.0\n' +
        `FN:${config.ownerName}\n` +
        `TEL;type=CELL;type=VOICE;waid=${num}:+${num}\n` +
        'END:VCARD';
      await global.sock.sendMessage(m.chat, {
        contacts: { displayName: config.ownerName, contacts: [{ vcard }] },
      }, { quoted: m });
    },
  },
  {
    name: 'register',
    command: ['register', 'daftar'],
    category: 'main',
    desc: 'Register your account',
    usage: '.register name.age',
    async run(m, { text, db }) {
      const [name, age] = text.split('.');
      if (!name || !age || isNaN(age)) return m.reply('Format: *.register name.age*\nExample: .register Habibi.20');
      db.updateUser(m.sender, { registered: true, name: name.trim(), age: Number(age) });
      await m.reply(`✅ Registered!\n👤 Name: ${name.trim()}\n🎂 Age: ${age}\n🎁 You received 25 daily limits.`);
    },
  },
  {
    name: 'profile',
    command: ['profile', 'me'],
    category: 'main',
    desc: 'Show your profile',
    async run(m, { db }) {
      const u = db.getUser(m.sender);
      await m.reply(
        `╭─「 PROFILE 」\n` +
        `│ 👤 Name : ${u.name || m.pushName || '-'}\n` +
        `│ 💎 Premium : ${db.isPremium(m.sender) ? 'Yes' : 'No'}\n` +
        `│ 📊 Limit : ${u.premium ? '∞' : u.limit}\n` +
        `│ ⭐ Level : ${u.level} (XP ${u.xp})\n` +
        `│ 📝 Registered : ${u.registered ? 'Yes' : 'No'}\n` +
        `╰────────────`,
      );
    },
  },
  {
    name: 'limit',
    command: ['limit'],
    category: 'main',
    desc: 'Check your remaining limit',
    async run(m, { db }) {
      const u = db.getUser(m.sender);
      await m.reply(`📊 Remaining limit: *${db.isPremium(m.sender) ? '∞ (premium)' : u.limit}*`);
    },
  },
  {
    name: 'donate',
    command: ['donate', 'donasi'],
    category: 'main',
    desc: 'Support the bot',
    async run(m) {
      const p = config.store.payment;
      await m.reply(`💝 *Support ${config.botName}*\n\n• DANA: ${p.dana}\n• GoPay: ${p.gopay}\n• OVO: ${p.ovo}\n\nThank you! 🙏`);
    },
  },
];
