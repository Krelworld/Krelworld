# Job Radar

A personal job finder: marketing and operations roles within about an hour of Jamaica Plain, MA
(or remote in the US) with pay of $100k or more, scored against the CV. It also tracks applications.

**Site:** https://krelworld.github.io/krelworld/ (GitHub Pages, served from `docs/`)

## What it does
- **Matches**: listings collected twice a day (about 6:40am and 5:40pm Boston time) from employer job boards
  (Greenhouse, Lever, Ashby, Workday) for about 140 Boston-area and remote-friendly companies, plus remote job boards
  (Himalayas, Remotive, RemoteOK, Jobicy) and, if a key is added, Adzuna. Each listing gets a commute estimate,
  a parsed salary and a fit score with "why it matches" tags.
- **Work style**: each listing is labelled in person, hybrid (with office days when stated, e.g. "Tue–Thu in office"),
  remote, or not stated, and can be filtered by it. The label comes from the job board's own field, the recruiter's
  #LI-Hybrid/#LI-Remote tag, or the listing text. Hybrid gets a small scoring boost, matching George's stated preference.
- **Hide**: hide a job or every job from a company. Hidden items stay hidden after each refresh (stored in the browser).
- **Saved**: a shortlist.
- **Applications**: the 31 applications from the 7 Dec snapshot, plus anything marked applied in the app.
  Shows status, pay, contacts, next steps and follow-up dates, and flags applications whose posting is still in the live feed.
- **Network**: every contact, grouped by company.
- **Cover letters**: one click drafts a letter from the CV's proof points, chosen by matching them against the
  job description. It can be copied, downloaded as a Word file, printed, or opened pre-filled in ChatGPT or Claude for polishing.

## Privacy
The repo is public, so personal data (applications, contacts, CV details) lives only in `docs/data/vault.json`,
encrypted with AES-256-GCM. The browser decrypts it with a passphrase, which is never committed.
Listings in `docs/data/jobs.json` are public job ads.

## One-time setup
1. Merge this branch into `main`.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
3. **Actions → Job Radar → Run workflow** (or wait for the next scheduled run).
4. Optional, for wider coverage: get a free key at https://developer.adzuna.com and add repository secrets
   `ADZUNA_APP_ID` and `ADZUNA_APP_KEY`.

## Changing things
- Search settings such as companies, keywords, commute limit and salary floor are in `scraper/config.py`.
- Test locally: `python scraper/scrape.py --quick`, then `cd docs && python -m http.server`.
- To update the encrypted tracker, decrypt it, edit it, bump `"version"` (new records then merge into each browser), and re-encrypt:
  ```
  python tools/vault.py decrypt docs/data/vault.json private.json
  python tools/vault.py encrypt private.json docs/data/vault.json && rm private.json
  ```
