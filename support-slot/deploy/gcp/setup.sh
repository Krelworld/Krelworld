#!/usr/bin/env bash
# Support Slot — one-time setup on a Google Cloud e2-micro VM (Debian 12), reachable only over Tailscale.
#
# Run it from the VM's "SSH" window in the Google Cloud console:
#   curl -fsSL https://raw.githubusercontent.com/krelworld/krelworld/claude/support-slot-booking-a0ya3v/support-slot/deploy/gcp/setup.sh | sudo bash
#
# Safe to run again: it updates the code and keeps your password, data and Tailscale login.
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/krelworld/krelworld.git}"
BRANCH="${BRANCH:-claude/support-slot-booking-a0ya3v}"
SRC=/opt/krelworld
APP="$SRC/support-slot"
DATA=/var/lib/support-slot
ENV_FILE=/etc/support-slot.env
APP_USER=supportslot

say() { printf '\n\033[1;33m==> %s\033[0m\n' "$*"; }
ask() { local v; read -r ${2:+-s} -p "$1" v </dev/tty; [ -n "${2:-}" ] && echo >/dev/tty; printf '%s' "$v"; }
[ "$(id -u)" = 0 ] || { echo "Run with sudo."; exit 1; }

say "System updates and basic tools"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q curl git ca-certificates sqlite3 unattended-upgrades
echo 'unattended-upgrades unattended-upgrades/enable_auto_updates boolean true' | debconf-set-selections
dpkg-reconfigure -f noninteractive unattended-upgrades

say "1 GB swap file (the e2-micro only has 1 GB of memory)"
if [ ! -f /swapfile ]; then
  fallocate -l 1G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

say "Node.js 22"
if ! command -v node >/dev/null || ! node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=13)?0:1)'; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y -q nodejs
fi
node --version

say "App code ($BRANCH)"
id "$APP_USER" >/dev/null 2>&1 || useradd --system --home "$DATA" --shell /usr/sbin/nologin "$APP_USER"
if [ -d "$SRC/.git" ]; then
  git -C "$SRC" fetch -q origin "$BRANCH" && git -C "$SRC" checkout -q -B "$BRANCH" FETCH_HEAD
else
  git clone -q --depth 1 --branch "$BRANCH" "$REPO_URL" "$SRC"
fi
(cd "$APP" && npm ci --omit=dev --no-audit --no-fund)
mkdir -p "$DATA/backups" && chown -R "$APP_USER:$APP_USER" "$DATA"

say "Settings"
if [ ! -f "$ENV_FILE" ]; then
  while :; do
    PW=$(ask "Choose a password for the app (10+ characters; no spaces, quotes or backslashes): " secret)
    case "$PW" in *[[:space:]\\\"\']*) echo "Please avoid spaces, quotes and backslashes." >/dev/tty; continue;; esac
    [ ${#PW} -ge 10 ] && break; echo "Too short — try again." >/dev/tty
  done
  umask 077
  cat > "$ENV_FILE" <<EOF
APP_PASSWORD=$PW
PORT=8787
HOST=127.0.0.1
DATA_DIR=$DATA
NODE_ENV=production
NODE_OPTIONS=--max-old-space-size=400
EOF
  chmod 600 "$ENV_FILE"
  echo "Saved. Add your Ticketmaster and Last.fm keys later in the app's Settings."
else
  echo "Keeping the existing settings in $ENV_FILE."
fi

say "Background service"
cat > /etc/systemd/system/support-slot.service <<EOF
[Unit]
Description=Support Slot
After=network-online.target
Wants=network-online.target

[Service]
User=$APP_USER
WorkingDirectory=$APP
EnvironmentFile=$ENV_FILE
ExecStart=/usr/bin/node --no-warnings server/index.js
Restart=always
RestartSec=5
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=$DATA

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable -q support-slot
systemctl restart support-slot

say "Daily database backup (keeps 14 days in $DATA/backups)"
cat > /etc/cron.daily/support-slot-backup <<EOF
#!/bin/sh
f=$DATA/backups/support-slot-\$(date +%F).db
sqlite3 $DATA/support-slot.db ".backup '\$f'" && gzip -f "\$f"
find $DATA/backups -name '*.db.gz' -mtime +14 -delete
EOF
chmod 755 /etc/cron.daily/support-slot-backup

say "Update command"
cat > /usr/local/bin/support-slot-update <<EOF
#!/bin/sh
# Pull the latest code and restart. Your data and password are untouched.
set -e
git -C $SRC fetch -q origin $BRANCH && git -C $SRC checkout -q -B $BRANCH FETCH_HEAD
cd $APP && npm ci --omit=dev --no-audit --no-fund
systemctl restart support-slot && echo "Updated to \$(git -C $SRC log -1 --format='%h %s')"
EOF
chmod 755 /usr/local/bin/support-slot-update

say "Tailscale (private network between this server and your phone)"
command -v tailscale >/dev/null || curl -fsSL https://tailscale.com/install.sh | sh
if ! tailscale status >/dev/null 2>&1; then
  KEY=$(ask "Paste a Tailscale auth key, or just press Enter to get a sign-in link: " secret)
  if [ -n "$KEY" ]; then tailscale up --hostname=support-slot --authkey="$KEY"
  else echo "Open the link below on your phone and sign in with the same account as the Tailscale app:"; tailscale up --hostname=support-slot; fi
fi
if tailscale serve --bg http://127.0.0.1:8787; then
  URL="https://$(tailscale status --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).Self.DNSName.replace(/\.$/,"")))')"
else
  URL=""
  echo "HTTPS isn't switched on for your tailnet yet. Open the link above, switch it on, then run:"
  echo "  sudo tailscale serve --bg http://127.0.0.1:8787"
fi

sleep 3
if systemctl is-active -q support-slot; then
  say "Done"
  [ -n "$URL" ] && echo "Open $URL on your phone (with Tailscale switched on), then Share → Add to Home Screen."
  echo "The first data refresh starts in about a minute and takes several minutes."
  echo "Logs: sudo journalctl -u support-slot -f     Update later: sudo support-slot-update"
else
  echo "The app didn't start. See: sudo journalctl -u support-slot -n 50"; exit 1
fi
