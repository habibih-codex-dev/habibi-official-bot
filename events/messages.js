/**
 * Central message handler.
 * - Serializes the message
 * - Applies prefix detection, anti-spam, mode (public/self), bans
 * - Resolves & runs the matching plugin with permission checks
 */
const config = require('../config');
const logger = require('../lib/logger');
const plugins = require('../lib/loader');
const antispam = require('../lib/antispam');
const { db } = require('../lib/database');
const { serialize } = require('../lib/serialize');

function getPrefix(body) {
  const prefixes = Array.isArray(config.prefix) ? config.prefix : [config.prefix];
  if (prefixes.length === 0 || prefixes.includes('')) {
    // no-prefix mode: still accept the listed symbol prefixes if present
    const found = ['.', '#', '!', '/'].find((p) => body.startsWith(p));
    return found || '';
  }
  return prefixes.find((p) => body.startsWith(p)) ?? null;
}

function isOwner(jid) {
  const num = jid.split('@')[0].split(':')[0];
  return config.ownerNumber.includes(num);
}

async function isGroupAdmin(sock, chat, sender) {
  try {
    const meta = await sock.groupMetadata(chat);
    const p = meta.participants.find((x) => x.id === sender);
    return p?.admin === 'admin' || p?.admin === 'superadmin';
  } catch {
    return false;
  }
}

async function isBotAdmin(sock, chat) {
  try {
    const meta = await sock.groupMetadata(chat);
    const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';
    const p = meta.participants.find((x) => x.id.startsWith(sock.user.id.split(':')[0]) || x.id === botJid);
    return p?.admin === 'admin' || p?.admin === 'superadmin';
  } catch {
    return false;
  }
}

async function handleMessages(sock, { messages }) {
  const raw = messages?.[0];
  if (!raw || !raw.message) return;
  if (raw.key && raw.key.remoteJid === 'status@broadcast') return;

  let m;
  try {
    m = await serialize(sock, raw);
  } catch (e) {
    return logger.error('Serialize error:', e.message);
  }
  if (!m || !m.message) return;

  // ignore own bot echoes unless selfReply
  if (m.fromMe && !config.selfReply) return;

  if (config.autoRead) { try { await sock.readMessages([m.key]); } catch {} }

  const owner = isOwner(m.sender);
  const body = String(m.body || '');

  // register user / update db
  db.initUser(m.sender);
  db.updateUser(m.sender, { lastSeen: Date.now(), name: m.pushName || db.getUser(m.sender).name });
  if (m.isGroup) db.initGroup(m.chat);

  // banned users (owner is immune)
  if (!owner && db.isBanned(m.sender)) return;

  // ===== mode: self =====
  const mode = db.raw.settings.get('mode') || config.mode;
  if (mode === 'self' && !owner) return;

  // ===== prefix detection =====
  const prefix = getPrefix(body);
  if (prefix === null) return; // not a command
  const withoutPrefix = prefix ? body.slice(prefix.length) : body;
  const [cmdName, ...args] = withoutPrefix.trim().split(/\s+/);
  if (!cmdName) return;

  const command = cmdName.toLowerCase();
  const plugin = plugins.get(command);
  if (!plugin) return;

  const text = args.join(' ');

  // ===== anti-spam (owner immune) =====
  if (!owner) {
    const spam = antispam.check(m.sender);
    if (!spam.allowed) {
      if (spam.justMuted) await m.reply(`${config.messages.spam}\nMuted for ${spam.remaining}s.`);
      return;
    }
  }

  // ===== permission gates =====
  if (plugin.owner && !owner) return m.reply(config.messages.owner);
  if (plugin.group && !m.isGroup) return m.reply(config.messages.group);
  if (plugin.private && m.isGroup) return m.reply(config.messages.private);

  if (plugin.premium && !owner && !db.isPremium(m.sender))
    return m.reply('💎 This is a *Premium* feature. Contact the owner to upgrade.');

  if (plugin.register && !owner && !db.getUser(m.sender).registered)
    return m.reply('📝 Please register first using *.register name.age*');

  let admin = false;
  let botAdmin = false;
  if (m.isGroup && (plugin.admin || plugin.botAdmin)) {
    admin = await isGroupAdmin(sock, m.chat, m.sender);
    botAdmin = await isBotAdmin(sock, m.chat);
    if (plugin.admin && !admin && !owner) return m.reply(config.messages.admin);
    if (plugin.botAdmin && !botAdmin) return m.reply(config.messages.botAdmin);
  }

  // ===== limit system (premium & owner exempt) =====
  if (plugin.limit && !owner && !db.isPremium(m.sender)) {
    const u = db.getUser(m.sender);
    if ((u.limit || 0) < plugin.limit) {
      return m.reply('⚠️ Your daily limit is exhausted. Limit resets daily or upgrade to premium.');
    }
    db.updateUser(m.sender, { limit: u.limit - plugin.limit });
  }

  // ===== execute =====
  if (config.autoTyping) { try { await sock.sendPresenceUpdate('composing', m.chat); } catch {} }

  logger.cmd(`${command}`, `from ${m.pushName || m.sender}${m.isGroup ? ' (group)' : ''}`);

  try {
    await plugin.run(m, {
      sock,
      args,
      text,
      command,
      prefix,
      db,
      config,
      plugins,
      owner,
      admin,
      botAdmin,
      isOwner,
    });
  } catch (e) {
    logger.error(`Plugin "${command}" crashed:`, e);
    try { await m.reply(`${config.messages.error}\n\n_${e.message}_`); } catch {}
  }
}

module.exports = { handleMessages, isOwner };
