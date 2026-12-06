# What it costs to run

Short version: **about $2–8 a month for typical use.** Almost all of that is AI. Hosting can be $0, or up to about $4 a month if Google charges for the VM's public IPv4 address. A hard monthly AI cap is built in (default $15).

Prices below were checked in December 2026. Confirm them on the providers' pages before relying on them.

## 1. Hosting (Google Cloud)

| Item | Free-tier allowance | This app's use | Expected cost |
|---|---|---|---|
| e2-micro VM in us-east1 / us-central1 / us-west1 | 1 VM per billing account per month | 1 VM | **$0**. About $7–8/month if your free e2-micro is already used by another VM. |
| Standard persistent disk | 30 GB-months | 30 GB | **$0** |
| Outbound data from North America | 1 GB/month | Small: pages served to your devices plus backups. Downloads of job pages count as *inbound*, which is free. | **$0** |
| External IPv4 address | Not mentioned on Google's free-tier page | 1 ephemeral address, needed for outbound internet and Tailscale | **$0–3.65/month**. Google's network pricing lists about $0.005/hour for in-use external IPv4. Check the first invoice. |
| Cloud Storage backups (optional) | 5 GB-months in US regions | A few MB a day, deleted after 30 days | **$0** |
| Tailscale | Free for personal use | 1 server plus a few devices | **$0** |

Sources:

* https://docs.cloud.google.com/free/docs/free-cloud-features
* https://cloud.google.com/free/docs/compute-getting-started
* https://cloud.google.com/vpc/network-pricing

Set a **budget alert** in the Cloud console (Billing → Budgets & alerts), for example at $5. Google then emails you if anything unexpected starts costing money.

## 2. Job-search APIs (all optional)

Each provider receives only keywords and a location. Aggregator queries run once per daily scan, plus once for each manual **Refresh now**. They rotate through the list of searches, so a few calls a day still cover every search over a week.

| Provider | Default calls per scan | Plan | Cost |
|---|---|---|---|
| Adzuna | 8 | Free developer key | $0 |
| USAJobs | 4 | Free | $0 |
| Jooble | 6 | Free key on request | $0 |
| CareerOneStop | 8 | Free | $0 |
| SerpApi (Google Jobs) | 3 (about 90 a month) | Free tier is about 100 searches a month; paid plans start at about $25 a month | $0 if you rarely refresh manually |
| JSearch (RapidAPI) | 6 | Small free tier; paid tiers from about $10–25 a month | Optional |

Use **either** SerpApi **or** JSearch. Both reach Google Jobs, which indexes LinkedIn, Indeed, Glassdoor and ZipRecruiter listings. You can change the calls per scan for each provider under **Source Health** (the *Searches/scan* box), or turn a provider off.

## 3. AI (Anthropic Claude): the only meaningful running cost

Two uses:

| Use | Default model | Price per million tokens (input / output) | Typical tokens | Cost per call |
|---|---|---|---|---|
| **Evaluating a promising listing.** Automatic, but only for listings that pass the hard rules and a rule-based pre-score of 40 or more. Each listing is evaluated once and cached by its text. | Claude Haiku 5.5 | $0.10 / $0.50 | about 6–9k in, 1–2k out | **about $0.001–0.002** |
| **Writing or revising a cover letter.** Only when you click. | Claude Opus 5.5 | $4 / $20 | about 8–12k in, 2–5k out (including reasoning) | **about $0.07–0.15** |

Switching letters to Claude Sonnet 5.5 ($2 / $10) roughly halves the letter cost. Without an API key the app still works. It uses rule-based scoring and a template letter built from the candidate's own paragraphs.

| Scenario | Evaluations / month | Letter drafts + revisions / month | Estimated AI cost |
|---|---|---|---|
| Light | about 600 | 10 | **about $2** |
| Typical | about 1,200 | 30 | **about $4–6** |
| Heavy | about 2,500 | 100 | **about $13–18**, which stops at the cap |
| First full scan (one-off) | 300–700 | – | about $0.50–1.50 |

### Built-in spending safeguards (Settings → AI)

* **Monthly budget** (default **$15**). Automatic evaluations stop at 85% of it, so cover letters always have headroom. Everything stops at 100%. The app keeps working with rule-based scoring.
* **Daily evaluation limit** (default 150). Anything over it waits for the next day.
* **Pre-score threshold** (default 40). Listings that are clearly weak are never sent to the AI.
* **Caching.** A listing whose text has not changed is never evaluated twice.
* **Usage page.** Settings shows calls, tokens and dollars for this month by purpose, recorded from each API response.
* **No surprise spending.** Nothing calls the AI in a loop. Letters are generated only when the user clicks.

## 4. Total

| | Light | Typical | Heavy |
|---|---|---|---|
| Hosting | $0–4 | $0–4 | $0–4 |
| Search APIs | $0 | $0 | $0–25 (only with a paid Google Jobs plan) |
| AI | about $2 | about $4–6 | up to the $15 cap |
| **Total** | **about $2–6** | **about $4–10** | **about $15–44** |
