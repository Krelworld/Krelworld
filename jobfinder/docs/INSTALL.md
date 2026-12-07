# Installation and configuration

## Requirements

* Python 3.11 or newer (developed on 3.13). About 300 MB RAM while a scan runs. A few hundred MB of disk.
* Outbound HTTPS. No inbound ports: the app listens on `127.0.0.1` only.

## 1. Install

```bash
git clone --depth 1 --single-branch -b claude/andrea-job-finder-0y245l https://github.com/Krelworld/Krelworld.git && cd Krelworld/jobfinder
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

## 2. Private files (never committed)

The repository is public. Everything personal lives in two folders that `.gitignore` excludes:

| Path (default) | Override with | Contents |
|---|---|---|
| `private/profile.json` | `JOBFINDER_PRIVATE_DIR` | Candidate profile, CV text, reference letter, style notes, previous applications |
| `data/jobfinder.db` | `JOBFINDER_DATA_DIR` | All jobs, scores, letters, applications, users, AI usage |
| `data/secrets.env` | `JOBFINDER_SECRETS` | API keys and SMTP credentials (mode 600) |
| `data/backups/` | | Daily compressed database backups (mode 600) |

Copy `seed/profile.example.json` to `private/profile.json` and replace the fictional content. Then run `chmod 600 private/profile.json`.

The profile has these fields:

| Field | Used for |
|---|---|
| `name`, `contact` | Cover-letter heading only. Never sent to job-search providers. |
| `home.lat`, `home.lon` | Centre for distance and commute. |
| `education`, `experience`, `skills` | Rule-based scoring and the letter fact-check. |
| `not_held` | Qualifications the candidate does **not** have. Letters must never claim them, and listings that require them are marked as barriers. |
| `career_goal`, `ai_profile` | A short anonymised summary. This is the only profile text sent to the AI for job evaluation. |
| `cv_text`, `reference_letter`, `style_notes` | Cover-letter generation: content and voice. |
| `letter_blocks` | Paragraphs for the no-AI template letter. Placeholders: `{title}`, `{employer}`, `{focus}`, `{relationship_focus}`. |
| `applications_seed` | Applications already submitted. They become permanent exclusions on `init`. Each has employer, aliases, title, requisition_id and urls. |
| `evidence` | Optional. Maps each experience label to a short phrase, e.g. `"Student advising": "she advises students daily at …"`. These phrases appear in a job's "reasons". |

The profile can also be edited later in **Settings → Profile** in the app.

## 3. Initialise and create a sign-in

```bash
.venv/bin/python -m app.cli init                 # creates the database, loads the employer registry and exclusions
.venv/bin/python -m app.cli create-user yourname # asks for a password (minimum 10 characters)
```

Run `create-user` again with the same name to change a password. You can create more than one account, for example one for the candidate and one for a helper.

## 4. Run

```bash
.venv/bin/python -m app.cli serve        # http://127.0.0.1:8080  (also starts the scheduler)
.venv/bin/python -m app.cli refresh      # one full scan from the command line
.venv/bin/python -m app.cli sources      # status of every source
.venv/bin/python -m app.cli backup       # backup now
```

The first full scan takes about an hour, because it opens every relevant listing once to read the full description (about 9,500 listings from 125 sources were checked in testing). Later scans only fetch what is new or changed, and finish much faster.

## 5. API keys (all optional)

Enter keys in **Settings → API keys**. They are written to `data/secrets.env` with mode 600, are never shown again, and are never included in exports. Environment variables with the same names also work.

| Key(s) | Unlocks | Where to get it |
|---|---|---|
| `ANTHROPIC_API_KEY` | AI evaluation of promising listings, and AI cover letters (a template letter works without it) | console.anthropic.com |
| `ADZUNA_APP_ID`, `ADZUNA_APP_KEY` | Adzuna search (aggregates many boards, including Indeed-sourced listings) | developer.adzuna.com (free tier) |
| `USAJOBS_API_KEY`, `USAJOBS_USER_AGENT_EMAIL` | Federal jobs | developer.usajobs.gov (free) |
| `SERPAPI_KEY` | Google Jobs results, which cover LinkedIn, Indeed, Glassdoor and others indirectly | serpapi.com (free tier: about 100 searches a month) |
| `JSEARCH_API_KEY` | JSearch (RapidAPI), also Google-Jobs-based | rapidapi.com |
| `JOOBLE_API_KEY` | Jooble aggregator | jooble.org/api/about |
| `CAREERONESTOP_USER_ID`, `CAREERONESTOP_TOKEN` | CareerOneStop / National Labor Exchange | careeronestop.org web API |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Email digest (e.g. a Gmail app password) | your email provider |

Search APIs receive **only search keywords and a location**. They never receive the CV, name or contact details.

## 6. Settings worth reviewing

All of these are in **Settings**:

* **Search criteria:** salary band, preferred and maximum distance, whether remote jobs are included, and the minimum score shown.
* **Score weights:** these must add up to 100. Changing them rescores every job.
* **Schedule:** the daily scan time (America/New_York) and incremental scans.
* **AI:** on/off, models, monthly budget (default $15), and a daily limit on evaluations.
* **Digest:** recipient, minimum score and frequency. Use the preview to check it before enabling.
* **Sign-in:** session length, and the "trust Tailscale identity" option, which signs in automatically on your own tailnet. It only takes effect behind `tailscale serve` on the same machine.
