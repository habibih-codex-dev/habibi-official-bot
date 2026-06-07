/**
 * Group participant events: designed welcome / goodbye cards (image via the
 * REST API generator) with graceful text fallback, plus anti-link.
 */
const axios = require('axios');
const config = require('../config');
const logger = require('../lib/logger');
const { db } = require('../lib/database');

const DEFAULT_AVATAR = 'https://i.ibb.co/3yQ2Vfk/default-avatar.png';

/** Fill template variables in welcome/goodbye text. */
function renderTemplate(tpl, { user, group, count }) {
  return String(tpl)
    .replace(/@user/gi, `@${user.split('@')[0]}`)
    .replace(/@grup|@group/gi, group)
    .replace(/@jumlah|@count|@member/gi, count);
}

/** Get a member's profile picture URL, or a default. */
async function avatarOf(sock, jid) {
  try {
    return await sock.profilePictureUrl(jid, 'image');
  } catch {
    return DEFAULT_AVATAR;
  }
}

/**
 * Build the welcome/goodbye image by calling our own REST API generator.
 * Returns a Buffer, or null on failure / when API not configured.
 */
async function buildCard(type, { avatar, name, group, members, bg }) {
  const base = config.apikey.customApiBase;
  if (!base) return null;
  try {
    const res = await axios.get(`${base.replace(/\/$/, '')}/image/${type}`, {
      params: { avatar, name, group, members, bg, title: type === 'welcome' ? 'WELCOME' : 'GOODBYE' },
      responseType: 'arraybuffer',
      timeout: 20_000,
      headers: {
        'User-Agent': 'Habibi-Official-Bot',
        ...(config.apikey.customApiKey ? { 'x-api-key': config.apikey.customApiKey } : {}),
      },
    });
    return Buffer.from(res.data);
  } catch (e) {
    logger.warn(`welcome-card API failed (${type}): ${e.message}`);
    return null;
  }
}

async function handleGroupParticipants(sock, update) {
  try {
    const { id, participants, action } = update;
    const group = db.getGroup(id);
    const isWelcome = action === 'add';
    const isLeave = action === 'remove';

    if (isWelcome && !group.welcome) return;
    if (isLeave && group.goodbye === false) return; // goodbye on by default unless disabled

    const meta = await sock.groupMetadata(id).catch(() => null);
    const subject = meta?.subject || 'grup ini';
    const count = meta?.participants?.length || 0;

    const defaultWelcome = `Selamat datang @user di *@grup*! 👋\nKamu adalah member ke-@jumlah.\nSemoga betah ya 🎉`;
    const defaultGoodbye = `Selamat tinggal @user 👋\nSemoga sukses selalu. Sekarang grup tersisa @jumlah member.`;

    for (const jid of participants) {
      const name = `+${jid.split('@')[0]}`;
      const tpl = isWelcome
        ? (group.welcomeText || defaultWelcome)
        : (group.goodbyeText || defaultGoodbye);
      const caption = renderTemplate(tpl, { user: jid, group: subject, count });

      const avatar = await avatarOf(sock, jid);
      const img = await buildCard(isWelcome ? 'welcome' : 'goodbye', {
        avatar,
        name,
        group: subject,
        members: count,
        bg: group.banner || '',
      });

      if (img) {
        await sock.sendMessage(id, { image: img, caption, mentions: [jid] });
      } else {
        // fallback: plain text (still mentions the user)
        await sock.sendMessage(id, { text: caption, mentions: [jid] });
      }
    }
  } catch (e) {
    logger.error('group event error:', e.message);
  }
}

/** Anti-link check used inside the message pipeline. */
async function antiLink(sock, m) {
  if (!m.isGroup) return false;
  const group = db.getGroup(m.chat);
  if (!group.antiLink) return false;
  if (/chat\.whatsapp\.com\/[A-Za-z0-9]+/i.test(m.body || '')) {
    try {
      await sock.sendMessage(m.chat, { delete: m.key });
      await sock.sendMessage(m.chat, {
        text: `🚫 @${m.sender.split('@')[0]} link grup tidak diperbolehkan di sini.`,
        mentions: [m.sender],
      });
    } catch {}
    return true;
  }
  return false;
}

module.exports = { handleGroupParticipants, antiLink };
