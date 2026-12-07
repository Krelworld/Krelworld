# Support Slot: Phase 0 audit

*7 December 2026. This audit compares the "Support Slot Deep Research" brief with the existing code on branch `claude/support-slot-booking-a0ya3v` (commit `c482d0f`). No code was changed.*

## Bottom line

1. **The brief doesn't know what's already built.** The existing app is a substantial, working product: about 9,600 lines of Node, 31 tables, 13 venue and listing sources, and **125 of 125 tests passing**. Much of the work the brief puts in its Phases 1–5 already exists in some form: ingestion, entity resolution, an explainable compatibility score, locality evidence, the venue and promoter directory, profile and EPK, and source health.
2. **The real gap is tenancy, not features.** Everything is built for one band (Viruette) in one city (Boston). The main job is turning "one band, one city" into "many bands, many cities". The brief proposes a rewrite instead (Next.js + Expo + Postgres + Cloud Run + Firebase/Auth0).
3. **Recommendation: evolve the code, don't rewrite it.** Keep the Node modules and their tests. Add `band_id` and `city_id`. Move to Postgres only when several users need it, and keep the PWA as the iPhone app until demand is validated. The brief's own "postpone native apps" (Section 2) contradicts its master prompt's "iOS must be integrated now".
4. **Two parts of the brief shouldn't be relied on.** The Spotify-based stature metrics aren't available to a commercial app. The Section 5 "Viruette case studies" are largely unverifiable and, where they can be checked, wrong (details below).

## 1. What exists today

| Area | Module(s) | State |
|---|---|---|
| Ingestion | `sources/*` (G2G/Elfsight, Rockwell, Middle East/Sonia via TicketWeb, Crystal Ballroom, AEG/Bowery, DICE/Deep Cuts, Armory ICS, Berklee Red Room, Go See This, Pushpin, Ticketmaster, generic JSON-LD, Instagram Graph) | Mature. Honours robots.txt and Crawl-delay, throttles each host, caches responses, and stops at bot checks. |
| Canonical events | `events.js`, `lineup.js` | Merges sources and keeps per-source evidence. Tracks changes and cancellations. Lineup parsing has been hardened against live data. |
| Artist identity | `artists.js` | MusicBrainz and Last.fm resolution, an identity-confidence ladder, and locality as evidence rather than a guess. |
| Compatibility | `scoring.js`, `feedback.js` | Explainable component scores: genre fingerprint, reference families, Last.fm similar artists, and shared bills. Feedback learning is capped. "Unknown counts as neutral" is already implemented. |
| Eligibility | `classify.js` | Viruette-specific Main/Moonshot rules. |
| Venues and relationships | `relations.js`, `outreach.js`, `pipeline.js` | Venue pages, contact log, routing rules, a 14-stage pipeline, templates, follow-ups and mini-EPK. |
| Press and labels | `press.js`, `media_directory.json` | A press directory of about 225 KB, with ratings, pitches and an import feature. |
| Operations | `alerts.js`, `news.js`, `ai.js`, `export.js` | Alerts and digest, tour-news RSS, AI spending caps and a usage ledger, CSV export and backups. |
| Front end | `web/` (no build step, PWA manifest) | Works on iPhone from the Home Screen. |
| Hosting | `deploy/gcp/setup.sh` | A free GCP e2-micro with Tailscale and a single SQLite file. |

The brief's guiding principles are already here as running code: transparency, never inventing contacts, missing data never counting against a band, and no automated sending.

## 2. Claims in the brief that need correcting

**Data sources (Section 3)**
- **Spotify:** since the February 2026 Development Mode changes, an app in Development Mode is limited to personal, non-commercial use, at most 5 users, and requires a Premium account. A commercial product needs Extended Quota, which Spotify grants only to established organisations. The migration guide lists Artist `followers` and `popularity` among the changed fields. **Spotify can't be a pillar of the stature engine.** The existing app already uses Last.fm and its own show history instead.
- **Last.fm and setlist.fm** are free for non-commercial use only. Once the product earns money, check each source's licence; MusicBrainz's core data is CC0.
- **Missing sources:** the brief's table leaves out what actually works: DICE pages, the AEG feed, the TicketWeb plugin, venue iCal feeds, schema.org JSON-LD and Last.fm.
- **Leftovers from another project:** TheBluebook.com (construction contractors) and "public budgets / CIP agendas".
- **Citation markers such as 【28†L125-L133】 are broken.** None of the brief's sources can be checked, and several key claims rest on a single source, "Chartlex".

**Case studies (Section 5): treat them as unverified**
- **Wrong genre target.** The brief describes Viruette as indie-rock or art-rock and matches folk, Americana, surf and stoner acts. Viruette's own press research (`viruette_research.json`) describes post-punk and Brit-pop, with comparisons to Fontaines D.C. and King Krule.
- **Wrong cities (from my own knowledge; I didn't look these up):**
  - Saintseneca is from Columbus, Ohio, not Pittsburgh.
  - Madisen Ward and the Mama Bear are from Kansas City, not Chicago.
  - King Black Acid is from Portland, Oregon.
- **Venues that are closed or the wrong size (also from my own knowledge):**
  - The Rat was a Boston club that closed in 1997; it isn't in Worcester.
  - Rock & Roll Hotel in Washington, DC, and Strange Matter in Richmond have closed.
  - Stage AE in Pittsburgh is a room of about 2,400, not a small one.
- **Not in the app's data.** None of the 25 bands named in Section 5 appear in the app's researched artist data.
- **Consequence:** don't use Section 5 as the test oracle for Phase 4. Use the app's calibration acts (Viruette's past bills) and real feedback instead.

**Other inconsistencies in the brief**
- Phase 0 assumes the code might be "incomplete or proprietary". It is complete, tested and well documented.
- It says both "Firebase Auth" and "Auth0", and both "Node" and "Python".
- The master prompt's "Sections 1–34 and 36" refers to a document that doesn't exist.

## 3. Gap analysis against the brief's MVP

| MVP item (brief §2) | What exists | Gap |
|---|---|---|
| Boston artist and venue database | Yes. Artists are found through shows at the venues the app watches. | Local bands are tracked only when they appear on a watched bill. There is no public scene directory to browse. |
| Band Finder ("compatible bands in city X") | The compatibility maths exists, but it measures only how well an act fits **Viruette**. | It needs a fingerprint per band and the reverse query (a band searching another city's acts). |
| Local Stature Engine | The data exists: `event_performers` records billing position and `venues.capacity` gives room size. | There is no stature computation and no city-relative "local act" model beyond `isBostonArea`. |
| Venue directory | Yes, with sourced booking details. | Contact data was curated for one band. Review it before anyone else can see it (see §5). |
| Profile claim | Only one profile exists, stored in `settings`. | Needs users, accounts, claims and verification. |
| Multi-city | No. Boston and `America/New_York` are hard-wired in 31 files (about 150 places in the code). | Needs a `cities` table and per-city time zone and radius. |
| Gig exchange and tour builder | No. | Later phases. That fits the brief. |

**Keep as is:** `sources/`, `http.js`, `events.js`, `lineup.js`, the MusicBrainz and Last.fm resolution in `artists.js`, the structure of `scoring.js`, source health, the AI cost controls, and the test suite.
**Adapt:** the fingerprint, profile, performances, outreach, feedback, watchlist and relationship data should belong to a band rather than the whole install. `classify.js` (Main/Moonshot) becomes one band's preset.
**Defer for the multi-band product:** Press and Labels, priority scans, and routing to named individuals.

## 4. Updated schema (proposal)

**Shared data** (the public scene database):
- `cities`: id, slug, name, tz, lat, lon, radius_km
- `venues`: add `city_id`
- `artists`: add `home_city_id`
- `events`, `event_performers`, `event_sources`: as now
- `artist_stature`: artist_id, city_id, label, confidence, evidence (JSON), computed_at. Computed from `event_performers` by counting shows in the last 3, 6 and 12 months, the share of headline slots, and the median room size. The label is shown, never a single number.
- `artist_claims`: artist_id, user_id, status, evidence, verified_at

**Private data** (scoped to `band_id`):
- `bands`: id, artist_id, fingerprint (JSON), profile (JSON), presets (JSON)
- `users`, plus `band_members` (user_id, band_id, role)
- Add `band_id` to: `performances` (rename `viruette_role` to `role`), `outreach`, `contact_log`, `relationships`, `feedback`, `watchlist`, `band_dates`, `reference_artists`, `routing_rules`, `correspondence`, and the press tables
- Later: `swap_requests` (from_band_id, city_id, date range, status, matched_band_id)

**Migration path:** add the columns with a default of `band_id = 1` (Viruette), so the current app keeps working at every step. SQLite is fine for the pilot; move to Postgres (Cloud SQL or similar) at the first multi-user deployment.

## 5. Risks to fix before anyone else uses it

- **Named contacts.** The seed and the README name individual promoters and their routing, and this repository is public. That suits a private tool. In a product shared with other bands it becomes a privacy and relationship risk. The brief itself raises the same concern under Apple guideline 5.1.1.
- **Zero-sum effect.** The master prompt raises this risk itself. The current app helps one band win scarce slots. Opened to every band as it is, it would point them all at the same promoters. Make reciprocity (Band Finder and swaps) the product's centre, not the opportunity feed.
- **Exposure.** The app is reachable only through a password and Tailscale. A public product needs real authentication, rate limits and abuse controls.

## 6. Recommended next steps

1. **Validation with no new code (brief Days 1–14).** Use the existing app to produce hand-made "who to pair with" reports for 3–5 other Boston bands, then see whether they act on them.
2. **Step 1 of building, if the reports land:** add `cities` and `band_id`, and replace the Boston constants with city settings. The existing tests guard the work.
3. **Step 2:** stature labels and the reverse Band Finder query, tested against Viruette's calibration acts.
4. **Step 3:** accounts and claims, then a second city (Providence).

**Decisions needed from the founder:**
- Evolve the existing code (recommended) or do the rewrite the brief proposes?
- Keep the private Viruette app untouched and build the product separately, or extend it in place?
- Keep the PWA until validation (recommended), or start Expo/iOS now?

### Sources
- [Spotify: Update on Developer Access and Platform Security (Feb 2026)](https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security)
- [Spotify: February 2026 Dev Mode Migration Guide](https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide)
- [Spotify: Updating the Criteria for Extended Access (Apr 2025)](https://developer.spotify.com/blog/2025-04-15-updating-the-criteria-for-web-api-extended-access)
- [TechCrunch: Spotify changes developer mode API (Feb 2026)](https://techcrunch.com/2026/02/06/spotify-changes-developer-mode-api-to-require-premium-accounts-limits-test-users/)
