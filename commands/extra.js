/**
 * Extra commands live here. The loader scans BOTH /plugins and /commands,
 * so you can drop quick one-off commands in this folder using the same
 * plugin contract documented in /lib/loader.js.
 */
const config = require('../config');
const { runtime, formatSize } = require('../lib/functions');
const os = require('os');

module.exports = [
  {
    name: 'runtime',
    command: ['runtime', 'uptime'],
    category: 'main',
    desc: 'How long the bot has been running',
    async run(m) {
      await m.reply(`⏱️ Uptime: *${runtime()}*\n💾 RAM: ${formatSize(process.memoryUsage().rss)}`);
    },
  },
  {
    name: 'infobot',
    command: ['infobot', 'botinfo', 'status'],
    category: 'main',
    desc: 'Bot status & environment',
    async run(m, { plugins }) {
      await m.reply(
        `🤖 *${config.botName}*\n\n` +
        `👑 Owner: ${config.ownerName}\n` +
        `📦 Commands: ${plugins.commands.size}\n` +
        `🧩 Plugins: ${plugins.list().length}\n` +
        `⚙️ Mode: ${(global.__mode || config.mode).toUpperCase()}\n` +
        `⏱️ Uptime: ${runtime()}\n` +
        `🟢 Node: ${process.version}\n` +
        `🐧 OS: ${os.platform()} ${os.arch()}`,
      );
    },
  },
];
