/**
 * ============================================================
 *  HABIBI OFFICIAL - Global Configuration
 * ============================================================
 *  Edit the values below to customize your bot.
 * ============================================================
 */

const fs = require('fs');
const path = require('path');

const config = {
  // ===== Bot Identity =====
  botName: 'Habibi Official',
  ownerName: 'Habibi',
  ownerNumber: ['6285181576338'], // international format without "+", you can add more
  footer: '© 2026 Habibi Official',
  thumbnail: 'https://telegra.ph/file/placeholder.png', // menu thumbnail

  // ===== Menu media (ganti dengan link milikmu) =====
  menu: {
    type: 'image',          // 'image' | 'video'
    image: 'https://telegra.ph/file/placeholder.png', // header gambar menu
    video: '',              // header video menu (jika type = 'video')
    useButtons: true,       // tampilkan tombol native-flow di menu
  },

  // ===== Fitur Islami =====
  islamic: {
    defaultCity: 'KOTA JAKARTA',
    defaultCityId: '1301',  // ID kota MyQuran (Jakarta). Cek: .carikota <kota>
  },

  // ===== Connection =====
  // Use pairing code instead of QR. Set the number the bot will run on.
  usePairingCode: true,
  pairingNumber: '6285181576338', // the WhatsApp number running the bot (no +)
  sessionName: 'habibi-session',

  // ===== Behaviour =====
  prefix: ['.', '#', '!'], // multi-prefix support, [] = no prefix (auto-detect)
  mode: 'public', // 'public' | 'self'
  autoRead: false,        // mark messages as read
  autoTyping: false,      // show typing presence on command
  autoReconnect: true,
  selfReply: false,

  // ===== Anti Spam =====
  antiSpam: {
    enabled: true,
    maxCommands: 5,       // max commands
    interval: 10_000,     // within this window (ms)
    cooldown: 60_000,     // mute duration after limit (ms)
  },

  // ===== Group defaults =====
  welcome: true,
  antiLink: false,

  // ===== External API keys (fill if you have them) =====
  apikey: {
    openai: '',           // for AI chat plugin
    rapidapi: '',         // for some downloaders
    customApiBase: '',    // your own REST API base, e.g. https://api.habibi.id
    customApiKey: '',
  },

  // ===== Pterodactyl Panel (Owner panel plugin) =====
  pterodactyl: {
    domain: '',           // https://panel.example.com
    apikey: '',           // application API key (ptla_...)
    clientKey: '',        // client API key (ptlc_...)
    nestId: 5,
    eggId: 15,
    locationId: 1,
  },

  // ===== Store =====
  store: {
    payment: {
      dana: '085181576338',
      gopay: '085181576338',
      ovo: '085181576338',
    },
  },

  // ===== Messages =====
  messages: {
    owner: '❌ This command is only for the Owner.',
    group: '❌ This command can only be used inside groups.',
    private: '❌ This command can only be used in private chat.',
    admin: '❌ This command is only for group admins.',
    botAdmin: '❌ Make the bot an admin first.',
    wait: '⏳ Processing your request...',
    error: '⚠️ An error occurred while executing the command.',
    spam: '🚫 You are sending commands too fast. Please slow down.',
    selfMode: '🔒 Bot is currently in SELF mode (owner only).',
  },
};

// Hot-reload config when this file changes (useful in dev)
try {
  fs.watchFile(__filename, () => {
    fs.unwatchFile(__filename);
    delete require.cache[require.resolve(__filename)];
    console.log(`[CONFIG] Reloaded ${path.basename(__filename)}`);
  });
} catch {}

module.exports = config;
