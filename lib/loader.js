/**
 * Plugin loader.
 * Recursively loads every *.js module from /plugins and /commands.
 *
 * Each plugin exports an object (or array of objects):
 * {
 *   name: 'menu',
 *   command: ['menu','help'],   // triggers (without prefix)
 *   category: 'main',
 *   desc: 'Show the main menu',
 *   usage: '.menu',
 *   owner: false, group: false, private: false, admin: false,
 *   botAdmin: false, premium: false, register: false,
 *   limit: 0,                   // limit cost
 *   run: async (m, { sock, args, text, command, db, config, plugins }) => {}
 * }
 */
const fs = require('fs');
const path = require('path');
const logger = require('./logger');

const PLUGIN_DIRS = [
  path.join(__dirname, '..', 'plugins'),
  path.join(__dirname, '..', 'commands'),
];

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  let files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files = files.concat(walk(full));
    else if (entry.isFile() && entry.name.endsWith('.js')) files.push(full);
  }
  return files;
}

class PluginManager {
  constructor() {
    this.plugins = new Map(); // name -> plugin
    this.commands = new Map(); // trigger -> plugin
  }

  registerOne(plugin, file) {
    if (!plugin || !plugin.command) return;
    plugin.file = file;
    plugin.category = plugin.category || 'misc';
    const name = plugin.name || (Array.isArray(plugin.command) ? plugin.command[0] : plugin.command);
    this.plugins.set(name, plugin);
    const triggers = Array.isArray(plugin.command) ? plugin.command : [plugin.command];
    for (const t of triggers) this.commands.set(String(t).toLowerCase(), plugin);
  }

  loadFile(file) {
    try {
      delete require.cache[require.resolve(file)];
      const mod = require(file);
      const list = Array.isArray(mod) ? mod : [mod];
      for (const p of list) this.registerOne(p, file);
      return true;
    } catch (e) {
      logger.error(`Failed to load plugin ${path.basename(file)}: ${e.message}`);
      return false;
    }
  }

  loadAll() {
    this.plugins.clear();
    this.commands.clear();
    let count = 0;
    for (const dir of PLUGIN_DIRS) {
      for (const file of walk(dir)) {
        if (this.loadFile(file)) count++;
      }
    }
    logger.ok(`Loaded ${count} plugin file(s), ${this.commands.size} command trigger(s).`);
    this.watch();
    return this;
  }

  watch() {
    if (this._watching) return;
    this._watching = true;
    for (const dir of PLUGIN_DIRS) {
      if (!fs.existsSync(dir)) continue;
      try {
        fs.watch(dir, { recursive: true }, (_event, filename) => {
          if (filename && filename.endsWith('.js')) {
            clearTimeout(this._reloadTimer);
            this._reloadTimer = setTimeout(() => {
              logger.info('Detected plugin change, reloading...');
              this.loadAll();
            }, 400);
          }
        });
      } catch {
        // recursive watch may not be supported on some platforms; ignore
      }
    }
  }

  get(trigger) { return this.commands.get(String(trigger).toLowerCase()); }
  list() { return [...this.plugins.values()]; }

  byCategory() {
    const out = {};
    for (const p of this.plugins.values()) {
      (out[p.category] ||= []).push(p);
    }
    return out;
  }
}

module.exports = new PluginManager();
