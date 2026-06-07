/**
 * Main menu — modern, premium look.
 * Auto-builds categories from loaded plugins, plus button & list variants.
 */
const os = require('os');
const config = require('../../config');
const { runtime, formatSize } = require('../../lib/functions');
const { sendButtons, sendList } = require('../../lib/ui');

const CATEGORY_TITLES = {
  main: '🏠 MAIN',
  downloader: '📥 DOWNLOADER',
  ai: '🤖 AI',
  islami: '🕌 ISLAMI',
  sticker: '🎨 STICKER',
  converter: '🔄 CONVERTER',
  search: '🔎 SEARCH',
  group: '👥 GROUP',
  owner: '👑 OWNER',
  panel: '🦅 PTERODACTYL',
  vps: '🖥️ VPS',
  tools: '🛠️ TOOLS',
  store: '🛒 STORE',
  misc: '📦 MISC',
};

/** Header media for the menu (image or video) based on config. */
function menuMedia() {
  const mm = config.menu || {};
  if (mm.type === 'video' && mm.video) return { video: { url: mm.video } };
  return { image: { url: mm.image || config.thumbnail } };
}
function menuMediaUrl() {
  const mm = config.menu || {};
  return mm.type === 'video' && mm.video ? mm.video : (mm.image || config.thumbnail);
}

function header(m) {
  const used = process.memoryUsage().rss;
  const total = os.totalmem();
  return (
`╭━━━〔 *${config.botName}* 〕━━━╮
┃ 👤 User   : ${m.pushName || 'there'}
┃ 👑 Owner  : ${config.ownerName}
┃ ⚙️ Mode   : ${(global.__mode || config.mode).toUpperCase()}
┃ 🔣 Prefix : ${config.prefix.join(' ')}
┃ ⏱️ Runtime: ${runtime()}
┃ 💾 Memory : ${formatSize(used)} / ${formatSize(total)}
┃ 📡 Library: @whiskeysockets/baileys
╰━━━━━━━━━━━━━━━━━━━━╯`
  );
}

function buildTextMenu(m, plugins) {
  const prefix = config.prefix[0] || '.';
  const grouped = plugins.byCategory();
  let body = `${header(m)}\n`;

  const order = Object.keys(CATEGORY_TITLES);
  const cats = [...new Set([...order, ...Object.keys(grouped)])].filter((c) => grouped[c]);

  for (const cat of cats) {
    const items = grouped[cat].filter((p) => !p.hidden);
    if (!items.length) continue;
    body += `\n╭───「 ${CATEGORY_TITLES[cat] || cat.toUpperCase()} 」\n`;
    const seen = new Set();
    for (const p of items) {
      const trig = Array.isArray(p.command) ? p.command[0] : p.command;
      if (seen.has(trig)) continue;
      seen.add(trig);
      const tags = [
        p.owner && '👑', p.premium && '💎', p.group && '👥', p.admin && '🛡️',
      ].filter(Boolean).join('');
      body += `│ ◦ ${prefix}${trig}${tags ? ` ${tags}` : ''}\n`;
    }
    body += `╰────────────────\n`;
  }
  body += `\n${config.footer}`;
  return body;
}

module.exports = [
  {
    name: 'menu',
    command: ['menu', 'help', 'allmenu'],
    category: 'main',
    desc: 'Show the full command menu',
    usage: '.menu',
    async run(m, { plugins }) {
      const body = buildTextMenu(m, plugins);
      const media = menuMedia();
      try {
        await m.replyMedia({ ...media, caption: body });
      } catch {
        await m.reply(body);
      }
    },
  },
  {
    name: 'menubtn',
    command: ['menubtn', 'btnmenu'],
    category: 'main',
    desc: 'Menu with quick buttons',
    usage: '.menubtn',
    async run(m) {
      const p = config.prefix[0] || '.';
      const media = config.menu?.type === 'video' && config.menu.video
        ? { video: config.menu.video }
        : { image: menuMediaUrl() };
      await sendButtons(
        global.sock,
        m.chat,
        {
          text: `${header(m)}\n\nPilih kategori di bawah ini 👇`,
          footer: config.footer,
          ...media,
          buttons: [
            { id: `${p}listmenu`, text: '📜 List Menu' },
            { id: `${p}jadwalsholat`, text: '🕌 Jadwal Sholat' },
            { id: `${p}tools`, text: '🛠️ Tools' },
            { id: `${p}store`, text: '🛒 Store' },
            { type: 'url', text: '👑 Owner', url: `https://wa.me/${config.ownerNumber[0]}` },
          ],
        },
        m,
      );
    },
  },
  {
    name: 'listmenu',
    command: ['listmenu'],
    category: 'main',
    desc: 'Menu as a selectable list',
    usage: '.listmenu',
    async run(m, { plugins }) {
      const prefix = config.prefix[0] || '.';
      const grouped = plugins.byCategory();
      const sections = Object.keys(grouped).map((cat) => ({
        title: CATEGORY_TITLES[cat] || cat.toUpperCase(),
        rows: [...new Map(grouped[cat].map((p) => {
          const t = Array.isArray(p.command) ? p.command[0] : p.command;
          return [t, { title: `${prefix}${t}`, description: p.desc || '', rowId: `${prefix}${t}` }];
        })).values()],
      }));
      await sendList(global.sock, m.chat, {
        text: `${config.botName} command list`,
        footer: config.footer,
        title: '📜 Command List',
        buttonText: 'Open Menu',
        sections,
      }, m);
    },
  },
];
