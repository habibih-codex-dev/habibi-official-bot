#!/usr/bin/env bash
# ============================================================
#  Habibi Official - Start script
#  Keeps the bot alive: prefers pm2, falls back to a restart loop.
# ============================================================

cd "$(dirname "$0")"

if command -v pm2 >/dev/null 2>&1; then
  echo "[START] Launching with pm2..."
  pm2 start index.js --name habibi-official --time --update-env
  pm2 save
  pm2 logs habibi-official
else
  echo "[START] pm2 not found. Using a simple auto-restart loop."
  echo "[START] (Install pm2 for production: npm i -g pm2)"
  until node index.js; do
    echo "[START] Bot crashed/exited with code $?. Restarting in 3s..."
    sleep 3
  done
fi
