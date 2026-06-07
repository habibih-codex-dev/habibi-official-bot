/**
 * Simple, robust JSON database with auto-save and in-memory caching.
 * Each "collection" is a single JSON file under /database.
 */
const fs = require('fs');
const path = require('path');

const DB_DIR = path.join(__dirname, '..', 'database');

if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });

class JsonDB {
  constructor(name, initial = {}) {
    this.name = name;
    this.file = path.join(DB_DIR, `${name}.json`);
    this.data = initial;
    this._dirty = false;
    this._load();
    // periodic flush
    setInterval(() => this.flush(), 5_000);
  }

  _load() {
    try {
      if (fs.existsSync(this.file)) {
        const raw = fs.readFileSync(this.file, 'utf-8');
        this.data = raw ? JSON.parse(raw) : this.data;
      } else {
        this._save();
      }
    } catch (e) {
      console.error(`[DB] Failed to load ${this.name}:`, e.message);
      // backup the corrupt file instead of losing it
      try { fs.copyFileSync(this.file, `${this.file}.corrupt.${Date.now()}`); } catch {}
    }
    return this.data;
  }

  _save() {
    try {
      fs.writeFileSync(this.file, JSON.stringify(this.data, null, 2));
      this._dirty = false;
    } catch (e) {
      console.error(`[DB] Failed to save ${this.name}:`, e.message);
    }
  }

  save() { this._dirty = true; }
  flush() { if (this._dirty) this._save(); }

  get(key) { return this.data[key]; }
  set(key, value) { this.data[key] = value; this.save(); return value; }
  has(key) { return Object.prototype.hasOwnProperty.call(this.data, key); }
  delete(key) { delete this.data[key]; this.save(); }
  all() { return this.data; }
}

// ===== Collections =====
const users = new JsonDB('users', {});
const groups = new JsonDB('groups', {});
const settings = new JsonDB('settings', { mode: null, banned: [], premium: [] });
const store = new JsonDB('store', { products: [], orders: [] });

// ===== Helper accessors =====
const db = {
  raw: { users, groups, settings, store },

  // --- Users ---
  initUser(jid) {
    if (!users.has(jid)) {
      users.set(jid, {
        jid,
        name: '',
        limit: 25,
        premium: false,
        premiumUntil: 0,
        banned: false,
        xp: 0,
        level: 1,
        registered: false,
        lastSeen: Date.now(),
        warns: 0,
      });
    }
    return users.get(jid);
  },
  getUser(jid) { return this.initUser(jid); },
  updateUser(jid, patch) {
    const u = this.initUser(jid);
    Object.assign(u, patch);
    users.save();
    return u;
  },

  // --- Groups ---
  initGroup(jid) {
    if (!groups.has(jid)) {
      groups.set(jid, {
        jid,
        welcome: true,
        goodbye: true,
        welcomeText: '',
        goodbyeText: '',
        banner: '',
        antiLink: false,
        antiSpam: true,
        mute: false,
        nsfw: false,
        autoSholat: false,
        city: '',
        cityId: '',
        members: {},
      });
    }
    return groups.get(jid);
  },
  getGroup(jid) { return this.initGroup(jid); },
  updateGroup(jid, patch) {
    const g = this.initGroup(jid);
    Object.assign(g, patch);
    groups.save();
    return g;
  },

  // --- Settings ---
  get settings() { return settings.all(); },
  isBanned(jid) { return settings.get('banned').includes(jid) || this.getUser(jid).banned; },
  ban(jid) {
    const b = settings.get('banned');
    if (!b.includes(jid)) { b.push(jid); settings.save(); }
    this.updateUser(jid, { banned: true });
  },
  unban(jid) {
    settings.set('banned', settings.get('banned').filter((x) => x !== jid));
    this.updateUser(jid, { banned: false });
  },
  isPremium(jid) {
    const u = this.getUser(jid);
    if (u.premium && u.premiumUntil && u.premiumUntil < Date.now()) {
      this.updateUser(jid, { premium: false, premiumUntil: 0 });
      return false;
    }
    return !!u.premium;
  },
  addPremium(jid, days = 30) {
    const until = Date.now() + days * 24 * 60 * 60 * 1000;
    return this.updateUser(jid, { premium: true, premiumUntil: until });
  },

  flushAll() { Object.values(this.raw).forEach((c) => c.flush()); },
};

module.exports = { db, JsonDB };
