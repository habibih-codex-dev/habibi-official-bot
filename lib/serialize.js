/**
 * Serialize a raw Baileys message into a developer-friendly object,
 * and attach convenient reply/send helpers onto the socket.
 */
const { proto, getContentType, jidNormalizedUser, downloadMediaMessage } = require('@whiskeysockets/baileys');

function parseNativeFlowResponse(msg) {
  const paramsJson =
    msg?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson;
  if (!paramsJson) return '';
  try {
    const obj = JSON.parse(paramsJson);
    return obj.id || obj.selectedId || obj.selected_id || '';
  } catch {
    return '';
  }
}

function getText(msg) {
  if (!msg) return '';
  return (
    msg.conversation ||
    msg.extendedTextMessage?.text ||
    msg.imageMessage?.caption ||
    msg.videoMessage?.caption ||
    msg.documentMessage?.caption ||
    msg.buttonsResponseMessage?.selectedButtonId ||
    msg.listResponseMessage?.singleSelectReply?.selectedRowId ||
    msg.templateButtonReplyMessage?.selectedId ||
    parseNativeFlowResponse(msg) ||
    ''
  );
}

async function serialize(sock, m, store) {
  if (!m) return m;
  const M = proto.WebMessageInfo;

  if (m.key) {
    m.id = m.key.id;
    m.isBaileys = m.id?.startsWith('BAE5') || m.id?.length === 16;
    m.chat = m.key.remoteJid;
    m.fromMe = m.key.fromMe;
    m.isGroup = m.chat?.endsWith('@g.us');
    m.sender = jidNormalizedUser(
      m.fromMe ? (sock.user?.id) : (m.key.participant || m.key.remoteJid)
    );
    m.participant = m.isGroup ? jidNormalizedUser(m.key.participant || m.sender) : m.sender;
  }

  if (m.message) {
    m.type = getContentType(m.message);
    m.msg = m.type === 'viewOnceMessageV2'
      ? m.message[m.type].message[getContentType(m.message[m.type].message)]
      : m.message[m.type];

    m.body = getText(m.message) || getText(m.msg) || '';
    m.text = m.body;

    // quoted / context
    const ctx = m.msg?.contextInfo;
    m.mentionedJid = ctx?.mentionedJid || [];
    if (ctx?.quotedMessage) {
      const qm = ctx.quotedMessage;
      const qType = getContentType(qm);
      m.quoted = {
        key: {
          remoteJid: ctx.remoteJid || m.chat,
          fromMe: jidNormalizedUser(ctx.participant) === jidNormalizedUser(sock.user?.id),
          id: ctx.stanzaId,
          participant: jidNormalizedUser(ctx.participant),
        },
        type: qType,
        message: qm,
        sender: jidNormalizedUser(ctx.participant),
        text: getText(qm[qType]) || getText(qm) || '',
        download: () => downloadMediaMessage({ key: m.quoted.key, message: qm }, 'buffer', {}),
      };
    }
  }

  // media downloader for the message itself
  m.download = () => downloadMediaMessage(m, 'buffer', {});

  // ===== Helpers =====
  m.reply = (text, options = {}) =>
    sock.sendMessage(m.chat, { text: String(text), ...options }, { quoted: m });

  m.replyMedia = (content, options = {}) =>
    sock.sendMessage(m.chat, { ...content, ...options }, { quoted: m });

  m.react = (emoji) =>
    sock.sendMessage(m.chat, { react: { text: emoji, key: m.key } });

  m.send = (jid, content, options = {}) =>
    sock.sendMessage(jid, content, options);

  return m;
}

module.exports = { serialize, getText };
