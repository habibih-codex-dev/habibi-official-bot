/**
 * ============================================================
 *  HABIBI OFFICIAL — Premium WhatsApp Bot
 *  Entry point
 * ============================================================
 */
const config = require('./config');
const logger = require('./lib/logger');
const plugins = require('./lib/loader');
const { db } = require('./lib/database');
const { startSock } = require('./lib/connection');
const scheduler = require('./lib/scheduler');

// ===== Anti-crash: never let an unhandled error kill the process =====
process.on('uncaughtException', (err) => logger.error('uncaughtException:', err?.message || err));
process.on('unhandledRejection', (err) => logger.error('unhandledRejection:', err?.message || err));
process.on('SIGINT', () => { logger.warn('Shutting down, flushing database...'); db.flushAll(); process.exit(0); });
process.on('SIGTERM', () => { db.flushAll(); process.exit(0); });

// ===== Daily limit reset (every 24h) =====
function scheduleDailyReset() {
  setInterval(() => {
    const users = db.raw.users.all();
    for (const jid of Object.keys(users)) {
      if (!users[jid].premium) users[jid].limit = 25;
    }
    db.raw.users.save();
    logger.info('Daily limits have been reset.');
  }, 24 * 60 * 60 * 1000);
}

async function main() {
  logger.banner(`${config.botName} • Owner: ${config.ownerName}`);
  plugins.loadAll();
  scheduleDailyReset();

  // Auto-sholat reminder scheduler (reads global.sock each tick).
  scheduler.start(() => global.sock);

  // Event handlers are wired inside startSock (rebound on every reconnect).
  await startSock(() => logger.ok('Bot is ready to receive messages.'));
}

main().catch((e) => logger.error('Fatal startup error:', e));
