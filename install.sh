#!/usr/bin/env bash
# ============================================================
#  Habibi Official - Installer (Ubuntu/Debian)
# ============================================================
set -e

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'
say() { echo -e "${GREEN}[INSTALL]${NC} $1"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }

say "Updating package list..."
sudo apt-get update -y

say "Installing system dependencies (ffmpeg, imagemagick, webp, git, curl)..."
sudo apt-get install -y ffmpeg imagemagick webp git curl build-essential

# Install Node.js 20 LTS if node is missing or too old
if ! command -v node >/dev/null 2>&1; then
  say "Installing Node.js 20 LTS..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
else
  say "Node.js found: $(node -v)"
fi

say "Installing npm dependencies..."
npm install

# Install pm2 globally for process management (auto-restart)
if ! command -v pm2 >/dev/null 2>&1; then
  say "Installing pm2 (process manager)..."
  sudo npm install -g pm2
fi

say "Creating runtime folders..."
mkdir -p session database tmp

say "Done! ✅"
echo ""
echo "Next steps:"
echo "  1) Edit config.js (owner number, pairing number, API keys)."
echo "  2) Start the bot:   bash start.sh"
echo "     or with pm2:      pm2 start index.js --name habibi-official"
echo ""
