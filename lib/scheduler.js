/**
 * Auto Sholat scheduler.
 * Every minute, checks each group subscribed to auto-sholat and sends a
 * reminder when the current time (Asia/Jakarta) matches a prayer time.
 * De-duplicates so each prayer is announced only once per day per group.
 */
const config = require('../config');
const logger = require('./logger');
const { db } = require('./database');
const { getSchedule, PRAYERS } = require('./sholat');

let moment;
try { moment = require('moment-timezone'); } catch { moment = null; }

const TZ = 'Asia/Jakarta';

// cache: cityId -> { date: 'YYYY-MM-DD', jadwal: {...} }
const scheduleCache = new Map();
// dedupe: Set of `${groupJid}|${date}|${prayerKey}`
const sentToday = new Set();

function now() {
  if (moment) {
    const m = moment().tz(TZ);
    return { hm: m.format('HH:mm'), date: m.format('YYYY-MM-DD'), pretty: m.format('dddd, DD MMMM YYYY') };
  }
  const d = new Date(new Date().toLocaleString('en-US', { timeZone: TZ }));
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const date = d.toISOString().slice(0, 10);
  return { hm, date, pretty: d.toLocaleDateString('id-ID') };
}

async function getCachedSchedule(cityId, date) {
  const cached = scheduleCache.get(cityId);
  if (cached && cached.date === date) return cached.jadwal;
  const info = await getSchedule(cityId);
  scheduleCache.set(cityId, { date, jadwal: info.jadwal, lokasi: info.lokasi });
  return info.jadwal;
}

async function tick(sock) {
  if (!sock?.user) return;
  const { hm, date, pretty } = now();

  const groups = db.raw.groups.all();
  for (const jid of Object.keys(groups)) {
    const g = groups[jid];
    if (!g.autoSholat || !g.cityId) continue;

    let jadwal;
    try {
      jadwal = await getCachedSchedule(g.cityId, date);
    } catch (e) {
      continue; // skip this city this tick
    }

    for (const prayer of PRAYERS) {
      if (jadwal[prayer.key] !== hm) continue;
      const dedupeKey = `${jid}|${date}|${prayer.key}`;
      if (sentToday.has(dedupeKey)) continue;
      sentToday.add(dedupeKey);

      const text =
        `🕌 *WAKTU SHOLAT ${prayer.label.toUpperCase()}* ${prayer.emoji}\n\n` +
        `📍 ${g.city || g.cityId}\n` +
        `🕐 Pukul ${jadwal[prayer.key]} WIB\n` +
        `🗓️ ${pretty}\n\n` +
        `Telah masuk waktu sholat *${prayer.label}*. Mari tunaikan sholat tepat waktu. 🤲\n\n` +
        `_${config.footer}_`;
      try {
        await sock.sendMessage(jid, { text });
        logger.info(`Auto-sholat (${prayer.label}) sent to ${g.city || jid}`);
      } catch (e) {
        logger.warn(`Auto-sholat send failed for ${jid}: ${e.message}`);
      }
    }
  }
}

function start(getSock) {
  // clear dedupe at midnight WIB
  setInterval(() => {
    const { hm } = now();
    if (hm === '00:00') sentToday.clear();
  }, 60_000);

  // main loop
  setInterval(() => {
    const sock = typeof getSock === 'function' ? getSock() : getSock;
    tick(sock).catch((e) => logger.error('scheduler tick error:', e.message));
  }, 60_000);

  logger.ok('Auto-sholat scheduler started (checks every 60s).');
}

module.exports = { start };
