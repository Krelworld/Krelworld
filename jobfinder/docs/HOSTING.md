# Private hosting

> New to this? Follow the plain-language walkthrough in [GO-LIVE.md](GO-LIVE.md) instead; this page is the technical background.

> **Nothing here has been created for you.** The scripts in `deploy/gcp/` create billable cloud resources only when **you** run them, and they ask you to type `yes` first.

## Recommendation: one small Compute Engine VM, reachable only through Tailscale

| | **GCE e2-micro + Tailscale (recommended)** | Cloud Run + Cloud Scheduler + Firestore/Cloud SQL | Your own computer |
|---|---|---|---|
| Monthly cost | $0–4 (free tier; see [COSTS](COSTS.md)) | $0–15. Cloud SQL alone is about $10 or more. | $0 |
| Public exposure | **None.** No open web ports; HTTPS only inside your tailnet. | A public URL, so it relies on IAP or app login | None |
| Fits this app | Yes. Long scans (about 1 h on the first run), in-process scheduler, SQLite | Needs a rewrite: 60-minute request limit, no local disk, a separate job runner | Only while the computer is on at 05:30 |
| Maintenance | OS auto-updates; `update.sh` for the app | Lowest | Lowest |

Why not serverless? The daily scan is one long, polite, rate-limited crawl. The app also keeps its state in SQLite on local disk. Cloud Run would need Cloud Run Jobs, a managed database and IAP to stay private. That is more moving parts and more cost for one user.

**Tailscale** is a private network (VPN) that is free for personal use. You install it on the VM and on the candidate's phone and laptop. The app is then available at `https://jobfinder.<your-tailnet>.ts.net` with a real HTTPS certificate, and it cannot be reached from the internet at all. The app has its own password sign-in on top of that.

## Step by step

You need:

* A Google account with a Cloud project and billing enabled. The free tier still requires a billing account.
* The `gcloud` CLI. Cloud Shell in the browser already has it.
* A Tailscale account.

1. **Create the VM** (from the repository's `jobfinder/` folder, in Cloud Shell or on your computer):
   ```bash
   PROJECT_ID=your-project-id ./deploy/gcp/provision.sh
   # optional off-machine backups (stays within the 5 GB free tier):
   PROJECT_ID=your-project-id BACKUP_BUCKET=some-unique-bucket-name ./deploy/gcp/provision.sh
   ```
   This creates:
   * a Debian 12 **e2-micro** in `us-east1-b` (one of the three free-tier regions), with a 30 GB standard disk, Shielded VM and OS Login;
   * optionally, a private bucket with 30-day expiry.

   It opens **no** firewall ports.

2. **Copy the installer and the private profile, then install:**
   ```bash
   gcloud compute scp deploy/gcp/setup-vm.sh jobfinder:/tmp/ --zone us-east1-b
   gcloud compute scp private/profile.json jobfinder:/tmp/profile.json --zone us-east1-b
   gcloud compute ssh jobfinder --zone us-east1-b -- sudo BACKUP_BUCKET=some-unique-bucket-name bash /tmp/setup-vm.sh
   ```
   The installer:
   * installs Python and unattended security upgrades;
   * creates a `jobfinder` system user;
   * clones this repository;
   * moves the profile to `/var/lib/jobfinder/private` (mode 600) and shreds the temporary copy;
   * installs the hardened systemd service, bound to 127.0.0.1;
   * installs Tailscale and runs `tailscale up` (open the printed link to approve the machine);
   * runs `tailscale serve`, which gives HTTPS on the tailnet only.

3. **Create the sign-in(s)** with the command the installer prints:
   ```bash
   sudo -u jobfinder env JOBFINDER_DATA_DIR=/var/lib/jobfinder JOBFINDER_PRIVATE_DIR=/var/lib/jobfinder/private \
     bash -c 'cd /opt/jobfinder/app && /opt/jobfinder/venv/bin/python -m app.cli create-user yourname'
   ```

4. **Install Tailscale on the candidate's devices**, signed in to the same tailnet, then open `https://jobfinder.<tailnet>.ts.net`. On a phone, "Add to Home Screen" gives it an app icon.

5. **In the app:** open Settings, add API keys, check the search criteria, and press **Refresh now** once. Alternatively, wait for the 05:30 scan.

## Tightening access further (recommended)

* **SSH:** Tailscale SSH (`tailscale up --ssh`) already gives you access over the tailnet. After confirming `ssh jobfinder` works over Tailscale, remove public SSH:
  ```bash
  gcloud compute firewall-rules list          # find default-allow-ssh
  gcloud compute firewall-rules delete default-allow-ssh   # only if no other VM in the project needs it
  ```
  Alternatively, restrict it to Google's IAP range so that `gcloud compute ssh --tunnel-through-iap` still works:
  ```bash
  gcloud compute firewall-rules update default-allow-ssh --source-ranges 35.235.240.0/20
  ```
* **Tailscale access controls:** if anyone else is in your tailnet, use the Tailscale admin console's access controls so that only your own and the candidate's devices can reach the `jobfinder` machine.
* **Never** run `tailscale funnel`, because that would publish the site to the internet.
* **Key expiry:** in the Tailscale admin console, disable key expiry for the `jobfinder` machine so that it does not drop off the tailnet after 180 days.

## Updating

```bash
gcloud compute ssh jobfinder --zone us-east1-b -- sudo bash /opt/jobfinder/app/deploy/gcp/update.sh
```

This backs up the database, pulls the latest code from the branch, reinstalls dependencies and restarts the service. See [MAINTENANCE](MAINTENANCE.md).

## Running elsewhere

Any Linux box with Python 3.11+ works: a Raspberry Pi, a home server, or another VPS. Use `deploy/jobfinder.service` and `deploy/gcp/setup-vm.sh` as a guide. Keep the app bound to 127.0.0.1 and put Tailscale (or another authenticated reverse proxy with HTTPS) in front. If you expose it some other way, set a long password and keep `trust_tailscale_header` off.
