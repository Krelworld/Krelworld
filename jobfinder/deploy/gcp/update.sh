#!/usr/bin/env bash
# Update Job Finder on the VM to the latest code (keeps data, settings and keys). Run: sudo bash update.sh
set -euo pipefail
BRANCH="${BRANCH:-claude/andrea-job-finder-0y245l}"
git -C /opt/jobfinder/src fetch --depth 1 origin "$BRANCH"
git -C /opt/jobfinder/src checkout -q FETCH_HEAD
/opt/jobfinder/venv/bin/pip install --quiet -r /opt/jobfinder/app/requirements.txt
sudo -u jobfinder env JOBFINDER_DATA_DIR=/var/lib/jobfinder JOBFINDER_PRIVATE_DIR=/var/lib/jobfinder/private \
  bash -c "cd /opt/jobfinder/app && /opt/jobfinder/venv/bin/python -m app.cli backup && /opt/jobfinder/venv/bin/python -m app.cli init"
systemctl restart jobfinder
systemctl --no-pager status jobfinder | head -5
