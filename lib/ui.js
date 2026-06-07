/**
 * UI helpers for buttons & list menus — NATIVE FLOW (interactiveMessage).
 *
 * Modern WhatsApp button support uses `interactiveMessage` + `nativeFlowMessage`
 * sent via relayMessage. This renders quick-reply buttons, CTA URL buttons,
 * copy buttons, and single-select lists, and supports an image/video header.
 *
 * Every helper falls back to a clean plain-text message if anything throws
 * (e.g. old Baileys, upload failure), so menus are never lost.
 */
const {
  proto,
  generateWAMessageFromContent,
  prepareWAMessageMedia,
} = require('@whiskeysockets/baileys');

/**
 * Build an InteractiveMessage header with an optional image/video attachment.
 */
async function buildHeader(sock, { title = '', image, video }) {
  if (image) {
    const media = await prepareWAMessageMedia(
      { image: typeof image === 'string' ? { url: image } : image },
      { upload: sock.waUploadToServer },
    );
    return proto.Message.InteractiveMessage.Header.fromObject({
      title,
      hasMediaAttachment: true,
      ...media,
    });
  }
  if (video) {
    const media = await prepareWAMessageMedia(
      { video: typeof video === 'string' ? { url: video } : video },
      { upload: sock.waUploadToServer },
    );
    return proto.Message.InteractiveMessage.Header.fromObject({
      title,
      hasMediaAttachment: true,
      ...media,
    });
  }
  return proto.Message.InteractiveMessage.Header.fromObject({ title, hasMediaAttachment: false });
}

/**
 * Map our simple button objects to native-flow buttons.
 * Supported types:
 *   { type:'reply', text, id }
 *   { type:'url',   text, url }
 *   { type:'copy',  text, copy }
 *   { type:'call',  text, phone }
 */
function mapButtons(buttons = []) {
  return buttons.map((b, i) => {
    if (b.type === 'url') {
      return {
        name: 'cta_url',
        buttonParamsJson: JSON.stringify({ display_text: b.text, url: b.url, merchant_url: b.url }),
      };
    }
    if (b.type === 'copy') {
      return {
        name: 'cta_copy',
        buttonParamsJson: JSON.stringify({ display_text: b.text, copy_code: b.copy || b.text }),
      };
    }
    if (b.type === 'call') {
      return {
        name: 'cta_call',
        buttonParamsJson: JSON.stringify({ display_text: b.text, phone_number: b.phone }),
      };
    }
    return {
      name: 'quick_reply',
      buttonParamsJson: JSON.stringify({ display_text: b.text, id: b.id || `btn_${i}` }),
    };
  });
}

/**
 * Low-level: send a native-flow interactive message.
 */
async function sendInteractive(sock, jid, { text, footer, title, image, video, nativeButtons }, quoted) {
  const header = await buildHeader(sock, { title: title || '', image, video });
  const msg = generateWAMessageFromContent(
    jid,
    {
      viewOnceMessage: {
        message: {
          interactiveMessage: proto.Message.InteractiveMessage.fromObject({
            body: proto.Message.InteractiveMessage.Body.fromObject({ text: text || '' }),
            footer: proto.Message.InteractiveMessage.Footer.fromObject({ text: footer || '' }),
            header,
            nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.fromObject({
              buttons: nativeButtons,
            }),
          }),
        },
      },
    },
    { quoted, userJid: sock.user?.id },
  );
  await sock.relayMessage(jid, msg.message, { messageId: msg.key.id });
  return msg;
}

/**
 * Quick-reply (and/or URL) buttons.
 * buttons = [{ id, text }]  or  [{ type:'url', text, url }]
 */
async function sendButtons(sock, jid, { text, footer, image, video, buttons = [] }, quoted) {
  try {
    return await sendInteractive(sock, jid, {
      text,
      footer,
      image,
      video,
      nativeButtons: mapButtons(buttons),
    }, quoted);
  } catch (e) {
    const fallback =
      `${text}\n\n` +
      buttons.map((b, i) => `${i + 1}. ${b.text}`).join('\n') +
      `\n\n${footer || ''}`;
    const media = image ? { image: typeof image === 'string' ? { url: image } : image, caption: fallback }
      : video ? { video: typeof video === 'string' ? { url: video } : video, caption: fallback }
      : { text: fallback };
    return sock.sendMessage(jid, media, { quoted });
  }
}

/**
 * Single-select list menu rendered as a native-flow `single_select` button.
 * sections = [{ title, rows: [{ title, description, rowId }] }]
 */
async function sendList(sock, jid, { text, footer, title, buttonText, image, video, sections = [] }, quoted) {
  const nativeButtons = [
    {
      name: 'single_select',
      buttonParamsJson: JSON.stringify({
        title: buttonText || 'Open Menu',
        sections: sections.map((s) => ({
          title: s.title,
          rows: s.rows.map((r) => ({
            header: r.header || '',
            title: r.title,
            description: r.description || '',
            id: r.rowId || r.id || r.title,
          })),
        })),
      }),
    },
  ];

  try {
    return await sendInteractive(sock, jid, { text, footer, title, image, video, nativeButtons }, quoted);
  } catch (e) {
    let fallback = `${title ? `*${title}*\n` : ''}${text}\n`;
    for (const s of sections) {
      fallback += `\n*${s.title}*\n`;
      for (const r of s.rows) fallback += `• ${r.title}${r.description ? ` — ${r.description}` : ''}\n`;
    }
    fallback += `\n${footer || ''}`;
    return sock.sendMessage(jid, { text: fallback }, { quoted });
  }
}

module.exports = { sendButtons, sendList, sendInteractive, mapButtons };
