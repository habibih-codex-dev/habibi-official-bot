# 🤖 Habibi Official — Premium WhatsApp Bot

A modular, premium WhatsApp bot built with **Node.js** and **[@whiskeysockets/baileys](https://github.com/WhiskeySockets/Baileys)** (latest).
Features pairing-code login, anti-crash, anti-spam, auto-reconnect, a JSON database, a hot-reloading plugin system, and a modern menu with buttons & lists.

> Owner: **Habibi** · Number: `085181576338` · Prefix: `.` `#` `!`

---

## ✨ Highlights

| | |
|---|---|
| 🔐 Login | Pairing code **or** QR |
| 🛡️ Stability | Anti-crash, anti-spam, auto-reconnect |
| 🗄️ Database | Lightweight JSON store (users, groups, settings, store) |
| 🧩 Plugins | Drop-in `.js` files, hot-reloaded automatically |
| 🎛️ Modes | `public` / `self` (toggle at runtime) |
| 🖼️ UI | Text menu + quick **buttons** + **list** menu |
| 👥 Scope | Works in groups and private chats |

---

## 📂 Project Structure

```
habibi-official/
├── index.js              # entry point (anti-crash, scheduler)
├── config.js             # all settings & API keys
├── install.sh            # one-shot installer (Ubuntu/Debian)
├── start.sh              # start with pm2 or auto-restart loop
├── lib/                  # core: connection, db, loader, serialize, ui, ...
├── events/               # messages.js, group.js
├── plugins/              # feature commands grouped by category
│   ├── main/  downloader/  ai/  sticker/  converter/
│   ├── search/  group/  owner/  panel/  vps/  tools/  store/
├── commands/             # extra drop-in commands (also auto-loaded)
├── database/             # JSON data (auto-generated)
└── settings/             # theme & cosmetic settings
```

---

## 🚀 Quick Start

```bash
# 1. Install (Ubuntu/Debian)
bash install.sh

# 2. Configure
#    Edit config.js -> ownerNumber, pairingNumber, API keys

# 3. Run
bash start.sh
#    or: npm start
#    or: pm2 start index.js --name habibi-official
```

### Pairing-code login
1. Keep `usePairingCode: true` and set `pairingNumber` in `config.js`.
2. Start the bot — a code like `ABCD-EFGH` is printed.
3. WhatsApp → **Linked Devices → Link a device → Link with phone number** → enter the code.

To use QR instead, set `usePairingCode: false`.

---

## ⚙️ Configuration (`config.js`)

| Key | Description |
|-----|-------------|
| `botName`, `ownerName`, `ownerNumber` | Bot identity |
| `prefix` | Array of accepted prefixes (`['.', '#', '!']`) |
| `mode` | `public` or `self` |
| `usePairingCode`, `pairingNumber` | Pairing login |
| `antiSpam` | Rate-limit settings |
| `apikey.openai` | Enables AI chat with OpenAI |
| `apikey.customApiBase` | Your REST API (see `/api`) used by downloaders & search |
| `pterodactyl` | Panel credentials for the panel plugin |
| `store.payment` | Payment info shown in the store |

---

## 🧩 Writing a Plugin

Create `plugins/<category>/<name>.js`:

```js
module.exports = {
  name: 'hello',
  command: ['hello', 'hi'],
  category: 'main',
  desc: 'Say hello',
  // optional gates: owner, group, private, admin, botAdmin, premium, register, limit
  async run(m, { sock, args, text, db, config }) {
    await m.reply(`Hello ${m.pushName}! You said: ${text}`);
  },
};
```

Files are **hot-reloaded** — no restart needed while developing.

The message object `m` provides: `m.reply()`, `m.replyMedia()`, `m.react()`,
`m.download()`, `m.quoted`, `m.isGroup`, `m.sender`, `m.chat`, `m.body`, …

---

## 📜 Command Overview

- **Main:** `menu`, `menubtn`, `listmenu`, `ping`, `owner`, `register`, `profile`, `limit`, `runtime`, `infobot`
- **Downloader:** `tiktok`, `ytmp3`, `ytmp4`, `yts`, `ig`, `play`, `playvid`, `spotify`, `facebook`, `twitter`, `pinterest`, `capcut`, `threads`, `snackvideo`, `mediafire`, `gdrive`
- **Islami:** `jadwalsholat`, `carikota`, `setkota`, `autosholat`, `listsurah`, `surah`, `ayat`, `doa`, `asmaulhusna`
- **AI:** `ai`
- **Sticker:** `sticker`, `toimg`
- **Converter:** `toaudio`, `tovn`, `tovideo`
- **Search:** `google`, `image`, `wiki`
- **Group:** `tagall`, `hidetag`, `kick`, `promote`, `demote`, `group`, `welcome`, `antilink`, `linkgroup`
- **Owner:** `mode`, `ban`, `unban`, `addprem`, `broadcast`, `backup`, `restart`, `eval`
- **Panel:** `createpanel`, `listpanel`, `delpanel`
- **VPS:** `stats`, `exec`, `neofetch`, `reboot`
- **Tools:** `apicheck`, `cek`, `tobase64`, `frombase64`, `qr`, `json`, `iqc`
- **Store:** `store`, `order`, `addproduct`, `delproduct`

---

## 🔌 Companion API & Dashboard

This repo also ships with:
- **`/api`** — an Express REST API (admin auth, API-key generation, rate limiting, usage stats). The bot's downloaders/search can point at it via `config.apikey.customApiBase`.
- **`/dashboard`** — a Next.js admin dashboard to manage API keys, users, and view usage statistics.

See **`DEPLOY.md`** for full VPS (Ubuntu) deployment and **`api/API_DOCS.md`** for endpoint documentation.

---

## ⚠️ Notes

- Some downloaders/search route through your own API (`config.apikey.customApiBase`) because public scrapers change/break frequently. You can implement them inside `/api`.
- `eval` and `exec` are **owner-only**. Keep your owner number correct.
- This project is for educational/personal use. Respect WhatsApp's Terms of Service.

## 📄 License
MIT © 2026 Habibi
