# Support Slot

Private booking intelligence for **Viruette**. Support Slot finds support-slot opportunities at Boston venues, explains each verdict, and drafts outreach from facts you have verified.

It is one Node process with a single SQLite file and no build step, so it costs little and needs little care. The interface works on an iPhone (add it to the Home Screen) and on a desktop.

## What it does

- **Main Opportunities** looks six months ahead at Crystal Ballroom, Sonia, the Middle East (Upstairs and Downstairs), The Rockwell, Deep Cuts, Arts at the Armory and the Red Room. Midway Cafe and The Jungle are excluded. Proposed venues wait in *Venues* until you approve them.
- **Moonshots** looks twelve months ahead at Brighton Music Hall, The Sinclair and Paradise. Each show gets a musical-fit rating, a separate booking-potential rating and a strategic value, plus one recommended contact route.
- **Newly Announced** (24h / 3d / 7d / 14d / 30d), **On the Radar** (tour gaps and a watchlist), **Calendar**, **Shortlist**, **Booking Pipeline** and a **Review Queue** for ambiguous bills.
- An **artist database** keeps identity checks, locality evidence (where an act is based now and its role on the tour, not where it comes from), links, representation with sources, and research dates. Research is not repeated until it goes stale.
- **Promoters & Contacts**:
  - The routing rules are editable. A G2G show at Crystal Ballroom goes to Jordan Prange; any other G2G show goes to Annabeth Kelly.
  - Alex Pickert is kept only as historic and is never suggested.
  - A Crystal Ballroom show is routed to G2G only once G2G is identified as its promoter.
- **Instagram**:
  - Every artist has a prominent Instagram button. It is shown as verified, unverified, or as a search link when there is no confirmed handle, so handles are never invented.
  - You can paste a post (link and caption) or upload a poster. The lineup is read and you confirm it before anything is applied.
  - Your confirmations are remembered for future shows.
  - With an Instagram Graph API token, posts from venue, promoter and artist *business* accounts are scanned automatically.
- **Scoring**:
  - Each show is scored out of 100 with stars, and every component carries its reasons.
  - Default weights are music 40, slot 20, promoter 15, venue 10, UK/Irish 10 and timing 5. All weights and the star thresholds (90/75/60/40) are adjustable.
  - Unknown information counts as neutral and is flagged. A show whose musical fit has not been researched is marked **unrated**, never given stars.
  - Scores are judgement aids, not probabilities.
- **Alerts & Digest** (the bell):
  - Alerts are raised after every refresh for:
    - new 4–5★ Main shows and promising Moonshots;
    - newly announced UK touring acts;
    - newly found agents or managers;
    - watchlisted artists announcing Boston dates;
    - follow-ups falling due;
    - sources failing twice in a row.
  - Any change to a show you've shortlisted or contacted also alerts: added or removed acts, local support, date, venue, status or promoter. Changes to one show are grouped into one alert.
  - A show that was alerted and then stops qualifying is reported once. It leaves the active feed but keeps its history.
  - Each fact alerts once, and one show never alerts twice for the same thing; merged duplicate listings keep a single alert.
  - When alerts are first switched on, everything that already qualifies is recorded silently, so the first day is not a flood.
  - Thresholds (minimum stars, Moonshot musical fit, how long counts as "new") and every alert type can be changed in Settings.
  - **Daily digest:** the same items for the last 24 hours, 3 days or 7 days, grouped by the categories in the brief, plus follow-ups due in the next 3 days. *Copy digest* gives plain text. *Email it to myself* opens a Gmail draft for you to send; the app never sends email.
  - **Phone notifications:** investigated but not built yet. Web Push works for Home Screen web apps on iOS 16.4+ over HTTPS (which Tailscale serve provides) and costs nothing. It is the natural next step if the bell isn't enough.
- **Venue pages & relationship building** (Venues → *Venue page*; the Moonshot rooms are the point):
  - Each page shows:
    - the booking organisation and its policy, with sources;
    - verified talent buyers and their contact details (rentals, private events and marketing are left out);
    - suitable upcoming shows;
    - the full contact history, covering show pitches and relationship contact;
    - the relationship status;
    - ranked, honest ways in.
  - *Log contact* records any of:
    - an introduction, the latest record or the EPK sent;
    - a request to be considered for future slots;
    - a useful introduction, professional feedback, a reply or a meeting.
  - Outgoing contact suggests a follow-up after six weeks. A later reply or follow-up clears it. Due follow-ups appear on the dashboard and under the bell.
  - Three editable templates: *Venue introduction*, *Sharing the EPK* and *Relationship follow-up*. These are never offered for single-show pitches.
  - Missing facts stay as visible [Placeholders], unconfirmed contacts are flagged, and *I sent it — log it* is the only thing that records contact.
  - *Knows Viruette* is ticked by you, never inferred. Once ticked, that person's show drafts use the familiar-promoter templates.
  - Introductions through artists you've supported are suggested only as a question ("if you're genuinely on good terms"). A shared bill isn't a relationship.
- **Mini-EPK** (Profile):
  - Built only from verified profile facts: bio, latest LPs/EPs, live footage, verified support shows, venues played, press (newest first) and recognition.
  - Anything unverified is listed under *Left out*. A ticket draw appears only if you enter one.
  - *Copy as text*, or *Download EPK* for a self-contained web page to attach or upload.
  - Support Slot is private (Tailscale), so it can't host a public EPK link. Upload the page somewhere you already use and paste its address into the EPK field, and drafts will fill [EPK] with it.
- **Source Health** (Settings) shows each source's state:
  - healthy;
  - ran but found nothing;
  - a probable layout change (a sharp drop against that source's own history);
  - access refused or a bot check;
  - an ordinary failure.
  - Each source also shows when it was last attempted and last succeeded, its usual count, and how many shows the last scan created and updated.
  - Sources that need you are highlighted and alert under the bell. A failed scan never removes shows.
  - **Research coverage** shows how much of the current shortlist has actually been researched (genre, locality, Instagram, agents for Moonshot headliners).
- **Export & backup** (Settings):
  - CSV files for shows, artists, contacts, outreach, band dates and the venue contact log. Cells that a spreadsheet would run as formulas are neutralised.
  - *Download full backup* gives a consistent copy of the whole database, taken safely while the app runs.
- **Priority scans**:
  - Get To The Gig and Crystal Ballroom are re-checked every 2 hours between 8:00 and 22:00 (Boston time), between the three full refreshes.
  - Priority scans skip Instagram and tour radar and research at most 8 new artists.
  - A source that answered with a bot check or refusal is not retried any sooner than the normal schedule.
  - Sources, interval (minimum 30 minutes) and hours are set in Settings.

- **AI controls** (*Settings → AI*). The AI assistant is off until an Anthropic API key is added. Once on:
  - Every call is recorded with its token counts and an estimated cost at list prices. As of December 2026: Opus 5.5 $4/$20 per million input/output tokens, Sonnet 5.5 $2/$10, Haiku 5.5 $0.10/$0.50, and $10 per 1,000 web searches.
  - **Spending caps**: monthly ($5 by default) and per 24 hours ($1.50). These are checked before each call against what that task usually costs, so a call that would cross a cap isn't made.
  - **Rate limit**: 20 calls an hour, with a 2-second gap between calls. Identical requests that arrive together share one call.
  - **Caching and freshness**: a pasted post or poster is read once and the result reused. Deep Research results stay fresh for 60 days; until then, research run from a show reuses them. The artist page's *Deep Research* button always runs a new search and shows its typical cost.
  - **Batch research**: agents and managers for upcoming Moonshot headliners that have none on record, researched one at a time in the background. It skips fresh results and stops at the caps.
  - Anthropic's Message Batches API (half price) is not used, because research needs several back-and-forth turns with web search.
  - Choose the model per task. Haiku 5.5 is far cheaper for reading lineups.
- **Tour news** (On the Radar) reads public RSS feeds from Stereogum, NME, DIY, Dork, Clash, Gorilla vs. Bear, Loud And Quiet and Vanyaland. It keeps the stories that name Boston on a tour line, or whose headline announces North American dates.
  - Boston venues are recognised only on lines that also name Boston or a nearby city, because Crystal Ballroom, Sonia and Paradise exist elsewhere too.
  - Stories naming Boston raise an alert ("Tour news"). *Watch* puts the act on the watchlist, so its Boston date alerts when it appears.
  - Feeds are read every 20 minutes on weekday mornings (8:00–12:00 Boston time, when most tours are announced) and every 2 hours otherwise, 7:00–23:00. Change this, or switch feeds off, under *Feeds*.
  - Feed text is treated as plain data. BrooklynVegan and Consequence are left out because their robots.txt asks automated readers not to fetch their feeds.
- **Feedback and learning**:
  - On any show page, tell the app what you think: "Excellent musical fit", "Too heavy", "Promoter unlikely to consider us", "Venue inappropriate" and so on.
  - Each item nudges scores by a small, capped amount and appears as a reason on the score it changes.
  - A lesson about a genre applies only once two different acts agree.
  - *Viruette Profile → Learned from your feedback* lists everything that is currently applied. Switch any lesson off or set it yourself, and remove feedback there.
  - *Booking Pipeline → What your outreach shows* breaks replies down by promoter, venue, template, bill type and notice. Small groups are labelled as too few to draw conclusions; none of it is a probability.
- **Press** and **Record Labels** (under *Promote*):
  - Contacts and labels are rated 1–5★ from four transparent parts, explained when you tap the stars:
    - reach (for labels, size);
    - genre fit (what they cover or release, against Viruette's fingerprint);
    - stature: how realistic coverage or a deal is at the band's level;
    - history: featured you, replied to you, or pitched without a reply.
  - Missing reach or fit makes a rating provisional (at most 3★).
  - Outlets that say they're closed to submissions, and addresses that bounced, are capped at 2★ unless they already know the band.
  - You can set your own rating or fit; the computed one stays visible.
  - **Paste a press release**: title, date, links, quote, label, producer and show dates are picked out for you to check. Each pitch is then drafted in the band's style with those details. Lines whose details are missing are left out, never guessed.
  - Template choice is honest:
    - "someone you've spoken with" only for contacts who have actually written back;
    - "thanks for featuring" only for recorded coverage;
    - follow-ups once a release has been pitched;
    - label submissions for labels.
  - Suggestions show one person per outlet, best first. Drafts open in Gmail; nothing is sent. A pitch is logged only with *Mark as sent*, which sets a follow-up reminder (10 days).
  - **Public directory** (`server/seed/media_directory.json`): Boston, US and UK/Irish music outlets and independent labels, researched from their own websites. For each it records:
    - whether they accept submissions, how, and their guidelines;
    - the date it was checked and the source page.
  - Only addresses printed on official pages are included. Named people without a public address are noted, and the outlet's published route is used instead.
  - A refreshed directory never overwrites an entry you've edited, and never re-adds one you deleted.
- **Import your own records** (Settings): a private JSON file (format `support-slot-import`) adds past correspondence with venues, promoters, press and labels, press contacts, and templates and house-style notes in your own wording.
  - It shows a preview before saving and can be undone.
  - Only two-way correspondence marks a contact as known to the band.
  - Personal email domains are never matched to a venue.
  - Keep these files out of git: this repository is public.

## Quick start (local)

Requires Node.js 22.13 or newer.

```sh
cd support-slot
npm install
APP_PASSWORD='choose-a-password' npm start          # http://localhost:8787
npm run refresh                                     # optional: first data pull from the command line
npm test
```

The first start seeds the database at `data/support-slot.db` with:

- the band profile;
- venues, promoters and contacts, with sources;
- reference families and calibration acts;
- past gigs and research leads.

Refreshes then run automatically at 7:00, 13:00 and 19:00 Boston time. You can change the hours in Settings.

The first refresh takes several minutes because it researches artists. MusicBrainz allows about one request per second, so each refresh researches 40 artists by default. The database fills in over the first few days.

## Configuration

Set these as environment variables. You can also paste the optional keys in **Settings** at any time.

| Variable | Purpose |
|---|---|
| `APP_PASSWORD` | Password for the sign-in screen. **Required whenever the app is reachable from the internet.** |
| `PORT` | Default `8787`. |
| `HOST` | Interface to listen on. `127.0.0.1` keeps the app reachable only from the machine itself (for example, through `tailscale serve`). |
| `DATA_DIR` | Where the database and uploaded posters live. Default `./data`. |
| `TICKETMASTER_API_KEY` | Free key from <https://developer.ticketmaster.com/>. It adds Brighton Music Hall, Paradise and other Ticketmaster, Crossroads and MassConcerts listings, and touring itineraries for On the Radar. |
| `LASTFM_API_KEY` | Free key from <https://www.last.fm/api/account/create>. It adds genre tags and similar artists, which greatly improves musical-fit scores. |
| `IG_ACCESS_TOKEN`, `IG_USER_ID` | Instagram Graph API (see below). |
| `ANTHROPIC_API_KEY` | Optional. Turns on the AI assistant, which reads lineups from pasted captions and posters, and researches agents and management with cited sources. You can also paste the key in *Settings → AI*. Create one at <https://console.anthropic.com/>. Usage is billed per request by Anthropic, separately from any Claude.ai subscription. Everything else works without it. |
| `RESEARCH_BUDGET` | Artists researched per refresh. Default 40. |
| `DISABLE_SCHEDULER` | Set to `1` to turn off automatic refreshes. |

### Instagram Graph API (optional)

Instagram does not allow its website to be scraped: robots.txt disallows it and pages require a login. The supported route is Meta's **Business Discovery** API. It can read public posts from *business and creator* accounts only; personal accounts cannot be read.

1. Use an Instagram **professional** account (Business or Creator), such as Viruette's, linked to a Facebook Page.
2. At <https://developers.facebook.com/> create an app with *Instagram API with Facebook Login*. Grant `instagram_basic` and `pages_read_engagement`, and generate a **long-lived** user token.
3. Find your Instagram user ID (`GET /me/accounts?fields=instagram_business_account`).
4. Save the token and the ID in Settings, or set `IG_ACCESS_TOKEN` and `IG_USER_ID`.

Long-lived tokens last about 60 days, so renew them before they expire. Without a token, the manual paste and poster upload still work.

## Deployment

### Option A (recommended, free): a Google Cloud e2-micro with Tailscale

This runs on Google Cloud's Always Free tier (one e2-micro VM in us-east1, us-central1 or us-west1, with a 30 GB *standard* disk). Tailscale keeps the app private: it listens only on the VM itself and is reached through your own Tailscale network, so no port is open to the internet.

1. Create a project at <https://console.cloud.google.com/>. A billing account is required. To keep the VM past the 90-day trial, **upgrade to a full account**; the free tier itself does not expire.
2. Add a budget alert: *Billing → Budgets & alerts*, $1.
3. Create the VM in *Compute Engine → VM instances → Create*:
   - machine type **e2-micro**, region **us-east1**;
   - boot disk **Debian 12**, 30 GB, disk type **Standard persistent disk**;
   - leave the firewall boxes for HTTP and HTTPS unticked.
4. Install the Tailscale app on your phone and sign in.
5. On the VM's row, tap **SSH** and run:
   ```sh
   curl -fsSL https://raw.githubusercontent.com/krelworld/krelworld/claude/support-slot-booking-a0ya3v/support-slot/deploy/gcp/setup.sh | sudo bash
   ```
   The script asks for an app password, then for a Tailscale sign-in. It finishes by printing the address to open on your phone.

   If the SSH window won't let you paste (common on iPhone), don't use it. Instead:
   1. In the Tailscale admin console, create an auth key (**Settings → Keys**) and turn on **HTTPS Certificates** (**DNS** page).
   2. Edit the VM. Under **Automation → Startup script**, paste:
      ```sh
      #!/bin/bash
      tailscale set --accept-dns=false 2>/dev/null; getent hosts github.com || echo 'nameserver 169.254.169.254' > /etc/resolv.conf
      export APP_PASSWORD='your-app-password'
      export TS_AUTHKEY='tskey-auth-…'
      curl -fsSL https://raw.githubusercontent.com/krelworld/krelworld/claude/support-slot-booking-a0ya3v/support-slot/deploy/gcp/setup.sh | bash
      ```
   3. Save, then **Reset** the VM. Progress shows in **Serial port 1 (console)** on the VM's page; look for `SUPPORT SLOT READY`.
   4. Delete the startup script once setup has worked, so the password and key aren't left in the VM's settings.

To update later, run `sudo support-slot-update`, or press **Reset** if the startup script is still in place. **Settings** shows the running version (a short code such as `31783ca`) so you can confirm an update arrived; the serial console prints `Was:` and `Now:` versions during a reset. The first line of the startup script repairs the VM's internet lookups if Tailscale has taken them over (an older setup did this, which stopped updates and scans after the first reboot). Database backups run daily to `/var/lib/support-slot/backups`, and the last 14 days are kept.

### Option C: Fly.io (paid, a few dollars a month)

```sh
fly launch --copy-config --no-deploy          # pick a unique app name
fly volumes create support_slot_data --size 1 --region bos
fly secrets set APP_PASSWORD='…' TICKETMASTER_API_KEY='…' LASTFM_API_KEY='…'
fly deploy
```

Back up the database with `fly ssh sftp get /data/support-slot.db`.

### Option B — a home Mac or a spare computer

```sh
npm install && APP_PASSWORD='…' npm start
```

To keep it running, use a `launchd` agent or `pm2`. If the computer sleeps through a scheduled refresh, the app catches up when it wakes. For phone access away from home, use [Tailscale](https://tailscale.com/), which keeps the app off the public internet. The data is a single file: copy `data/support-slot.db` to back it up.

### Docker

```sh
docker build -t support-slot .
docker run -d -p 8787:8787 -v support-slot-data:/data -e APP_PASSWORD='…' support-slot
```

## Data sources

Every source runs independently, so one failure never stops the others. Each run is logged in **Settings → Source Health**. The HTTP client:

- identifies itself and honours robots.txt, including `Crawl-delay` and `Visit-time`;
- throttles each host and caches responses;
- stops when it meets a bot challenge. It never tries to solve or bypass one.

| Source | Method | Notes |
|---|---|---|
| Get To The Gig | Public calendar widget feed (Elfsight) | Main G2G listings. |
| The Rockwell | WordPress *The Events Calendar* REST API | Includes Spotify artist IDs. |
| The Middle East and Sonia | Official calendar (TicketWeb plugin), paginated | Lineups are enriched from TicketWeb event pages, but only inside the crawl window robots.txt asks for (09:00–13:00 UTC); cached copies are used outside it. |
| Crystal Ballroom | Official calendar and event pages | The host sometimes serves a captcha. That run is logged as blocked and retried at the next scheduled refresh. G2G and Ticketmaster also cover this venue. |
| Bowery Presents (The Sinclair, etc.) | Public AEG event feed | Includes real announcement dates. |
| Deep Cuts | DICE's public venue and event pages | Headliner flags and presenters come from event pages, which are cached for 3 days. The partner API key embedded in the venue's widget is not used. |
| Arts at the Armory | The venue's public iCal feed | One request per refresh. |
| Red Room at Cafe 939 | Berklee calendar, first page only | robots.txt disallows the later pages, so Go See This fills the gap. |
| Go See This, Pushpin Boston | Public listing data and an iCal feed (independent aggregators) | Secondary sources. Only listings at venues in the directory are kept, and they merge with first-party listings. |
| Ticketmaster Discovery API | Official API (your key) | Covers Brighton Music Hall, Paradise, Crossroads and MassConcerts. |
| Any page with schema.org events | JSON-LD | Configured with the `generic_jsonld_pages` setting. |
| MusicBrainz and Last.fm | Official APIs | Artist identity, tags and similar artists. |

Investigated but **not automated** (listed in the app with the reasons):

- Tixr and MassConcerts, because of DataDome bot protection;
- AXS, which serves a Cloudflare block page;
- the Instagram website;
- the Crossroads site and The Sinclair's site, which are blocked, but their listings come through Ticketmaster and the AEG feed;
- Bandcamp, Songkick, Bandsintown, DICE and Eventbrite.

The deduplication rules:

- Listings from different sources merge into one canonical event, and every source URL and per-performer evidence is kept.
- After each refresh, events that turn out to be the same show (same venue and night, with a matching title or lineup) are merged. Two shows listed separately by one calendar stay separate.
- A show missing from one source is **not** treated as removed. It is flagged and kept.
- Lineup changes, reschedules and cancellations are logged in each event's timeline.

## Ground rules built into the app

- It never invents Instagram handles, email addresses, audience figures or relationships.
- Every contact records where it came from and when it was checked. Historic contacts are kept but never suggested.
- Drafts use only facts from the Viruette profile. Edit the profile, and the drafts change with it.
- Missing information never counts as good or bad. Unknowns go to *investigate* and the Review Queue.
- Moonshot routing recommends **one** contact route at a time.
- On the Radar labels tour gaps as speculation, never as bookings.
- Manual overrides are labelled everywhere they appear and logged.

## Project layout

```
server/
  index.js        HTTP server, sign-in, static files, scheduler
  api.js          JSON API
  pipeline.js     refresh: sources → events → research → classify → score
  sources/        one adapter per source
  events.js       canonical events, dedupe, change log
  lineup.js       lineup parsing
  artists.js      artist identity, locality evidence, MusicBrainz / Last.fm
  classify.js     eligibility rules (Main) and bill classes (Moonshots)
  scoring.js      explainable scores
  outreach.js     routing and drafts
  instagram.js    Graph API scan, pasted posts and posters
  radar.js        tour gaps and the watchlist
  ai.js           optional Claude helpers
  seed/           initial research data (venues, contacts, band, references)
web/              the app (no build step)
test/             node:test suite
```
