# Maintenance

Paths below are for the VM install. In a local install, use `data/` and `private/` inside the project instead.

| What | Where |
|---|---|
| Code | `/opt/jobfinder/src` (`/opt/jobfinder/app` → `src/jobfinder`) |
| Database, secrets, backups | `/var/lib/jobfinder` (`jobfinder.db`, `secrets.env`, `backups/`) |
| Private profile | `/var/lib/jobfinder/private/profile.json` |
| Service | `systemctl status jobfinder`, `journalctl -u jobfinder -f` |

A shortcut used below:

```bash
JF='sudo -u jobfinder env JOBFINDER_DATA_DIR=/var/lib/jobfinder JOBFINDER_PRIVATE_DIR=/var/lib/jobfinder/private'
CLI='/opt/jobfinder/venv/bin/python -m app.cli'
cd /opt/jobfinder/app
```

## Updating the app

```bash
sudo bash /opt/jobfinder/app/deploy/gcp/update.sh
```

This backs up the database, fetches the branch, reinstalls requirements, re-runs `init` (which is idempotent and adds any new registry entries) and restarts the service. Database migrations run automatically on start.

Operating-system security patches install automatically (`unattended-upgrades`). Reboot now and then with `sudo reboot`. The service starts again by itself.

## Backups

* **Automatic:** daily, after the morning scan, to `/var/lib/jobfinder/backups/jobfinder-YYYYMMDD.db.gz`. The last 14 are kept. If `JOBFINDER_BACKUP_BUCKET` is set, each one is also copied to `gs://<bucket>/backups/`, and the bucket deletes copies after 30 days.
* **Manual:** run `$JF $CLI backup`.
* **The profile** (`private/profile.json`) is not in the database backup. Keep your own copy of it somewhere safe.
* **From the app:** Settings → Your data → Export downloads a zip with jobs, applications, letters, settings and the profile. API keys are never included.

## Restore

```bash
sudo systemctl stop jobfinder
gunzip -c /var/lib/jobfinder/backups/jobfinder-20261201.db.gz | sudo -u jobfinder tee /var/lib/jobfinder/jobfinder.db >/dev/null
sudo rm -f /var/lib/jobfinder/jobfinder.db-wal /var/lib/jobfinder/jobfinder.db-shm
sudo systemctl start jobfinder
```

To restore from the bucket, first run `gcloud storage cp gs://<bucket>/backups/<file> /tmp/`.

## Passwords and keys

* **Change a password, or add a user:** `$JF $CLI create-user <name>`.
* **Rotate an API key:** create the new key at the provider, enter it in **Settings → API keys**, then revoke the old one. To remove a key, save the field empty.
* **If you suspect a leak:**
  * revoke the key at the provider;
  * delete `/var/lib/jobfinder/secrets.env` and re-enter the keys;
  * sign everyone out by restarting with an emptied `sessions` table: `sqlite3 /var/lib/jobfinder/jobfinder.db 'DELETE FROM sessions'`.

## Sources breaking

Career sites change. The **Source Health** page shows each source's last status, count and error.

* A source whose last check failed shows as *failing*, both there and in the Employer Directory. It is retried at every scan.
* **Test** re-runs a single source immediately and shows what it returned.
* If an employer moved to a new careers site, open **Employer Directory**, press **Change URL** on the employer's row, then paste the new careers URL. The app detects the platform (Workday, Greenhouse, Lever, NEOGOV, ADP, Paylocity, iCIMS, PeopleAdmin, CivicPlus and others). Then press **Test**.
* If a site starts showing a CAPTCHA or blocks automated access, leave that source off. The app does not attempt to get around such protections. Those employers' jobs usually still arrive through SchoolSpring, the sector boards or the Google Jobs API.

## Data removal

Settings → Your data:

* **Delete job data** clears jobs, letters and caches, but keeps the settings, employer directory, application history and users.
* **Delete everything** also removes the application history, feedback, AI usage records, the private profile (CV text) and local database backups. Sign-in accounts and API keys are kept, so the app still works.

Both require typing `DELETE`. To remove the server completely, run `gcloud compute instances delete jobfinder --zone us-east1-b`. If you created a bucket, also run `gcloud storage rm -r gs://<bucket>`.

## Troubleshooting

| Symptom | Check |
|---|---|
| Site does not load | `tailscale status` on your device and on the VM; `systemctl status jobfinder`; `curl -s localhost:8080/healthz` on the VM |
| "Refresh already running" | Only one scan runs at a time. A stuck scan is released automatically after 20 minutes without progress. |
| No AI evaluations | Settings → AI: key present? budget or daily limit reached? |
| A job I applied to reappears | Applied → open it → check the employer name, requisition number and URLs. Add aliases if the employer posts under another name. |
| Memory | `systemctl status jobfinder` shows memory use; the unit is capped at 700 MB |
