# Putting Job Finder online: a beginner's guide

This guide assumes no technical experience. Everything happens **in your web browser**; you don't install anything on your computer. Allow about 45 minutes. Most of that is waiting.

## What you're building

* A small computer that Google rents out (a "virtual machine", or **VM**). It runs Job Finder around the clock and does the daily 5:30 am job search. Google's free tier normally covers it, so it costs $0–4 a month.
* **Tailscale**, a free app that acts as a private tunnel. Only phones and laptops you approve can open the website. To everyone else on the internet it doesn't exist.

You'll need:

* A Google account (Gmail is fine).
* A credit or debit card. Google requires one even for the free tier; a budget alert in step 10 warns you if anything starts costing money.
* The file `profile.json` that was sent to you. Save it somewhere you can find it, such as Downloads.

Throughout this guide, a grey box like this one is a **command**:

```
echo hello
```

To run a command, click the copy icon on the box (or select the text and copy it), paste it into the black Cloud Shell window, and press **Enter**.

---

## Step 1: Create a Google Cloud project (about 5 minutes)

1. Go to **https://console.cloud.google.com** and sign in with your Google account.
2. If asked, accept the terms. If it offers a **free trial**, you can accept; it adds free credit.
3. At the top left, next to "Google Cloud", click the project picker, then **New project**.
   * Name it `jobfinder` and click **Create**.
4. Make sure the new project is selected in that picker at the top.
5. Find the **Project ID** on the dashboard ("Project info" card). It looks like `jobfinder-123456`. Write it down.
6. Turn on billing. Open the ☰ menu, then **Billing**, then **Link a billing account**, and follow the prompts to add your card.

## Step 2: Open Cloud Shell (1 minute)

At the top right of the Google Cloud page, click the **`>_`** icon ("Activate Cloud Shell").

A black panel opens at the bottom of the page. It's a command window running on Google's side, with all the tools already installed. If it asks you to **Authorize**, click **Authorize**.

## Step 3: Download Job Finder into Cloud Shell (1 minute)

Paste this and press Enter:

```
rm -rf ~/Krelworld; git clone --depth 1 --single-branch -b claude/andrea-job-finder-0y245l https://github.com/Krelworld/Krelworld.git ~/Krelworld && cd ~/Krelworld/jobfinder
```

## Step 4: Upload the private profile (2 minutes)

1. In the Cloud Shell panel's toolbar, click the **⋮** (three dots) menu, then **Upload**. Choose `profile.json` from your computer.
2. The file lands in your Cloud Shell home folder. Move it into place:

```
mkdir -p private && mv ~/profile.json private/ && chmod 600 private/profile.json && ls -l private
```

You should see `profile.json` listed.

## Step 5: Create the virtual machine (about 3 minutes)

**This is the step that creates something in your Google account.** Replace `YOUR-PROJECT-ID` with the Project ID from step 1, then run:

```
PROJECT_ID=YOUR-PROJECT-ID ./deploy/gcp/provision.sh
```

* It shows what it will create. Type `yes` and press Enter.
* Wait until it prints **"VM ready"**. A few minutes of text scrolling past is normal.
* If it says billing is not enabled, go back to step 1, item 6.

## Step 6: Install Job Finder on the virtual machine (about 10–15 minutes)

Run these three commands **one at a time**, waiting for each to finish.

**6a.** Send the installer to the VM:

```
gcloud compute scp deploy/gcp/setup-vm.sh jobfinder:/tmp/ --zone us-east1-b
```

The first time, it asks for a **passphrase**. Just press **Enter** twice (no passphrase). If it asks "Do you want to continue (Y/n)?", type `Y`.

**6b.** Send the private profile:

```
gcloud compute scp private/profile.json jobfinder:/tmp/profile.json --zone us-east1-b
```

**6c.** Run the installer:

```
gcloud compute ssh jobfinder --zone us-east1-b -- sudo bash /tmp/setup-vm.sh
```

This takes several minutes. Near the end it needs you twice:

1. **"To authenticate, visit: https://login.tailscale.com/…"** Open that link in a new browser tab.
   * Sign in to Tailscale. Creating an account with "Sign in with Google" is easiest.
   * Click **Connect**.
   * Go back to Cloud Shell; the installer carries on by itself.
2. **A link to enable HTTPS / Serve** (only the first time). Open it and click **Enable**. This lets Tailscale give the site a secure web address.

When it finishes, it prints a web address like `https://jobfinder.tail1234.ts.net`. **Write it down.**

## Step 7: Create Andrea's sign-in (1 minute)

Replace `andrea` if you prefer another username. Run:

```
gcloud compute ssh jobfinder --zone us-east1-b -- -t "sudo -u jobfinder env JOBFINDER_DATA_DIR=/var/lib/jobfinder JOBFINDER_PRIVATE_DIR=/var/lib/jobfinder/private bash -c 'cd /opt/jobfinder/app && /opt/jobfinder/venv/bin/python -m app.cli create-user andrea'"
```

Type a password of at least 10 characters. Nothing appears while you type; that's normal. Press Enter. Run the command again to create a second account for yourself (with a different name).

## Step 8: Put Tailscale on the devices that will use the site (5 minutes per device)

1. On the phone or laptop, install **Tailscale** from the App Store, Google Play or tailscale.com/download.
2. Sign in.
   * **Your own devices:** sign in with the same account you used in step 6.
   * **Andrea's devices, using her own login (recommended):**
     * In the Tailscale admin page (login.tailscale.com, under **Machines**), click the **⋯** next to `jobfinder`, then **Share…**, and send her the invite link.
     * She creates a free Tailscale account and accepts the link. She can then reach only that one machine.
3. Leave Tailscale switched **on**.

## Step 9: Open the site

On a device with Tailscale on, open the address from step 6 (for example `https://jobfinder.tail1234.ts.net`). Sign in with the username and password from step 7.

* On a phone, use **Share → Add to Home Screen** to get an app icon.
* Press **Refresh now** once, or just wait for tomorrow's 5:30 am search. The first search takes about an hour.

## Step 10: Two small safety settings (5 minutes)

1. **Budget alert:** in Google Cloud, open ☰, then **Billing**, then **Budgets & alerts**, then **Create budget**.
   * Set the amount to `5` dollars and keep the email alerts.
   * Google will then email you if costs ever approach $5.
2. **Keep the VM connected:** in the Tailscale admin page, open **Machines**, click the **⋯** next to `jobfinder`, then **Disable key expiry**. Otherwise it disconnects after 6 months.

Once the site is running, you can delete the Cloud Shell copy of the profile. You still have your original.

```
rm ~/Krelworld/jobfinder/private/profile.json
```

---

## Optional: API keys

Add these in the app under **Settings → API keys**:

* An **Anthropic** key turns on AI job evaluation and tailored cover letters, at a few dollars a month. A spending cap is built in.
* Free keys from **Adzuna**, **USAJobs** and **Jooble** add more job sources.

[INSTALL.md](INSTALL.md) lists where to get each one.

## If something goes wrong

| Problem | What to do |
|---|---|
| A command says "permission denied" or "billing" | Check the right project is selected at the top of Google Cloud, and that billing is linked (step 1). |
| The site doesn't open | Make sure Tailscale is switched **on** on that device, and that the device is signed in (or has accepted the share). |
| You closed Cloud Shell partway through | Reopen it, run `cd ~/Krelworld/jobfinder`, and continue from the step you were on. It's safe to run step 6c again. |
| Forgotten password | Run step 7 again with the same username to set a new password. |
| Updating to a newer version later | `gcloud compute ssh jobfinder --zone us-east1-b -- sudo bash /opt/jobfinder/app/deploy/gcp/update.sh` |
| Removing everything | `gcloud compute instances delete jobfinder --zone us-east1-b` (this deletes all the data on the VM) |
