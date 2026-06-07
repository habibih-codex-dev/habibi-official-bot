/**
 * Owner-only control plugins.
 */
const fs = require('fs');
const path = require('path');
const util = require('util');
const config = require('../../config');
const { toJid, sleep } = require('../../lib/functions');

module.exports = [
  {
    name: 'mode',
    command: ['mode', 'setmode'],
    category: 'owner',
    owner: true,
    desc: 'Switch between public and self mode',
    usage: '.mode public|self',
    async run(m, { args, db }) {
      const mode = (args[0] || '').toLowerCase();
      if (!['public', 'self'].includes(mode)) return m.reply('Usage: *.mode public* or *.mode self*');
      db.raw.settings.set('mode', mode);
      global.__mode = mode;
      await m.reply(`⚙️ Mode set to *${mode.toUpperCase()}*.`);
    },
  },
  {
    name: 'ban',
    command: ['ban'],
    category: 'owner',
    owner: true,
    desc: 'Ban a user from using the bot',
    async run(m, { db, args }) {
      const target = m.mentionedJid?.[0] || m.quoted?.sender || (args[0] && toJid(args[0]));
      if (!target) return m.reply('Mention/reply/number to ban.');
      db.ban(target);
      await m.reply(`🚫 Banned @${target.split('@')[0]}`, { mentions: [target] });
    },
  },
  {
    name: 'unban',
    command: ['unban'],
    category: 'owner',
    owner: true,
    desc: 'Unban a user',
    async run(m, { db, args }) {
      const target = m.mentionedJid?.[0] || m.quoted?.sender || (args[0] && toJid(args[0]));
      if (!target) return m.reply('Mention/reply/number to unban.');
      db.unban(target);
      await m.reply(`✅ Unbanned @${target.split('@')[0]}`, { mentions: [target] });
    },
  },
  {
    name: 'addprem',
    command: ['addprem', 'addpremium'],
    category: 'owner',
    owner: true,
    desc: 'Grant premium to a user',
    usage: '.addprem @user 30',
    async run(m, { db, args }) {
      const target = m.mentionedJid?.[0] || m.quoted?.sender || (args[0] && toJid(args[0]));
      if (!target) return m.reply('Mention/reply/number + days.');
      const days = Number(args.find((a) => !isNaN(a))) || 30;
      db.addPremium(target, days);
      await m.reply(`💎 @${target.split('@')[0]} is now premium for ${days} days.`, { mentions: [target] });
    },
  },
  {
    name: 'broadcast',
    command: ['broadcast', 'bc'],
    category: 'owner',
    owner: true,
    desc: 'Broadcast a message to all chats/groups',
    usage: '.bc <message>',
    async run(m, { text, db }) {
      if (!text) return m.reply('What should I broadcast?');
      const groups = Object.keys(db.raw.groups.all());
      const chats = [...new Set([...groups])];
      await m.reply(`📢 Broadcasting to ${chats.length} chats...`);
      let ok = 0;
      for (const jid of chats) {
        try {
          await global.sock.sendMessage(jid, { text: `📢 *BROADCAST*\n\n${text}\n\n_${config.footer}_` });
          ok++;
          await sleep(800);
        } catch {}
      }
      await m.reply(`✅ Broadcast sent to ${ok}/${chats.length} chats.`);
    },
  },
  {
    name: 'backup',
    command: ['backup', 'backupdb'],
    category: 'owner',
    owner: true,
    desc: 'Backup the JSON database',
    async run(m, { db }) {
      db.flushAll();
      const dbDir = path.join(__dirname, '..', '..', 'database');
      const files = fs.readdirSync(dbDir).filter((f) => f.endsWith('.json'));
      const bundle = {};
      for (const f of files) bundle[f] = JSON.parse(fs.readFileSync(path.join(dbDir, f), 'utf-8'));
      const out = path.join(__dirname, '..', '..', 'tmp');
      if (!fs.existsSync(out)) fs.mkdirSync(out, { recursive: true });
      const file = path.join(out, `backup_${Date.now()}.json`);
      fs.writeFileSync(file, JSON.stringify(bundle, null, 2));
      await m.replyMedia({
        document: fs.readFileSync(file),
        fileName: path.basename(file),
        mimetype: 'application/json',
      });
      try { fs.unlinkSync(file); } catch {}
    },
  },
  {
    name: 'restart',
    command: ['restart'],
    category: 'owner',
    owner: true,
    desc: 'Restart the bot (requires pm2/forever)',
    async run(m) {
      await m.reply('♻️ Restarting...');
      process.exit(0); // process manager will respawn
    },
  },
  {
    name: 'eval',
    command: ['eval', '>'],
    category: 'owner',
    owner: true,
    hidden: true,
    desc: 'Evaluate JS (owner only)',
    async run(m, ctx) {
      const code = ctx.text;
      try {
        let result = await eval(`(async () => { ${code.includes('return') ? code : 'return ' + code} })()`);
        if (typeof result !== 'string') result = util.inspect(result, { depth: 1 });
        await m.reply(`✅\n${result}`.slice(0, 4000));
      } catch (e) {
        await m.reply(`❌ ${e.message}`);
      }
    },
  },
];
