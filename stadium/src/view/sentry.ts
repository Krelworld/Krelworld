// The error service (Sentry). Only what's needed: no performance tracing, no session replay, and none
// of the integrations that wrap the browser's timers, events, fetch or console (this game already
// answers fetch and XHR from its packs, and a phone build is no place for a second layer of wrapping).
// The trail of what led up to a fault comes from health.ts, which sends it along with each report.
//
// The address (DSN) is set at build time: `SENTRY_DSN=... node build.mjs`, or the one line in
// `stadium/sentry.dsn`. A DSN is a public address for sending reports, not a secret. With none set,
// nothing here runs and reports stay on the phone (menu, Diagnostics).
import { BrowserClient, defaultStackParser, makeFetchTransport, getCurrentScope, dedupeIntegration, linkedErrorsIntegration, httpContextIntegration, captureException, captureMessage, withScope } from "@sentry/browser";
import type { Report } from "./health";

declare const __SENTRY_DSN__: string;

/** Reports are sent from the published game only (or with `?sentry` on the address, for a deliberate test):
 *  a build opened locally, and every scripted QA session, keeps its faults to itself. */
export function sentryOn(): boolean {
  if (typeof __SENTRY_DSN__ !== "string" || !__SENTRY_DSN__.length) return false;
  return /\.github\.io$/.test(location.hostname) || new URLSearchParams(location.search).has("sentry");
}
/** What each kind of jam is called in the issue list (a jam has no exception of its own to be named after). */
const NAMES: Record<string, string> = { pause: "StrandedPause", loop: "FrameLoopStopped", sim: "SimStalled", call: "CallStalled", scene: "CutsceneStuck", audio: "AudioDecodeStalled", gfx: "SheetWithoutCardCopy", unstick: "UnstuckByHand", died: "PageDied" };

/** Start it (if there is an address) and return where reports go. */
export function startSentry(build: string): ((r: Report, err?: unknown) => void) | null {
  if (!sentryOn()) return null;
  const client = new BrowserClient({
    dsn: __SENTRY_DSN__,
    release: `knockout-day@${build.replace(/[^0-9A-Za-z]+/g, "-")}`,
    environment: /github\.io$/.test(location.hostname) ? "live" : "dev",
    transport: makeFetchTransport,
    stackParser: defaultStackParser,
    integrations: [dedupeIntegration(), linkedErrorsIntegration(), httpContextIntegration()],
    tracesSampleRate: 0,
    maxBreadcrumbs: 40,
  });
  getCurrentScope().setClient(client);
  client.init();
  let sent = 0;
  return (r, err) => {
    // A cap for one session: a fault that repeats every frame must not become a flood.
    if (++sent > 25) return;
    withScope((scope) => {
      scope.setTag("kind", r.kind);
      scope.setTag("build", build);
      scope.setExtra("tick", r.tick);
      scope.setExtra("state", r.state);
      scope.setExtra("trail", r.crumbs.map((c) => `${(c.at / 1000).toFixed(1)}s ${c.k}${c.d ? `(${c.d})` : ""}`));
      // Jams of one kind are one issue, whatever the numbers in the message.
      scope.setFingerprint([r.kind, r.msg.replace(/\d+/g, "#")]);
      if (err instanceof Error) { captureException(err); return; }
      if (!NAMES[r.kind]) { captureMessage(`${r.kind}: ${r.msg}`, "error"); return; }
      scope.setLevel("warning");
      const jam = new Error(r.msg); jam.name = NAMES[r.kind];
      captureException(jam);
    });
  };
}
