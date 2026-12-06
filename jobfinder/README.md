# Job Finder

A private, self-hosted job discovery and application manager for one candidate. It finds vacancies, keeps the ones that fit, scores them, drafts cover letters and tracks applications.

The candidate's profile defines the search: a target salary band, a home location with a commute radius, preferred sectors and their CV. This repository contains **no personal data**. The real profile, CV text and database live outside git, in `private/` and `data/` (see [INSTALL](docs/INSTALL.md)).

## What it does

* **Discovers vacancies**
  * From employer career sites (Workday, PeopleAdmin, NEOGOV, iCIMS, ADP, Paylocity, CivicPlus and about 25 other platforms).
  * From sector job boards (SchoolSpring, AISNE, Inside Higher Ed, Chronicle, HigherEdJobs, EASFAA).
  * From optional search APIs (Adzuna, USAJobs, Google Jobs via SerpApi, JSearch, Jooble, CareerOneStop).
  * Every source is an independent adapter, and the employer directory can be extended in the app.
* **Normalises and deduplicates** listings found on several sites. Each source is kept as provenance.
* **Applies hard rules.**
  * Salary band: hourly pay is converted to annual, commission does not count, and estimates are never shown as confirmed.
  * Distance: straight-line distance plus an estimated drive.
  * Unsuitable job families are screened out.
  * Jobs the candidate already applied for are excluded permanently. Matching uses requisition number, URL, and employer plus title plus description similarity.
  * Reposted vacancies get their own section.
* **Scores each job from 0 to 100** with a visible breakdown: experience 30, career trajectory 25, qualifications 20, salary 15, geography 10. Every card states its reasons and gaps. An optional Claude evaluation adds judgement, and the listing text is treated as untrusted data.
* **Learns from feedback.** Saving, hiding (with a reason) and applying gently adjust future scores. The adjustments can be reset.
* **Drafts cover letters** in the candidate's own style from their CV and a reference letter.
  * Editing modes: regenerate, shorter, more formal, closer to the original, emphasise a skill.
  * Free-form instructions, save as draft, export to PDF, Word or text.
  * A fact-check flags any number or claim that is not in the CV.
  * **Nothing is ever submitted or sent automatically.**
* **Tracks applications** through 12 statuses, with dates, notes, a snapshot of the description, undo and restore.
* **Runs unattended.** A full scan runs daily (default 05:30 America/New_York), with optional incremental scans of priority employers. An optional email digest never repeats a job it has already sent.
* **Reports source health.** It shows each source's last result, errors and the coverage limitations, honestly.

## Quick start (local)

```bash
cd jobfinder
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
mkdir -p private && cp seed/profile.example.json private/profile.json   # then edit it (see docs/INSTALL.md)
.venv/bin/python -m app.cli init
.venv/bin/python -m app.cli create-user yourname
.venv/bin/python -m app.cli serve          # http://127.0.0.1:8080
```

Run the tests with `.venv/bin/python -m pytest -q tests`.

## Documentation

| | |
|---|---|
| [docs/GO-LIVE.md](docs/GO-LIVE.md) | **Start here:** step-by-step guide to putting it online, written for non-technical users |
| [docs/INSTALL.md](docs/INSTALL.md) | Local install, profile format, accounts, API keys |
| [docs/HOSTING.md](docs/HOSTING.md) | Recommended private hosting (Google Compute Engine + Tailscale), alternatives, step-by-step |
| [docs/COSTS.md](docs/COSTS.md) | Hosting, search API and AI costs, with the built-in spending limits |
| [docs/COVERAGE.md](docs/COVERAGE.md) | Which sites are monitored, how, and what is not covered |
| [docs/MAINTENANCE.md](docs/MAINTENANCE.md) | Updates, backups, restore, key rotation, troubleshooting |

## Layout

```
app/            FastAPI app, pipeline, scoring, sources/ (adapters), web/static (UI)
seed/           Employer registry, pay scales, gazetteer, example profile (no personal data)
deploy/         systemd unit and Google Cloud scripts (run only by you, after review)
tests/          pytest suite (uses temporary directories and the example profile)
private/        NOT in git: profile.json and source documents
data/           NOT in git: SQLite database, secrets.env, backups
```
