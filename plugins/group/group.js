/**
 * Group management plugins.
 */
const config = require('../../config');

async function groupMeta(jid) {
  return global.sock.groupMetadata(jid);
}

module.exports = [
  {
    name: 'tagall',
    command: ['tagall', 'everyone'],
    category: 'group',
    group: true, admin: true,
    desc: 'Mention every group member',
    async run(m, { text }) {
      const meta = await groupMeta(m.chat);
      const mentions = meta.participants.map((p) => p.id);
      const list = mentions.map((id, i) => `${i + 1}. @${id.split('@')[0]}`).join('\n');
      await global.sock.sendMessage(m.chat, {
        text: `📢 *${text || 'Attention everyone!'}*\n\n${list}`,
        mentions,
      }, { quoted: m });
    },
  },
  {
    name: 'hidetag',
    command: ['hidetag', 'h'],
    category: 'group',
    group: true, admin: true,
    desc: 'Tag everyone silently',
    async run(m, { text }) {
      const meta = await groupMeta(m.chat);
      await global.sock.sendMessage(m.chat, {
        text: text || '📢',
        mentions: meta.participants.map((p) => p.id),
      });
    },
  },
  {
    name: 'kick',
    command: ['kick', 'remove'],
    category: 'group',
    group: true, admin: true, botAdmin: true,
    desc: 'Remove a member',
    usage: 'reply/mention then .kick',
    async run(m) {
      const target = m.mentionedJid?.[0] || m.quoted?.sender;
      if (!target) return m.reply('Mention or reply to the user you want to kick.');
      await global.sock.groupParticipantsUpdate(m.chat, [target], 'remove');
      await m.reply(`✅ Removed @${target.split('@')[0]}`, { mentions: [target] });
    },
  },
  {
    name: 'promote',
    command: ['promote'],
    category: 'group',
    group: true, admin: true, botAdmin: true,
    desc: 'Promote a member to admin',
    async run(m) {
      const target = m.mentionedJid?.[0] || m.quoted?.sender;
      if (!target) return m.reply('Mention or reply to the user.');
      await global.sock.groupParticipantsUpdate(m.chat, [target], 'promote');
      await m.reply(`⬆️ Promoted @${target.split('@')[0]}`, { mentions: [target] });
    },
  },
  {
    name: 'demote',
    command: ['demote'],
    category: 'group',
    group: true, admin: true, botAdmin: true,
    desc: 'Demote an admin',
    async run(m) {
      const target = m.mentionedJid?.[0] || m.quoted?.sender;
      if (!target) return m.reply('Mention or reply to the user.');
      await global.sock.groupParticipantsUpdate(m.chat, [target], 'demote');
      await m.reply(`⬇️ Demoted @${target.split('@')[0]}`, { mentions: [target] });
    },
  },
  {
    name: 'group',
    command: ['group', 'grup'],
    category: 'group',
    group: true, admin: true, botAdmin: true,
    desc: 'Open/close the group',
    usage: '.group open | .group close',
    async run(m, { args }) {
      const action = (args[0] || '').toLowerCase();
      if (!['open', 'close'].includes(action)) return m.reply('Usage: *.group open* or *.group close*');
      await global.sock.groupSettingUpdate(m.chat, action === 'close' ? 'announcement' : 'not_announcement');
      await m.reply(action === 'close' ? '🔒 Group closed (admins only).' : '🔓 Group opened.');
    },
  },
  {
    name: 'setwelcome',
    command: ['welcome'],
    category: 'group',
    group: true, admin: true,
    desc: 'Toggle welcome messages',
    usage: '.welcome on|off',
    async run(m, { args, db }) {
      const on = (args[0] || '').toLowerCase() === 'on';
      db.updateGroup(m.chat, { welcome: on });
      await m.reply(`👋 Welcome messages ${on ? 'enabled' : 'disabled'}.`);
    },
  },
  {
    name: 'setgoodbye',
    command: ['goodbye'],
    category: 'group',
    group: true, admin: true,
    desc: 'Toggle goodbye messages',
    usage: '.goodbye on|off',
    async run(m, { args, db }) {
      const on = (args[0] || '').toLowerCase() === 'on';
      db.updateGroup(m.chat, { goodbye: on });
      await m.reply(`👋 Goodbye messages ${on ? 'enabled' : 'disabled'}.`);
    },
  },
  {
    name: 'setwelcometext',
    command: ['setwelcome'],
    category: 'group',
    group: true, admin: true,
    desc: 'Atur teks welcome (var: @user @grup @jumlah)',
    usage: '.setwelcome <teks>',
    async run(m, { text, db }) {
      if (!text) {
        return m.reply(
          'Atur teks selamat datang. Variabel: *@user*, *@grup*, *@jumlah*\n\n' +
          'Contoh:\n*.setwelcome Halo @user, selamat datang di @grup! Kamu member ke-@jumlah 🎉*\n\n' +
          'Reset ke default: *.setwelcome reset*',
        );
      }
      db.updateGroup(m.chat, { welcomeText: text.toLowerCase() === 'reset' ? '' : text });
      await m.reply('✅ Teks welcome diperbarui.');
    },
  },
  {
    name: 'setgoodbyetext',
    command: ['setgoodbye'],
    category: 'group',
    group: true, admin: true,
    desc: 'Atur teks goodbye (var: @user @grup @jumlah)',
    usage: '.setgoodbye <teks>',
    async run(m, { text, db }) {
      if (!text) {
        return m.reply(
          'Atur teks perpisahan. Variabel: *@user*, *@grup*, *@jumlah*\n\n' +
          'Contoh:\n*.setgoodbye Selamat tinggal @user 👋*\n\nReset: *.setgoodbye reset*',
        );
      }
      db.updateGroup(m.chat, { goodbyeText: text.toLowerCase() === 'reset' ? '' : text });
      await m.reply('✅ Teks goodbye diperbarui.');
    },
  },
  {
    name: 'setbanner',
    command: ['setbanner', 'setbg'],
    category: 'group',
    group: true, admin: true,
    desc: 'Atur banner gambar welcome/goodbye (link)',
    usage: '.setbanner <link gambar>',
    async run(m, { text, db }) {
      if (!text) {
        return m.reply('Kirim link gambar banner.\nContoh: *.setbanner https://i.ibb.co/xxxx/banner.jpg*\nHapus: *.setbanner reset*');
      }
      db.updateGroup(m.chat, { banner: text.toLowerCase() === 'reset' ? '' : text.trim() });
      await m.reply('✅ Banner welcome/goodbye diperbarui.');
    },
  },
  {
    name: 'antilink',
    command: ['antilink'],
    category: 'group',
    group: true, admin: true,
    desc: 'Toggle anti-link protection',
    usage: '.antilink on|off',
    async run(m, { args, db }) {
      const on = (args[0] || '').toLowerCase() === 'on';
      db.updateGroup(m.chat, { antiLink: on });
      await m.reply(`🔗 Anti-link ${on ? 'enabled' : 'disabled'}.`);
    },
  },
  {
    name: 'linkgroup',
    command: ['linkgroup', 'linkgc'],
    category: 'group',
    group: true, admin: true, botAdmin: true,
    desc: 'Get the group invite link',
    async run(m) {
      const code = await global.sock.groupInviteCode(m.chat);
      await m.reply(`🔗 https://chat.whatsapp.com/${code}`);
    },
  },
];
