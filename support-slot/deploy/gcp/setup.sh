#!/usr/bin/env bash
# Support Slot — one-time setup on a Google Cloud e2-micro VM (Debian 12), reachable only over Tailscale.
#
# Either run it from the VM's "SSH" window in the Google Cloud console:
#   curl -fsSL https://raw.githubusercontent.com/krelworld/krelworld/claude/support-slot-booking-a0ya3v/support-slot/deploy/gcp/setup.sh | sudo bash
# or, with no typing in a terminal (handy on a phone), paste this as the VM's startup script
# (VM → Edit → Automation → Startup script) and reset the VM:
#   #!/bin/bash
#   tailscale set --accept-dns=false 2>/dev/null; getent hosts github.com || echo 'nameserver 169.254.169.254' > /etc/resolv.conf
#   export APP_PASSWORD='your-app-password'
#   export TS_AUTHKEY='tskey-auth-…'   # from login.tailscale.com → Settings → Keys
#   curl -fsSL https://raw.githubusercontent.com/krelworld/krelworld/claude/support-slot-booking-a0ya3v/support-slot/deploy/gcp/setup.sh | bash
# Progress appears in the VM's "Serial port 1 (console)" log. Delete the startup script once it has worked.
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
has_tty() { (exec </dev/tty) 2>/dev/null; }
ask() { local v; read -r ${2:+-s} -p "$1" v </dev/tty; [ -n "${2:-}" ] && echo >/dev/tty; printf '%s' "$v"; }
pw_ok() { case "$1" in *[[:space:]\\\"\']*) return 1;; esac; [ ${#1} -ge 10 ]; }
[ "$(id -u)" = 0 ] || { echo "Run with sudo."; exit 1; }

# Tailscale's default is to take over the VM's DNS. On Google Cloud's Debian image it then has no upstream
# resolver ("no upstream resolvers set, returning SERVFAIL"), so after the first reboot the VM can't look up
# github.com and nothing updates or scans. Keep Tailscale out of DNS and, if lookups still fail, fall back to
# Google Cloud's own resolver (169.254.169.254, the metadata server every VM can reach).
fix_dns() {
  command -v tailscale >/dev/null && tailscale set --accept-dns=false >/dev/null 2>&1 || true
  for i in 1 2 3 4 5; do getent hosts github.com >/dev/null 2>&1 && return 0; sleep 2; done
  echo "DNS isn't working; pointing /etc/resolv.conf at Google Cloud's resolver"
  rm -f /etc/resolv.conf && printf 'nameserver 169.254.169.254\nsearch google.internal\n' > /etc/resolv.conf
  getent hosts github.com >/dev/null 2>&1 || echo "Still can't look up github.com; the update below may fail."
}
fix_dns

# Google's optional monitoring agent: on a VM whose service account may not write logs it floods the serial
# console with "Permission denied" errors (hiding this script's progress) and uses memory the 1 GB e2-micro needs.
# Switched off, not removed: `sudo systemctl enable --now google-cloud-ops-agent` turns it back on.
if systemctl list-unit-files 'google-cloud-ops-agent*' 2>/dev/null | grep -q ops-agent && [ -z "${KEEP_OPS_AGENT:-}" ]; then
  say "Switching off Google's monitoring agent (not needed; saves memory)"
  systemctl disable --now 'google-cloud-ops-agent*' >/dev/null 2>&1 || true
fi

say "System updates and basic tools"
export DEBIAN_FRONTEND=noninteractive
# Right after a reset, Debian's own automatic updates often hold the package lock: wait for it (up to 10 minutes)
# rather than fail. On a machine that's already set up, a problem here must not stop the app being updated.
APT="apt-get -q -o DPkg::Lock::Timeout=600"
installed() { command -v git >/dev/null && command -v sqlite3 >/dev/null && command -v curl >/dev/null; }
if ! { $APT update && $APT install -y curl git ca-certificates sqlite3 unattended-upgrades; }; then
  installed || { echo "Couldn't install the basic tools; reset the VM to try again."; exit 1; }
  echo "Package update didn't finish (it will be retried next time); carrying on with the tools already installed."
fi
echo 'unattended-upgrades unattended-upgrades/enable_auto_updates boolean true' | debconf-set-selections
dpkg-reconfigure -f noninteractive unattended-upgrades || true

say "1 GB swap file (the e2-micro only has 1 GB of memory)"
if [ ! -f /swapfile ]; then
  fallocate -l 1G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

say "Node.js 22"
if ! command -v node >/dev/null || ! node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=13)?0:1)'; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  $APT install -y nodejs
fi
node --version

say "App code ($BRANCH)"
id "$APP_USER" >/dev/null 2>&1 || useradd --system --home "$DATA" --shell /usr/sbin/nologin "$APP_USER"
if [ -d "$SRC/.git" ]; then
  echo "Was: $(git -C "$SRC" log -1 --format='%h %s')"
  for i in 1 2 3 4 5; do git -C "$SRC" fetch -q origin "$BRANCH" && break; echo "GitHub not reachable yet; retrying…"; sleep $((i * 5)); done
  git -C "$SRC" checkout -q -B "$BRANCH" FETCH_HEAD
  echo "Now: $(git -C "$SRC" log -1 --format='%h %s')"
else
  git clone -q --depth 1 --branch "$BRANCH" "$REPO_URL" "$SRC"
fi
(cd "$APP" && npm ci --omit=dev --no-audit --no-fund)
mkdir -p "$DATA/backups" && chown -R "$APP_USER:$APP_USER" "$DATA"

say "Settings"
if [ ! -f "$ENV_FILE" ]; then
  PW="${APP_PASSWORD:-}"
  if [ -n "$PW" ]; then
    pw_ok "$PW" || { echo "APP_PASSWORD must be 10+ characters with no spaces, quotes or backslashes."; exit 1; }
  elif has_tty; then
    while :; do
      PW=$(ask "Choose a password for the app (10+ characters; no spaces, quotes or backslashes): " secret)
      pw_ok "$PW" && break; echo "10+ characters please, avoiding spaces, quotes and backslashes." >/dev/tty
    done
  else
    echo "No APP_PASSWORD given and no terminal to ask in — add 'export APP_PASSWORD=...' to the startup script."; exit 1
  fi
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
# After a reset Tailscale may still be reconnecting: give it a moment before deciding it needs a new sign-in.
for i in $(seq 1 15); do tailscale status >/dev/null 2>&1 && break; sleep 2; done
if ! tailscale status >/dev/null 2>&1; then
  KEY="${TS_AUTHKEY:-}"
  if [ -z "$KEY" ] && has_tty; then KEY=$(ask "Paste a Tailscale auth key, or just press Enter to get a sign-in link: " secret)
  elif [ -z "$KEY" ]; then echo "No TS_AUTHKEY given and no terminal — add 'export TS_AUTHKEY=...' to the startup script."; exit 1; fi
  if [ -n "$KEY" ]; then tailscale up --hostname=support-slot --accept-dns=false --authkey="$KEY"
  else echo "Open the link below on your phone and sign in with the same account as the Tailscale app:"; tailscale up --hostname=support-slot --accept-dns=false; fi
fi
if timeout 60 tailscale serve --bg http://127.0.0.1:8787 </dev/null; then
  URL="https://$(tailscale status --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).Self.DNSName.replace(/\.$/,"")))')"
else
  URL=""
  echo "HTTPS isn't switched on for your tailnet yet. In the Tailscale admin console open DNS and turn on HTTPS Certificates,"
  echo "then reset the VM (startup script) or run:  sudo tailscale serve --bg http://127.0.0.1:8787"
fi

sleep 3
if systemctl is-active -q support-slot; then
  say "Done"
  echo "Version: $(git -C "$SRC" log -1 --format='%h %s')"
  [ -n "$URL" ] && echo "SUPPORT SLOT READY: open $URL on your phone (with Tailscale switched on), then Share → Add to Home Screen."
  echo "The first data refresh starts in about a minute and takes several minutes."
  echo "Logs: sudo journalctl -u support-slot -f     Update later: sudo support-slot-update"
else
  echo "The app didn't start. See: sudo journalctl -u support-slot -n 50"; exit 1
fi
