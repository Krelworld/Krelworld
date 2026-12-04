// A real audit of every item and every button (owner, 4 Dec: "run a real actual item use audit, button audit.
// Utility audit"). Nothing is read off the code: Grozz is put in a situation, the game is asked what it offers, every
// offer is pressed in a game of its own, the world is run on for some seconds, and what happened is the difference
// between that run and the same run with nothing pressed (the sim is deterministic, so the difference is the button).
//
//   npx tsx tools/qa/audit.ts items      every item in his hand, in every situation
//   npx tsx tools/qa/audit.ts buttons    every option offered anywhere, in every outfit
//
// Writes qa-out/audit/<mode>.json and <mode>.md. A button is DEAD if the game refuses it, NOTHING if pressing it
// changes nothing for RUN seconds, SILENT if it has no line saying what it does.
import fs from "node:fs";
import path from "node:path";
import { createGame, stepGame } from "../../src/stadium/game";
import { AREAS, areaAt, setPace } from "../../src/stadium/layout";
import { dispatch } from "../../src/core/verbs";
import { options, personName, type Option } from "../../src/stadium/context";
import { whatItDoes } from "../../src/stadium/outcomes";
import { defOf, ITEM_DEFS, spawnItem } from "../../src/core/items";
import { knockOut } from "../../src/stadium/combat";
import { kill } from "../../src/stadium/knife";
import type { Actor } from "../../src/core/types";
import { SPOTS } from "../../src/stadium/layout";
import { plantSpots } from "../../src/stadium/scheme_special";
import { ballSpots } from "../../src/stadium/balls";
import { roofs } from "../../src/stadium/roofs";
import { windows } from "../../src/stadium/missiles";

type G = ReturnType<typeof createGame>;
const RUN = process.argv[2] === "fight" ? 15 : 8; // seconds the world runs on after a press
const OUT = path.join(process.cwd(), "qa-out", "audit");
fs.mkdirSync(OUT, { recursive: true });

interface Sit { id: string; about: string; play?: boolean; wear?: string; set: (g: G, pc: Actor) => Actor | undefined }
const near = (g: G, pc: Actor, ok: (a: Actor) => boolean): Actor | undefined =>
  Object.values(g.w.state.actors).filter((a) => a.id !== pc.id && !a.dead && !a.hiddenIn && a.downUntil <= g.w.state.tick && ok(a)).sort((p, q) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y))[0];
const beside = (pc: Actor, a: Actor | undefined, d = 0.95): Actor | undefined => { if (a) { pc.x = a.x + d; pc.y = a.y + 0.1; pc.facing = Math.PI; pc.vx = pc.vy = 0; } return a; };
const at = (x: number, y: number) => (_g: G, pc: Actor) => { pc.x = x; pc.y = y; return undefined; };
const put = (pc: Actor, p: { x: number; y: number }) => { pc.x = p.x; pc.y = p.y; pc.vx = pc.vy = 0; return undefined; };
const byItem = (g: G, pc: Actor, def: string) => { const it = Object.values(g.w.state.items).find((i) => i.def === def && i.loc.k === "ground") as any; if (it) put(pc, { x: it.loc.x + 0.7, y: it.loc.y + 0.5 }); return undefined; };
const centre = (id: string) => { const a = AREAS.find((q) => q.id === id)!; return [a.x + a.w / 2, a.y + a.h / 2] as const; };
const job = (...js: string[]) => (a: Actor) => !!a.npc && js.includes(a.npc.job) && !a.seated;

const SITS: Sit[] = [
  { id: "alone", about: "in the pub yard, nobody in reach", set: (g, pc) => { pc.x = -33; pc.y = 73; return undefined; } },
  { id: "fan", about: "beside a fan", set: (g, pc) => beside(pc, near(g, pc, (a) => job("fan", "local")(a) && !a.female)) },
  { id: "woman", about: "beside a woman", set: (g, pc) => beside(pc, near(g, pc, (a) => job("fan", "local")(a) && !!a.female)) },
  { id: "steward", about: "beside a steward on a turnstile", set: (g, pc) => beside(pc, near(g, pc, job("turnstile", "gateguard", "doorguard"))) },
  { id: "police", about: "beside a copper", set: (g, pc) => beside(pc, near(g, pc, job("police"))) },
  { id: "seller", about: "beside a shopkeeper", set: (g, pc) => beside(pc, near(g, pc, job("seller", "barman"))) },
  { id: "dog", about: "beside the dog", set: (g, pc) => beside(pc, near(g, pc, job("dog"))) },
  { id: "body", about: "beside a man he has knocked out", set: (g, pc) => { const a = near(g, pc, job("fan")); if (a) { beside(pc, a); knockOut(g.w, a, pc, true); } return a; } },
  { id: "dead", about: "beside a man he has killed", set: (g, pc) => { const a = near(g, pc, job("fan")); if (a) { beside(pc, a); kill(g.w, a, pc); } return a; } },
  // The places a thing is for (the first run of this stood him near them, not at them, and with the pipes unlooked-at:
  // every pipe and ball row was missing, and the table said so, which is what it is for).
  { id: "pipes_unseen", about: "at the VISITORS pipe, before he has looked at the pipes", set: (g, pc) => put(pc, plantSpots().atAway) },
  { id: "pipe_away", about: "at the VISITORS pipe's hatch", set: (g, pc) => { g.w.state.stadium!.schemes!.special!.clues.pipes = 1; return put(pc, plantSpots().atAway); } },
  { id: "pipe_home", about: "at the HOME pipe's hatch", set: (g, pc) => { g.w.state.stadium!.schemes!.special!.clues.pipes = 1; return put(pc, plantSpots().atHome); } },
  { id: "ball_window", about: "at a window of the ball machine", set: (g, pc) => put(pc, ballSpots().windows[0].stand) },
  { id: "ball_feeder", about: "at the ball feeder's mouth", set: (g, pc) => put(pc, ballSpots().feedStand) },
  { id: "ball_hatch", about: "inside, at the ball hatch", set: (g, pc) => { g.w.state.stadium!.admitted = true; return put(pc, ballSpots().hatchStand); } },
  { id: "staffdoor", about: "at the staff door", set: (g, pc) => { put(pc, SPOTS.staffDoor); return beside(pc, near(g, pc, job("doorguard", "gateguard"))); } },
  { id: "cellar", about: "at the pub's cellar hatch", set: (g, pc) => put(pc, (SPOTS as any).cellar) },
  { id: "pint_ground", about: "a pint standing on the ground beside him", set: (g, pc) => { pc.x = -33; pc.y = 73; spawnItem(g.w.state, "pint", { k: "ground", x: pc.x + 0.6, y: pc.y }); return undefined; } },
  { id: "urn", about: "at the referee's tea urn", set: (g, pc) => { g.w.state.stadium!.admitted = true; return byItem(g, pc, "tea_urn"); } },
  { id: "their_water", about: "at the opposition's water", set: (g, pc) => { g.w.state.stadium!.admitted = true; return byItem(g, pc, "cooler_away"); } },
  { id: "bus", about: "at their team bus", set: (g, pc) => { const b = g.w.state.stadium!.vehicles.bus as any; if (b) put(pc, { x: b.x + 1.2, y: b.y + 1.6 }); return undefined; } },
  { id: "lionel", about: "beside Lionel at Cash Kings", set: (g, pc) => beside(pc, Object.values(g.w.state.actors).find((a) => a.name === "Lionel")) },
  { id: "window", about: "by a window", set: (g, pc) => { const p = windows()[0]; return p ? put(pc, { x: p.x, y: p.y + 4 }) : undefined; } },
  { id: "roof", about: "up on a roof", set: (g, pc) => { const r = roofs()[0]; pc.x = (r.x0 + r.x1) / 2; pc.y = ((r as any).y0 + (r as any).y1) / 2; pc.roof = true as any; pc.roofId = r.id as any; return undefined; } },
  { id: "seat", about: "sat in the stand, match on", play: true, set: (g, pc) => { const a = AREAS.find((q) => (q as any).seats)!; pc.x = a.x + a.w / 2; pc.y = a.y + a.h / 2; dispatch(g.w, { verb: "sit", actor: pc.id }); return undefined; } },
  { id: "pitch_kit", about: "on the pitch in England's kit, match on", play: true, wear: "kit_eng", set: at(0, -4) },
  { id: "pitch_ref", about: "on the pitch as the referee, match on", play: true, wear: "ref_kit", set: at(2, 3) },
  { id: "pitch_plain", about: "on the pitch as himself, match on", play: true, set: at(-3, 5) },
];
const FAN_FAR: Sit = { id: "fan_far", about: "a fan six metres off", set: (g, pc) => { const a = near(g, pc, (q) => job("fan", "local")(q) && !q.female); if (a) { pc.x = a.x + 6; pc.y = a.y; pc.facing = Math.PI; } return a; } };
const CROWD: Sit = { id: "crowd", about: "eight metres from the turnstile queue", set: (g, pc) => { const a = near(g, pc, job("turnstile")); if (a) { pc.x = a.x; pc.y = a.y + 8; pc.facing = -Math.PI / 2; } return a; } };
// For the button sweep: every area's middle, in his own clothes and in each outfit that changes what he may do.
const OUTFITS = [undefined, "hivis", "police_uniform", "kit_eng", "ref_kit", "chef_whites", "overalls", "mascot_suit", "dress"];

const BASES = new Map<boolean, { g: G; snap: unknown }>(), LISTENERS: (() => void)[] = [];
function fresh(sit: Sit, held?: string): { g: G; pc: Actor; target?: Actor; item?: string } {
  // (One game before the match and one with it on, each run up once and put back from a copy for every press, the way
  // the game's own checkpoints do it: building the day again for every press took minutes an item.)
  setPace({ kickoffAt: sit.play ? 15 : 540, calm: true, soft: false });
  let b = BASES.get(!!sit.play);
  if (!b) {
    const g0 = createGame("audit");
    for (let i = 0; i < 90; i++) stepGame(g0);
    if (sit.play) for (let i = 0; i < 60 * 240 && g0.w.state.match!.phase === "pre"; i++) stepGame(g0);
    if (sit.play) for (let i = 0; i < 60 * 20; i++) stepGame(g0);
    b = { g: g0, snap: structuredClone(g0.w.state) }; BASES.set(!!sit.play, b);
  }
  for (const off of LISTENERS.splice(0)) off();
  b.g.w.state = structuredClone(b.snap) as typeof b.g.w.state;
  const g = b.g, s = g.w.state, st = s.stadium!, pc = s.actors[st.pc];
  if (sit.wear) spawnItem(s, sit.wear, { k: "worn", a: pc.id, slot: (ITEM_DEFS[sit.wear].slot ?? "outer") as any });
  pc.money = Math.max(pc.money, 200);
  const target = sit.set(g, pc);
  let item: string | undefined;
  if (held) item = spawnItem(s, held, { k: "hand", a: pc.id }).id;
  stepGame(g); // let rules notice where he is
  return { g, pc, target, item };
}

const sig = (o: Option) => `${o.action ? o.action.verb + ":" + (o.action.arg ?? "") : "sheet:" + o.sheet!.kind}|${o.label}`;
function snap(g: G, pc: Actor, target?: Actor): Record<string, string> {
  const s = g.w.state, st = s.stadium!, tick = s.tick, nm = (id?: string | null) => (id && s.items[id] ? s.items[id].def : "-");
  const fx = (a: Actor) => Object.entries(a.effects ?? {}).filter(([, v]) => typeof v === "number" ? v > tick : !!v).map(([k]) => k).sort().join(",");
  const acts = Object.values(s.actors);
  const o: Record<string, string> = {
    money: String(pc.money), hand: nm(pc.hand), pockets: pc.pockets.map(nm).sort().join(","), worn: Object.values(pc.worn).map(nm).sort().join(","),
    effects: fx(pc), where: areaAt(pc.x, pc.y).id, seated: String(!!pc.seated), hidden: String(pc.hiddenIn ?? ""), down: String(pc.downUntil > tick), hurt: String((pc as any).hp ?? pc.hurt ?? ""),
    custody: String(!!st.custody), ending: String(st.ending ? (st.ending as any).kind ?? "yes" : ""), score: s.match!.score.join("-"),
    flags: Object.keys(st.flags).filter((k) => !k.startsWith("said:")).sort().join(","),
    downCount: String(acts.filter((a) => a.downUntil > tick && !a.dead).length), deadCount: String(acts.filter((a) => a.dead).length),
    alerted: String(acts.filter((a) => a.npc && a.npc.target === pc.id && a.npc.mode !== "routine").length),
    grudges: String(acts.filter((a) => a.npc?.grudge?.[pc.id]).length),
    suspicion: acts.reduce((t, a) => t + (a.npc?.sus?.[pc.id] ?? 0), 0).toFixed(1),
    groundItems: String(Object.values(s.items).filter((i) => i.loc.k === "ground").length),
  };
  if (target) Object.assign(o, { t_down: String(target.downUntil > tick), t_dead: String(!!target.dead), t_hand: nm(target.hand), t_pockets: target.pockets.map(nm).sort().join(","), t_worn: Object.values(target.worn).map(nm).sort().join(","), t_effects: fx(target), t_mode: String(target.npc?.mode ?? ""), t_money: String(target.money), t_hidden: String(target.hiddenIn ?? ""), t_metres_off: String(Math.round(Math.hypot(target.x - pc.x, target.y - pc.y))), his_health: String((st as any).health ?? "") });
  return o;
}
function evKey(e: any): string {
  if (e.type === "say") return `say "${String(e.text).slice(0, 60)}"`;
  if (e.type === "chain") return `chain ${e.links?.at?.(-1) ?? ""}`;
  if (e.type === "action_failed") return `action_failed ${e.reason}`;
  const extra = ["what", "kind", "rig", "cause", "mission", "short", "text", "title", "reason", "state"].filter((k) => typeof e[k] === "string").map((k) => `${k}=${String(e[k]).slice(0, 40)}`).join(" ");
  return `${e.type}${extra ? " " + extra : ""}`;
}
/** Run the situation with and without the press; what differs is what the button did. */
type Make = (f: ReturnType<typeof fresh>) => import("../../src/core/types").Action | null;
function press(sit: Sit, held: string | undefined, want: string | Make): { ok: boolean; reason?: string; events: string[]; changes: string[] } {
  const run = (act: boolean) => {
    const f = fresh(sit, held), evs: string[] = [];
    LISTENERS.push(f.g.w.bus.on((e: any) => evs.push(evKey(e))));
    let res: { ok: boolean; reason?: string } = { ok: true };
    if (act && typeof want !== "string") {
      const a = want(f);
      if (!a) return { res: { ok: false, reason: "nothing to press" }, evs, sn: snap(f.g, f.pc, f.target) };
      res = dispatch(f.g.w, a) as any;
    } else if (act) {
      const o = options(f.g.w, f.pc, f.target?.id ?? null).find((q) => sig(q) === want) ?? options(f.g.w, f.pc, null).find((q) => sig(q) === want);
      if (!o?.action) return { res: { ok: false, reason: "not offered on the replay" }, evs, sn: snap(f.g, f.pc, f.target) };
      res = dispatch(f.g.w, o.action) as any;
    }
    for (let i = 0; i < RUN * 60 && !f.g.w.state.stadium!.ending; i++) stepGame(f.g);
    return { res, evs, sn: snap(f.g, f.pc, f.target) };
  };
  const b = run(false), a = run(true);
  const count = (xs: string[]) => { const m = new Map<string, number>(); for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); return m; };
  const cb = count(b.evs), ca = count(a.evs), events: string[] = [];
  for (const [k, n] of ca) { const d = n - (cb.get(k) ?? 0); if (d > 0) events.push(d > 1 ? `${k} ×${d}` : k); }
  const changes = Object.keys(a.sn).filter((k) => a.sn[k] !== b.sn[k]).map((k) => {
    if (k !== "flags") return `${k}: ${b.sn[k] || "-"} → ${a.sn[k] || "-"}`;
    const fb = new Set(b.sn[k].split(",")), fa = new Set(a.sn[k].split(","));
    return `flags: ${[...fa].filter((x) => !fb.has(x)).map((x) => "+" + x).concat([...fb].filter((x) => !fa.has(x)).map((x) => "-" + x)).join(" ")}`;
  });
  // (At most three things said, and ten things in all: the table is for reading.)
  let said = 0; const short = events.filter((e) => !e.startsWith("say ") || said++ < 3).slice(0, 10);
  return { ok: a.res.ok, reason: a.res.reason, events: short, changes };
}
interface Row { sit: string; held?: string; wear?: string; where?: string; label: string; verb: string; main: boolean; priority: number; says: string; verdict: string; reason?: string; events: string[]; changes: string[] }
function offered(f: ReturnType<typeof fresh>): Option[] {
  const seen = new Set<string>(), out: Option[] = [];
  for (const o of [...options(f.g.w, f.pc, null), ...(f.target ? options(f.g.w, f.pc, f.target.id) : [])]) if (!seen.has(sig(o))) { seen.add(sig(o)); out.push(o); }
  return out;
}
function rowFor(sit: Sit, held: string | undefined, f: ReturnType<typeof fresh>, o: Option, all: Option[]): Row {
  const main = all.find((q) => q.priority > 0), says = whatItDoes(f.g.w, f.pc, o);
  const base: Row = { sit: sit.id, held, wear: sit.wear, label: o.label, verb: o.action ? `${o.action.verb}${o.action.arg ? ":" + o.action.arg : ""}` : `sheet:${o.sheet!.kind}`, main: main === o, priority: o.priority, says, verdict: "ok", events: [], changes: [] };
  if (!o.action) { base.verdict = "sheet"; return base; }
  const r = press(sit, held, sig(o));
  base.events = r.events; base.changes = r.changes; base.reason = r.reason;
  base.verdict = !r.ok ? "DEAD" : r.events.filter((e) => !e.startsWith("action")).length === 0 && r.changes.length === 0 ? "NOTHING" : "ok";
  if (!says && base.verdict !== "DEAD") base.verdict += " SILENT";
  return base;
}

const mode = process.argv[2] ?? "items", rows: Row[] = [];
if (mode === "items") {
  // What each situation offers with empty hands: an item's own uses are what is added to that.
  const baseSigs = new Map<string, Set<string>>();
  for (const sit of SITS) baseSigs.set(sit.id, new Set(offered(fresh(sit)).map(sig)));
  const pressedOk = new Map<string, Row>();
  const defs = Object.keys(ITEM_DEFS).filter((d) => !process.argv[3] || process.argv[3].split(",").includes(d));
  for (const def of defs) {
    let n = 0;
    for (const sit of SITS) {
      let f: ReturnType<typeof fresh>;
      try { f = fresh(sit, def); } catch (e) { rows.push({ sit: sit.id, held: def, label: "(could not be put in his hand)", verb: "-", main: false, priority: 0, says: "", verdict: "ERROR", reason: String(e).slice(0, 80), events: [], changes: [] }); continue; }
      const all = offered(f), mine = all.filter((o) => (!baseSigs.get(sit.id)!.has(sig(o)) || o.action?.item === f.item) && (o.action?.target?.k !== "actor" || !f.target || o.action.target.id === f.target.id) && (o.action?.target?.k !== "actor" || !!f.target));
      for (const o of mine) {
        // (The same button for the same thing, already pressed off the pitch and found to work, is not pressed again in
        // every other place: it is listed as offered there. On the pitch everything is pressed: the same button does
        // other things there.)
        const k = `${def}|${o.action?.verb}:${o.action?.arg ?? ""}|${o.label}`, prev = pressedOk.get(k);
        if (prev && !sit.play) { rows.push({ ...prev, sit: sit.id, verdict: "offered", events: [], changes: [], main: all.find((q) => q.priority > 0) === o }); n++; continue; }
        try { const r = rowFor(sit, def, f, o, all); rows.push(r); n++; if (r.verdict.startsWith("ok") && !sit.play) pressedOk.set(k, r); continue; } catch (e) { rows.push({ sit: sit.id, held: def, label: o.label, verb: o.action?.verb ?? "sheet", main: false, priority: o.priority, says: "", verdict: "CRASH", reason: String((e as Error).stack).slice(0, 300), events: [], changes: [] }); n++; continue; }
      }
      for (const o of [] as Option[]) { try { rows.push(rowFor(sit, def, f, o, all)); n++; } catch (e) { rows.push({ sit: sit.id, held: def, label: o.label, verb: o.action?.verb ?? "sheet", main: false, priority: o.priority, says: "", verdict: "CRASH", reason: String((e as Error).stack ?? e).slice(0, 300), events: [], changes: [] }); } }
    }
    // What the screen does with a thing by itself, with no button from the game: eaten or drunk from the bag, thrown at
    // a man (fight mode, or "Throw it" and a tap), put down for the dog. Tried for every thing; a refusal is not a
    // fault (a hat can't be eaten), so only the ones that go through are rows.
    const direct: [string, string, string, Make][] = [
      ["alone", "(bag) Eat or drink it", "consume", (f) => ({ verb: "consume", actor: f.pc.id, item: f.item })],
      ["fan_far", "(fight) Throw it at a man six metres off", "throw", (f) => f.target ? ({ verb: "throw", actor: f.pc.id, item: f.item, dirX: f.target.x - f.pc.x, dirY: f.target.y - f.pc.y, dist: Math.hypot(f.target.x - f.pc.x, f.target.y - f.pc.y), arg: "hard" }) : null],
      ["crowd", "(bag) Throw it into a crowd", "throw", (f) => f.target ? ({ verb: "throw", actor: f.pc.id, item: f.item, dirX: f.target.x - f.pc.x, dirY: f.target.y - f.pc.y, dist: Math.hypot(f.target.x - f.pc.x, f.target.y - f.pc.y) }) : null],
      ["dog", "(bag, held) Put it down by the dog", "drop", (f) => ({ verb: "drop", actor: f.pc.id, item: f.item })],
      ...(def === "burner" ? ["wife", "dealer", "bomb"].map((who): [string, string, string, Make] => ["alone", `(phone) Call: ${who}`, `call:${who}`, (f) => ({ verb: "call", actor: f.pc.id, arg: who, item: f.item })]) : []),
    ];
    for (const [sid, label, verb, make] of direct) {
      const sit = sid === "fan_far" ? FAN_FAR : sid === "crowd" ? CROWD : SITS.find((q) => q.id === sid)!;
      try {
        const r = press(sit, def, make);
        if (!r.ok) continue;
        const nothing = r.events.filter((e) => !e.startsWith("action")).length === 0 && r.changes.length === 0;
        if (verb === "drop" && !r.events.some((e) => !/^action|^say/.test(e)) ) continue; // put down and nothing came of it: not a use
        rows.push({ sit: sit.id, held: def, label, verb, main: false, priority: 0, says: "(no button: the screen does it)", verdict: nothing ? "NOTHING" : "ok", events: r.events, changes: r.changes }); n++;
      } catch (e) { rows.push({ sit: sit.id, held: def, label, verb, main: false, priority: 0, says: "", verdict: "CRASH", reason: String((e as Error).stack).slice(0, 300), events: [], changes: [] }); n++; }
    }
    if (!n) rows.push({ sit: "-", held: def, label: "(nothing offered for it anywhere)", verb: "-", main: false, priority: 0, says: "", verdict: "NO USE", events: [], changes: [] });
    process.stderr.write(`${def} ${n}\n`);
  }
} else if (mode === "fight") {
  // What the fist does that is not a button from the game (fight mode presses these itself): a punch, the arm, the
  // leg, the boot; on a man on his feet and on a man already down; and each again fifteen seconds on, to see what
  // it changed about him (does a man with a broken arm hit back? does one with a broken leg get up?).
  const sits = [SITS.find((q) => q.id === "fan")!, SITS.find((q) => q.id === "body")!, SITS.find((q) => q.id === "steward")!, SITS.find((q) => q.id === "police")!];
  const moves: [string, string, Make][] = [
    ["Punch him", "strike", (f) => f.target ? ({ verb: "strike", actor: f.pc.id, target: { k: "actor", id: f.target.id } }) : null],
    ["Haymaker", "strike:haymaker", (f) => f.target ? ({ verb: "strike", actor: f.pc.id, target: { k: "actor", id: f.target.id }, arg: "haymaker" }) : null],
    ["Snap his arm", "snap:arm", (f) => f.target ? ({ verb: "snap", actor: f.pc.id, target: { k: "actor", id: f.target.id }, arg: "arm" }) : null],
    ["Snap his leg", "snap:leg", (f) => f.target ? ({ verb: "snap", actor: f.pc.id, target: { k: "actor", id: f.target.id }, arg: "leg" }) : null],
    ["Stamp on his head", "finish", (f) => f.target ? ({ verb: "finish", actor: f.pc.id, target: { k: "actor", id: f.target.id } }) : null],
  ];
  for (const sit of sits) for (const [label, verb, make] of moves) {
    try {
      const r = press(sit, undefined, make);
      rows.push({ sit: sit.id, label, verb, main: false, priority: 0, says: "(fight mode: the fist does it)", verdict: !r.ok ? "DEAD" : "ok", reason: r.reason, events: r.events, changes: r.changes, where: sit.about });
    } catch (e) { rows.push({ sit: sit.id, label, verb, main: false, priority: 0, says: "", verdict: "CRASH", reason: String((e as Error).stack).slice(0, 300), events: [], changes: [] }); }
  }
} else {
  // Every area's middle, in each outfit, before the match and during it; and each situation above with empty hands.
  const seen = new Set<string>();
  const sweep: Sit[] = [...SITS];
  for (const play of [false, true]) for (const wear of OUTFITS) for (const a of AREAS) {
    const [x, y] = centre(a.id);
    sweep.push({ id: `${a.id}${play ? " (match on)" : ""}`, about: a.name, play, wear, set: at(x, y) });
  }
  for (const sit of sweep) {
    let f: ReturnType<typeof fresh>;
    try { f = fresh(sit); } catch { continue; }
    const all = offered(f);
    for (const o of all) {
      // (One press of each distinct button: the same label for the same verb in another place is the same button.)
      const k = `${o.action?.verb ?? o.sheet?.kind}|${o.label.replace(/\b[A-Z][a-z]+ [A-Z]\b|£\d+|\d+/g, "#")}|${sit.wear ?? ""}`;
      const k0 = k.replace(/\|[^|]*$/, "");
      if (seen.has(k0)) continue; seen.add(k0);
      try { const r = rowFor(sit, undefined, f, o, all); r.where = sit.about; rows.push(r); } catch (e) { rows.push({ sit: sit.id, wear: sit.wear, label: o.label, verb: o.action?.verb ?? "sheet", main: false, priority: o.priority, says: "", verdict: "CRASH", reason: String((e as Error).stack ?? e).slice(0, 300), events: [], changes: [] }); }
    }
    process.stderr.write(`${sit.id} ${sit.wear ?? ""} ${all.length}\n`);
  }
}
fs.writeFileSync(path.join(OUT, `${mode}.json`), JSON.stringify(rows, null, 1));
const md: string[] = [`# ${mode === "items" ? "Every item, in his hand, in every situation" : mode === "fight" ? "What the fist does" : "Every button offered anywhere"}`, "",
  `Each row is one press in a game of its own, run on for ${RUN} s and compared with the same game with nothing pressed.`,
  "DEAD: the game refused it. NOTHING: nothing changed. SILENT: no line saying what it does. MAIN: it was the big button.",
  "offered: the same button, already pressed for this thing in another place off the pitch, was on offer here too (not pressed again).", ""];
const tally: Record<string, number> = {}; for (const r of rows) for (const v of r.verdict.split(" ")) tally[v] = (tally[v] ?? 0) + 1;
md.push(`Rows: ${rows.length}. ${Object.entries(tally).map(([k, v]) => `${k} ${v}`).join(", ")}.`, "");
const groups = new Map<string, Row[]>(); for (const r of rows) { const k = mode === "items" ? `${r.held} (${ITEM_DEFS[r.held!]?.name ?? r.held})` : r.verb.split(":")[0]; (groups.get(k) ?? groups.set(k, []).get(k)!).push(r); }
for (const [k, rs] of groups) {
  md.push(`## ${k}`);
  const merged: (Row & { sits: string[] })[] = [];
  for (const r of rs) { const m = merged.find((q) => q.verb === r.verb && q.verdict === r.verdict && q.says === r.says && q.main === r.main && q.wear === r.wear); if (m && mode === "items") m.sits.push(r.sit); else merged.push({ ...r, sits: [r.sit] }); }
  for (const r of merged.map((q) => ({ ...q, sit: q.sits.join(", ") }))) md.push(`- [${r.verdict}]${r.main ? " MAIN" : ""} *${r.sit}${r.wear ? ", in " + r.wear : ""}*: **${r.label}** (${r.verb}, p${r.priority})${r.says ? ` — says: "${r.says}"` : ""}${r.reason ? ` — refused: ${r.reason}` : ""}${r.events.length ? ` — happened: ${r.events.join("; ")}` : ""}${r.changes.length ? ` — changed: ${r.changes.join("; ")}` : ""}`);
  md.push("");
}
fs.writeFileSync(path.join(OUT, `${mode}.md`), md.join("\n"));
console.log(md.slice(0, 6).join("\n"));
