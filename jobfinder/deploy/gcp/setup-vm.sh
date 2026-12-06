#!/usr/bin/env bash
# Runs ON the VM (as root) to install Job Finder, Tailscale and the systemd service. Safe to re-run (it also updates).
#   sudo BACKUP_BUCKET=... TS_AUTHKEY=... bash /tmp/setup-vm.sh
# TS_AUTHKEY is optional: without it, `tailscale up` prints a login link to open in your browser.
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/Krelworld/Krelworld.git}"
BRANCH="${BRANCH:-claude/andrea-job-finder-0y245l}"
BASE=/opt/jobfinder
DATA=/var/lib/jobfinder

apt-get update -y
DEBIAN_FRONTEND=noninteractive apt-get install -y python3 python3-venv python3-pip git curl unattended-upgrades sqlite3
dpkg-reconfigure -f noninteractive unattended-upgrades || true

id jobfinder >/dev/null 2>&1 || useradd --system --home "$DATA" --shell /usr/sbin/nologin jobfinder
mkdir -p "$BASE" "$DATA/private" "$DATA/backups"

if [ -d "$BASE/src/.git" ]; then
  git -C "$BASE/src" fetch --depth 1 origin "$BRANCH" && git -C "$BASE/src" checkout -q FETCH_HEAD
else
  git clone --depth 1 --branch "$BRANCH" "$REPO_URL" "$BASE/src"
fi
ln -sfn "$BASE/src/jobfinder" "$BASE/app"
[ -d "$BASE/venv" ] || python3 -m venv "$BASE/venv"
"$BASE/venv/bin/pip" install --quiet --upgrade pip
"$BASE/venv/bin/pip" install --quiet -r "$BASE/app/requirements.txt"

if [ -f /tmp/profile.json ]; then
  install -m 600 -o jobfinder -g jobfinder /tmp/profile.json "$DATA/private/profile.json"
  shred -u /tmp/profile.json 2>/dev/null || rm -f /tmp/profile.json
fi
chown -R jobfinder:jobfinder "$DATA"
chmod 700 "$DATA" "$DATA/private"

# Environment for the service (no secrets here – API keys are entered in the app's Settings page and kept in
# $DATA/secrets.env with mode 600).
{
  echo "JOBFINDER_BACKUP_BUCKET=${BACKUP_BUCKET:-}"
} > /etc/jobfinder.env
chmod 640 /etc/jobfinder.env

install -m 644 "$BASE/app/deploy/jobfinder.service" /etc/systemd/system/jobfinder.service
systemctl daemon-reload
sudo -u jobfinder env JOBFINDER_DATA_DIR="$DATA" JOBFINDER_PRIVATE_DIR="$DATA/private" \
  bash -c "cd $BASE/app && $BASE/venv/bin/python -m app.cli init"
systemctl enable --now jobfinder
systemctl restart jobfinder

# --- Tailscale: private HTTPS access from your own tailnet devices only ---------------------------------------------
if ! command -v tailscale >/dev/null; then
  curl -fsSL https://tailscale.com/install.sh | sh
fi
if ! tailscale status >/dev/null 2>&1; then
  if [ -n "${TS_AUTHKEY:-}" ]; then tailscale up --ssh --hostname jobfinder --authkey "$TS_AUTHKEY"
  else tailscale up --ssh --hostname jobfinder; fi
fi
# Serve the app over HTTPS on the tailnet only (https://jobfinder.<tailnet>.ts.net). Never use `tailscale funnel`.
tailscale serve --bg --https=443 http://127.0.0.1:8080

echo
echo "Installed. Create the sign-in account(s):"
echo "  sudo -u jobfinder env JOBFINDER_DATA_DIR=$DATA JOBFINDER_PRIVATE_DIR=$DATA/private bash -c 'cd $BASE/app && $BASE/venv/bin/python -m app.cli create-user YOUR_USERNAME'"
echo "Then open: https://$(tailscale status --json 2>/dev/null | python3 -c 'import json,sys; print(json.load(sys.stdin)["Self"]["DNSName"].rstrip("."))' 2>/dev/null || echo 'jobfinder.<your-tailnet>.ts.net')"
