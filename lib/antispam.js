/**
 * In-memory anti-spam / rate limiter per sender.
 */
const config = require('../config');

const buckets = new Map(); // jid -> { hits: number[], mutedUntil: number }

function check(jid) {
  if (!config.antiSpam?.enabled) return { allowed: true };
  const now = Date.now();
  const { maxCommands, interval, cooldown } = config.antiSpam;

  let b = buckets.get(jid);
  if (!b) { b = { hits: [], mutedUntil: 0 }; buckets.set(jid, b); }

  if (b.mutedUntil > now) {
    return { allowed: false, muted: true, remaining: Math.ceil((b.mutedUntil - now) / 1000) };
  }

  // drop old hits outside the window
  b.hits = b.hits.filter((t) => now - t < interval);
  b.hits.push(now);

  if (b.hits.length > maxCommands) {
    b.mutedUntil = now + cooldown;
    b.hits = [];
    return { allowed: false, justMuted: true, remaining: Math.ceil(cooldown / 1000) };
  }
  return { allowed: true };
}

// cleanup occasionally
setInterval(() => {
  const now = Date.now();
  for (const [jid, b] of buckets) {
    if (b.mutedUntil < now && b.hits.length === 0) buckets.delete(jid);
  }
}, 60_000);

module.exports = { check };
