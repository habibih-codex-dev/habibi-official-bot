/**
 * VPS menu — run whitelisted shell commands & report server stats (owner only).
 * SECURITY: arbitrary shell execution is powerful. Only the owner can use it.
 */
const os = require('os');
const { exec } = require('child_process');
const { formatSize, formatUptime } = require('../../lib/functions');

function sh(cmd) {
  return new Promise((resolve) => {
    exec(cmd, { timeout: 30_000, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
      resolve(err ? (stderr || err.message) : (stdout || '(no output)'));
    });
  });
}

module.exports = [
  {
    name: 'vpsmenu',
    command: ['vpsmenu', 'vps'],
    category: 'vps',
    owner: true,
    desc: 'VPS control menu',
    async run(m) {
      const p = require('../../config').prefix[0] || '.';
      await m.reply(
        `🖥️ *VPS MENU*\n\n` +
        `• ${p}stats — server resources\n` +
        `• ${p}exec <cmd> — run a shell command\n` +
        `• ${p}neofetch — system info\n` +
        `• ${p}reboot — reboot the VPS`,
      );
    },
  },
  {
    name: 'stats',
    command: ['stats', 'serverstats'],
    category: 'vps',
    owner: true,
    desc: 'Show VPS resource usage',
    async run(m) {
      const cpus = os.cpus();
      const load = os.loadavg().map((n) => n.toFixed(2)).join(' ');
      const usedMem = os.totalmem() - os.freemem();
      await m.reply(
        `🖥️ *VPS STATS*\n\n` +
        `🧠 CPU: ${cpus[0].model.trim()} (${cpus.length} cores)\n` +
        `📈 Load avg: ${load}\n` +
        `💾 RAM: ${formatSize(usedMem)} / ${formatSize(os.totalmem())}\n` +
        `⏱️ Uptime: ${formatUptime(os.uptime())}\n` +
        `🐧 OS: ${os.type()} ${os.release()} (${os.arch()})\n` +
        `🏠 Host: ${os.hostname()}`,
      );
    },
  },
  {
    name: 'exec',
    command: ['exec', '$'],
    category: 'vps',
    owner: true,
    hidden: true,
    desc: 'Execute a shell command on the VPS',
    usage: '.exec <command>',
    async run(m, { text }) {
      if (!text) return m.reply('Usage: *.exec <command>*');
      await m.react('⏳');
      const out = await sh(text);
      await m.reply('```\n' + String(out).slice(0, 4000) + '\n```');
    },
  },
  {
    name: 'neofetch',
    command: ['neofetch'],
    category: 'vps',
    owner: true,
    desc: 'System information',
    async run(m) {
      const out = await sh('command -v neofetch >/dev/null && neofetch --stdout || uname -a');
      await m.reply('```\n' + String(out).slice(0, 3500) + '\n```');
    },
  },
  {
    name: 'reboot',
    command: ['reboot'],
    category: 'vps',
    owner: true,
    desc: 'Reboot the VPS',
    async run(m) {
      await m.reply('♻️ Rebooting VPS...');
      await sh('sudo reboot');
    },
  },
];
