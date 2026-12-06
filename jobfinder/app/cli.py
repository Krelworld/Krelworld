"""Command-line administration.

    python -m app.cli init                 create/upgrade the database and seed the employer registry
    python -m app.cli create-user NAME     create a login (prompts for the password)
    python -m app.cli refresh [KEY ...]    run a refresh now (optionally only the given source keys)
    python -m app.cli sources              list sources and their last status
    python -m app.cli backup               write a compressed backup to data/backups
    python -m app.cli serve                start the web server (same as `uvicorn app.main:app`)
"""
from __future__ import annotations

import argparse
import getpass
import json
import logging
import sys


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="jobfinder")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("init")
    cu = sub.add_parser("create-user")
    cu.add_argument("username")
    cu.add_argument("--display-name")
    cu.add_argument("--tailscale-login", help="Tailscale login (e.g. name@example.com) allowed to sign in without a password")
    cu.add_argument("--password-stdin", action="store_true")
    rf = sub.add_parser("refresh")
    rf.add_argument("keys", nargs="*")
    rf.add_argument("--kind", default="manual", choices=["manual", "scheduled", "incremental"])
    sub.add_parser("sources")
    sub.add_parser("backup")
    sub.add_parser("coverage", help="print a Markdown coverage report (docs/COVERAGE.md) from the latest results")
    sv = sub.add_parser("serve")
    sv.add_argument("--host", default="127.0.0.1")
    sv.add_argument("--port", type=int, default=8080)
    args = ap.parse_args(argv)

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)
    from . import config, db, registry
    config.ensure_dirs()
    db.init()

    if args.cmd == "init":
        print(json.dumps(registry.seed()))
        from . import exclusions, profile
        exclusions.seed_from_profile(profile.load())
        print("Database ready at", config.DB_PATH, "| profile:", "EXAMPLE (add private/profile.json)" if profile.is_example() else "private")
    elif args.cmd == "create-user":
        from . import auth
        pw = sys.stdin.readline().rstrip("\n") if args.password_stdin else getpass.getpass("Password (min 10 chars): ")
        auth.create_user(args.username, pw, display_name=args.display_name, tailscale_login=args.tailscale_login)
        print("User created:", args.username)
    elif args.cmd == "refresh":
        registry.seed()
        from . import pipeline
        rid = pipeline.run(kind=args.kind, only=args.keys or None)
        row = db.q1("SELECT status, stats, error FROM runs WHERE id=?", (rid,)) if rid else None
        print("run", rid, row["status"] if row else "skipped (another refresh is running)")
        if row:
            print(json.dumps(db.unj(row["stats"], {}), indent=1)[:4000])
            if row["error"]:
                print(row["error"][-1500:])
    elif args.cmd == "sources":
        for s in db.q("SELECT key, enabled, last_status, last_count, last_relevant, last_error FROM sources ORDER BY priority, key"):
            print(f"{s['key'][:48]:48} {'on ' if s['enabled'] else 'off'} {str(s['last_status']):14} "
                  f"{str(s['last_count']):>5} {str(s['last_relevant']):>4} {(s['last_error'] or '')[:70]}")
    elif args.cmd == "coverage":
        print(coverage_report())
    elif args.cmd == "backup":
        from . import scheduler
        print(scheduler.backup_now())
    elif args.cmd == "serve":
        import uvicorn
        uvicorn.run("app.main:app", host=args.host, port=args.port, proxy_headers=True, forwarded_allow_ips="127.0.0.1")
    return 0


def coverage_report() -> str:
    """Markdown report of what is monitored, built from the registry and the most recent source results."""
    from datetime import date

    from . import db, registry
    srcs = [dict(r) for r in db.q("SELECT * FROM sources")]
    emps = [dict(r) for r in db.q("SELECT * FROM employers WHERE enabled=1 ORDER BY name")]
    SECT = {"k12": "K-12", "higher_ed": "Higher ed", "government": "Government", "nonprofit": "Nonprofit",
            "healthcare_admin": "Healthcare admin"}
    cell = lambda v: str(v if v is not None else "").replace("|", "/").replace("\n", " ")
    rows = {"monitored": [], "failing": [], "pending": [], "disabled": [], "covered": [], "unmonitored": []}
    for e in emps:
        cov = registry.coverage(e, srcs)
        rows[cov["state"]].append((e, cov))
    out = [f"# Coverage report", "",
           f"Generated {date.today().isoformat()} by `python -m app.cli coverage` from the employer registry and the most "
           "recent scan. The same information is live in the app under **Source Health** and **Employer Directory**.", "",
           "A site is listed as *monitored* only if its integration ran successfully at the last check.", "",
           "| State | Employers |", "|---|---|"]
    labels = {"monitored": "Monitored directly (worked at last check)", "failing": "Integration failed at last check",
              "pending": "Integration configured, not yet checked", "disabled": "Integration available but switched off",
              "covered": "Covered through a shared board (SchoolSpring, AISNE, State/Commonwealth portals…)",
              "unmonitored": "Not monitored (reason given)"}
    out += [f"| {labels[k]} | {len(v)} |" for k, v in rows.items() if v]
    out += ["", "## Job boards and aggregators", "", "| Source | Method | Last status | Listings | Relevant |", "|---|---|---|---|---|"]
    for s in sorted((s for s in srcs if s["kind"] in ("board", "aggregator")), key=lambda s: (s["kind"], s["name"])):
        st = s["last_status"] or ("needs API key" if s["kind"] == "aggregator" else "not yet run")
        if s["last_error"] and "not configured" in s["last_error"]:
            st = "needs API key"
        out.append(f"| {cell(s['name'])} | {s['adapter']} | {cell(st if s['enabled'] else 'disabled')} | "
                   f"{cell(s['last_count'])} | {cell(s['last_relevant'])} |")
    by_emp = {s["employer_id"]: s for s in srcs if s["employer_id"]}
    for k in ("monitored", "failing", "pending", "disabled"):
        if not rows[k]:
            continue
        out += ["", f"## {labels[k]}", "", "| Employer | Sector | Location | Platform | Listings | Relevant |" +
                (" Error |" if k == "failing" else ""), "|---|---|---|---|---|---|" + ("---|" if k == "failing" else "")]
        for e, cov in rows[k]:
            s = by_emp.get(e["id"], {})
            line = (f"| {cell(e['name'])} | {SECT.get(e['sector'], e['sector'])} | {cell(', '.join(x for x in (e['city'], e['state']) if x))} | "
                    f"{cell(s.get('adapter'))} | {cell(s.get('last_count'))} | {cell(s.get('last_relevant'))} |")
            if k == "failing":
                line += f" {cell((s.get('last_error') or '')[:120])} |"
            out.append(line)
    if rows["covered"]:
        out += ["", f"## {labels['covered']}", "", "| Employer | Sector | Covered by |", "|---|---|---|"]
        out += [f"| {cell(e['name'])} | {SECT.get(e['sector'], e['sector'])} | {cell(c['label'])} |" for e, c in rows["covered"]]
    if rows["unmonitored"]:
        out += ["", f"## {labels['unmonitored']}", "", "| Employer | Sector | Reason |", "|---|---|---|"]
        out += [f"| {cell(e['name'])} | {SECT.get(e['sector'], e['sector'])} | {cell(c['label'])} |" for e, c in rows["unmonitored"]]
    out += ["", "## Known limitations", "", "| Source | Status | Detail |", "|---|---|---|"]
    out += [f"| {cell(l['source'])} | {cell(l['status'])} | {cell(l['detail'])} |" for l in registry.LIMITATIONS]
    return "\n".join(out) + "\n"


if __name__ == "__main__":
    raise SystemExit(main())
