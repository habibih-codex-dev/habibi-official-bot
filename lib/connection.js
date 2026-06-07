/**
 * Baileys connection manager.
 * - Pairing code OR QR login
 * - Auto reconnect with backoff
 * - Wires up event handlers
 */
const path = require('path');
const readline = require('readline');
const pino = require('pino');
const { Boom } = require('@hapi/boom');
const {
  default: makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  DisconnectReason,
  Browsers,
} = require('@whiskeysockets/baileys');

const NodeCache = require('node-cache');
const config = require('../config');
const logger = require('./logger');
const { normalizeNumber } = require('./functions');

const question = (text) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(text, (ans) => { rl.close(); resolve(ans); }));
};

let reconnectAttempts = 0;

async function startSock(onReady) {
  const sessionPath = path.join(__dirname, '..', 'session', config.sessionName);
  const { state, saveCreds } = await useMultiFileAuthState(sessionPath);
  const { version, isLatest } = await fetchLatestBaileysVersion();
  logger.info(`Using Baileys v${version.join('.')} (latest: ${isLatest})`);

  const msgRetryCache = new NodeCache();
  const usePairing = config.usePairingCode && !state.creds.registered;

  const sock = makeWASocket({
    version,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: !usePairing,
    browser: Browsers.macOS('Safari'),
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' })),
    },
    msgRetryCounterCache: msgRetryCache,
    generateHighQualityLinkPreview: true,
    markOnlineOnConnect: false,
    syncFullHistory: false,
    getMessage: async () => ({ conversation: config.botName }),
  });

  // ===== Pairing code login =====
  if (usePairing) {
    let number = config.pairingNumber;
    if (!number) number = await question('📲 Enter your WhatsApp number (e.g. 6285181576338): ');
    number = normalizeNumber(number);
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode(number);
        const pretty = code?.match(/.{1,4}/g)?.join('-') || code;
        logger.banner(`PAIRING CODE: ${pretty}`);
        logger.info('Open WhatsApp > Linked Devices > Link a device > Enter code');
      } catch (e) {
        logger.error('Failed to request pairing code:', e.message);
      }
    }, 3000);
  }

  sock.ev.on('creds.update', saveCreds);

  // ===== Wire feature event handlers (rebound on every (re)connect) =====
  try {
    const { handleMessages } = require('../events/messages');
    const { handleGroupParticipants } = require('../events/group');
    sock.ev.on('messages.upsert', (ev) => handleMessages(sock, ev));
    sock.ev.on('group-participants.update', (ev) => handleGroupParticipants(sock, ev));
    global.sock = sock;
  } catch (e) {
    logger.error('Failed to wire event handlers:', e.message);
  }

  // ===== Connection lifecycle =====
  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr && !usePairing) logger.info('Scan the QR code above to log in.');

    if (connection === 'connecting') logger.info('Connecting to WhatsApp...');

    if (connection === 'open') {
      reconnectAttempts = 0;
      logger.ok(`Connected as ${sock.user?.id?.split(':')[0]}`);
      if (typeof onReady === 'function') onReady(sock);
    }

    if (connection === 'close') {
      const code = new Boom(lastDisconnect?.error)?.output?.statusCode;
      const reason = Object.entries(DisconnectReason).find(([, v]) => v === code)?.[0] || code;
      logger.warn(`Connection closed. Reason: ${reason}`);

      if (code === DisconnectReason.loggedOut) {
        logger.error('Logged out. Delete the /session folder and pair again.');
        return;
      }
      if (config.autoReconnect) {
        reconnectAttempts++;
        const delay = Math.min(30_000, 2_000 * reconnectAttempts);
        logger.info(`Reconnecting in ${delay / 1000}s (attempt ${reconnectAttempts})...`);
        setTimeout(() => startSock(onReady), delay);
      }
    }
  });

  return { sock, saveCreds };
}

module.exports = { startSock };
