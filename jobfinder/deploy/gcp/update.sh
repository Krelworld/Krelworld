#!/usr/bin/env bash
# Update Job Finder on the VM to the latest code (keeps data, settings and keys). Run: sudo bash update.sh
set -euo pipefail
BRANCH="${BRANCH:-claude/andrea-job-finder-0y245l}"
JF=(sudo -u jobfinder env JOBFINDER_DATA_DIR=/var/lib/jobfinder JOBFINDER_PRIVATE_DIR=/var/lib/jobfinder/private)
PY=/opt/jobfinder/venv/bin/python

# 1. Back up with the code that wrote the database.
"${JF[@]}" bash -c "cd /opt/jobfinder/app && $PY -m app.cli backup"
# 2. New code + dependencies.
git -C /opt/jobfinder/src fetch --depth 1 origin "$BRANCH"
git -C /opt/jobfinder/src checkout -q FETCH_HEAD
/opt/jobfinder/venv/bin/pip install --quiet -r /opt/jobfinder/app/requirements.txt
# 3. Migrations + new registry entries (idempotent), then restart.
"${JF[@]}" bash -c "cd /opt/jobfinder/app && $PY -m app.cli init"
systemctl restart jobfinder
sleep 3
systemctl --no-pager status jobfinder | head -5
curl -fsS http://127.0.0.1:8080/healthz && echo " – healthy"
