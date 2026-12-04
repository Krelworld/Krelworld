// Sound: one crowd bed that changes with where you are, plus one-shot effects and voices.
// Audio can only start after a tap on phones, so nothing loads until unlock().

export const CLIPS = [
  "crowd_loop", "goal_roar", "groan", "boo", "whistle", "whistle_end", "kick", "splat", "punch", "chime", "horn", "flare",
  "tannoy_welcome", "tannoy_pitch", "tannoy_2min", "tannoy_teams", "tannoy_cleaner", "tannoy_flares", "tannoy_lorry",
  "stw_oi", "stw_out", "stw_pal", "stw_coming", "stw_wriggle", "stw_staff",
  "tannoy_welcome_sf", "tannoy_cameras", "tannoy_supervisor", "bark",
  "fire_alarm", "wall_crash", "tannoy_delay_late", "tannoy_delay_ref", "tannoy_delay_pitch", "tannoy_delay_safety", "tannoy_delay_again",
  "tannoy_alarm", "tannoy_breach", "tannoy_forfeit",
  "gunshot", "dog_maul", "scream", "tannoy_incident", "armed_police", "stw_knife",
  "pit_growl", "pit_bark", "pit_gnash",
  "idea_1", "idea_2", "idea_3", "idea_4", "idea_5", "idea_6",
  "kaching", "bag", "wear", "munch", "gulp", "nope", "tap", "pickup",
  "hit1", "hit2", "hit3", "whoosh", "bodyfall", "weaponhit", "stab", "gasp",
  "chant_eng", "chant_clap", "crowd_ooh", "crowd_jeer", "pub_bed", "siren",
  "hooves", "whinny", "trample", "zip_bin", "drain", "ladder", "swipe", "chute",
  "tannoy_display_off", "tannoy_lenny", "tannoy_lenny_off", "tannoy_card", "tannoy_press", "glass_smash", "chair_smash", "haymaker",
  "tannoy_welcome_final", "tannoy_facerec", "tannoy_detector", "stw_slot", "stw_knob", "stw_odd", "stw_bar", "detector_ok", "detector_alarm",
  "radio_squelch", "head_splat", "heat_alert", "heat_clear", "keg_slip", "keg_roll", "sniff", "heartbeat", "car_alarm", "car_door", "car_crash", "car_kick", "stw_copy", "stw_cover", "stw_cover_dead",
  "alert_sting", "fart", "shop_bell", "door_chime", "desk_bell", "scan_beep", "scan_bad", "turnstile_clunk", "gh_offer", "gh_no", "gh_yes", "gh_rude", "gh_chop", "gh_after", "gh_knock",
  "tannoy_lager", "tannoy_teamnews", "saw_flesh", "peel_face", "spew", "sewer_gush",
  "pigeon_flap", "gas_whoomph", "barrier_clang", "chalk_scrawl",
  "stomp_crunch", "gore_burst", "flesh_rip", "dog_savage", "gore_spurt",
  "fall_scream", "gt_pints", "gt_penis", "gt_fire", "gt_boner", "gt_bomb", "gt_hunt", "gt_ref", "gt_lion", "gt_shat", "gt_ingerland", "gt_roof", "gt_keeper", "tannoy_calm",
  "spring_boing", "gramophone", "telex_stamp",
] as const;
/** Voiced lines (ElevenLabs stock British voices): what's said -> clip; a woman says the `_f` take. */
import { crumb, report } from "./health";
import VOICES_JSON from "../../assets/audio/voices.json";
export const VOICES: Record<string, string> = VOICES_JSON as Record<string, string>;
/** The player's own voice: what he shouts when he hits, knocks out, robs, rides, jumps. */
import PC_JSON from "../../assets/audio/pcvoices.json";
/** Voices (his, the crowd's, the phone) sit a touch above the effects so they read over the din. */
const voiceBoost = (name: string) => (/^(pc_|v_|cm_|ev_)/.test(name) ? 1.25 : 1);
export const PC_LINES: Record<string, [string, string][]> = PC_JSON as unknown as Record<string, [string, string][]>;
export type Clip = (typeof CLIPS)[number] | `v_${string}` | `pc_${string}` | `cm_${string}` | `ev_${string}` | `evs_${string}`;

export class Audio {
  ctx: AudioContext | null = null;
  buffers = new Map<string, AudioBuffer>();
  master!: GainNode;
  crowdGain!: GainNode;
  crowdFilter!: BiquadFilterNode;
  muted = false;
  private tannoyBusyUntil = 0;
  private lastPlayed = new Map<string, number>();

  /** The bus engine: two detuned sawtooths and a square an octave down, through a low-pass,
   *  pitched and opened up by speed (Krelworld's Beep Beep engine). */
  private engine: { oscs: OscillatorNode[]; filt: BiquadFilterNode; gain: GainNode } | null = null;
  engineOn(on: boolean, speed = 0): void {
    const ctx = this.ctx;
    if (!ctx) return;
    if (on && !this.engine) {
      const gain = ctx.createGain(); gain.gain.value = 0.0001;
      const filt = ctx.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 400; filt.Q.value = 6;
      const oscs = [0, 7].map((det) => { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = 38; o.detune.value = det; o.connect(filt); o.start(); return o; });
      const sub = ctx.createOscillator(); sub.type = "square"; sub.frequency.value = 19; sub.connect(filt); sub.start(); oscs.push(sub);
      filt.connect(gain).connect(this.master);
      this.engine = { oscs, filt, gain };
      gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.4);
    }
    const e = this.engine;
    if (!e) return;
    if (!on) {
      this.engine = null;
      e.gain.gain.cancelScheduledValues(ctx.currentTime);
      e.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
      e.oscs.forEach((o) => o.stop(ctx.currentTime + 0.6));
      return;
    }
    const k = Math.min(1.3, Math.abs(speed) / 13);
    const base = 32 + k * 70 + Math.sin(ctx.currentTime * 16) * 1.5;
    e.oscs.forEach((o, i) => o.frequency.setTargetAtTime(i === 2 ? base / 2 : base, ctx.currentTime, 0.08));
    e.filt.frequency.setTargetAtTime(300 + k * 1400, ctx.currentTime, 0.1);
    e.gain.gain.setTargetAtTime(0.08 + k * 0.08, ctx.currentTime, 0.2);
  }

  constructor(private base = "audio/") {
    try { this.muted = localStorage.getItem("kd-muted") === "1"; } catch { /* storage may be blocked */ }
  }

  /** Call from a tap. Creates the audio context and starts loading. */
  async unlock(): Promise<void> {
    // (A phone can leave the context "suspended" or, on an iPhone, "interrupted": ask for it back, and
    // never wait on the answer, which sometimes does not come.)
    if (this.ctx) { this.wake(); return; }
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    // 24 kHz is plenty for these sounds, and every decoded second costs half what it would at 48.
    // (The one made on the title screen's tap, if there is one: opening.ts primeGameSound.)
    const primed = (window as unknown as { __gameCtx?: AudioContext }).__gameCtx;
    if (primed && primed.state !== "closed") this.ctx = primed;
    else try { this.ctx = new Ctx({ sampleRate: 24000 }); } catch { this.ctx = new Ctx(); }
    this.wake();
    this.ctx.onstatechange = () => { crumb("audio", String(this.ctx?.state)); };
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(this.ctx.destination);
    this.crowdFilter = this.ctx.createBiquadFilter();
    this.crowdFilter.type = "lowpass";
    this.crowdFilter.frequency.value = 800;
    this.crowdGain = this.ctx.createGain();
    this.crowdGain.gain.value = 0;
    // (The crowd drops a little under the commentators while they speak: `crowdDuck`.)
    this.crowdDuck = this.ctx.createGain();
    this.crowdFilter.connect(this.crowdGain).connect(this.crowdDuck).connect(this.master);
    // Load the crowd first, the rest after.
    await this.load("crowd_loop");
    this.startCrowd();
    // The effects now. Spoken lines (tannoy, stewards, voices, Grozz) decode the first time they're
    // played: decoded sound is big, and on a phone memory is what runs out.
    await Promise.all(CLIPS.filter((c) => c !== "crowd_loop" && !Audio.spoken(c)).map((c) => this.load(c)));
  }

  private static spoken = (name: string) => /^(tannoy_|stw_|gh_|v_|pc_|cm_|ev_|op_)/.test(name);

  private loading = new Map<string, Promise<void>>();
  private failedAt = new Map<string, number>();
  private load(name: string): Promise<void> {
    if (!this.ctx || this.buffers.has(name)) return Promise.resolve();
    // (A sound the phone would not decode is left alone for half a minute, not asked for again every time.)
    if (performance.now() - (this.failedAt.get(name) ?? -1e9) < 30000) return Promise.resolve();
    let p = this.loading.get(name);
    if (!p) {
      const ctx = this.ctx;
      p = (async () => {
        try {
          const r = await fetch(`${this.base}${name}.mp3`);
          if (!r.ok) return;
          const data = await r.arrayBuffer();
          const buf = await this.decode(ctx, data, name);
          if (buf) this.buffers.set(name, buf);
        } catch { /* a missing sound is not worth crashing over */ }
        // Not decoded (the phone gave up on it): let a later play try again.
        if (!this.buffers.has(name)) { this.loading.delete(name); this.failedAt.set(name, performance.now()); }
      })();
      this.loading.set(name, p);
    }
    return p;
  }

  /** Ask the phone for its sound back (after a call, the lock screen, another app). Never waited on. */
  wake(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state === "running" || ctx.state === "closed") return;
    try { void ctx.resume().catch(() => {}); } catch { /* not allowed just now */ }
  }
  /** Decoding that always comes back. An iPhone whose sound has been taken away (a call, the lock screen,
   *  low memory) can leave a decode unanswered for ever, and anything waiting on it waits for ever too:
   *  give up after eight seconds and say so, once. The old callback form is used because every browser
   *  that has decoding at all has that one. */
  stalled = 0;
  private decode(ctx: AudioContext, data: ArrayBuffer, name: string): Promise<AudioBuffer | null> {
    return new Promise((res) => {
      let done = false;
      const end = (b: AudioBuffer | null) => { if (done) return; done = true; clearTimeout(t); res(b); };
      const t = setTimeout(() => {
        if (done) return;
        if (!this.stalled++) report("audio", `decoding ${name} did not come back in 8 s`, { ctx: ctx.state });
        end(null);
      }, 8000);
      try {
        const p = ctx.decodeAudioData(data, (b) => end(b), () => end(null)) as Promise<AudioBuffer> | undefined;
        p?.then?.((b) => end(b), () => end(null));
      } catch { end(null); }
    });
  }

  private startCrowd(): void {
    const b = this.buffers.get("crowd_loop");
    if (!this.ctx || !b) return;
    const src = this.ctx.createBufferSource();
    src.buffer = b; src.loop = true;
    src.connect(this.crowdFilter);
    src.start();
  }

  /** How loud and how muffled the crowd is: 1 in the stands, lower and duller further away. */
  setCrowd(level: number, brightness: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.crowdGain.gain.setTargetAtTime(0.45 * level, t, 0.4);
    this.crowdFilter.frequency.setTargetAtTime(300 + brightness * 12000, t, 0.4);
  }

  /** Play a clip. `muffle` (0..1) dulls it, as heard from outside the ground. */
  play(name: Clip, volume = 1, opts: { muffle?: number; rate?: number; minGap?: number; pa?: boolean } = {}): number {
    // A voice never talks over itself: the same spoken line can't start again within a couple of seconds, nor
    // the same tannoy announcement within ten, whatever asks for it (a guard against anything that loops).
    // (The refusal buzz is the one sound a confused player hears most: quiet, and not twice in a second.)
    const now = this.ctx ? this.ctx.currentTime : performance.now() / 1000;
    const spoken = /^(v|pc|stw|op|gh)_/.test(name), gap = name === "nope" ? 1 : opts.minGap ?? (name.startsWith("tannoy_") ? 10 : spoken ? 2 : 0.12);
    if (name === "nope") volume *= 0.5;
    if (now - (this.lastPlayed.get(name) ?? -9) < gap) return 0;
    this.lastPlayed.set(name, now);
    // (QA: what would be heard and how loud, whether or not the sound is on. tools/qa/sounds.py reads it.)
    const lg = (globalThis as any).__audioLog as [string, number, number][] | undefined; if (lg) lg.push([name, (globalThis as any).__scene?.s?.tick ?? 0, Math.round(volume * 100) / 100]);
    if (!this.ctx || this.muted) return 0;
    const b = this.buffers.get(name);
    if (!b) {
      // Not decoded yet: decode it and play it then, unless that took too long to still make sense.
      const ctx = this.ctx, asked = ctx.currentTime;
      void this.load(name).then(() => { const b2 = this.buffers.get(name); if (b2 && ctx.currentTime - asked < 1.5 && !this.muted) this.start(b2, name, volume, opts); });
      return 0;
    }
    return this.start(b, name, volume, opts);
  }
  private start(b: AudioBuffer, name: Clip, volume: number, opts: { muffle?: number; rate?: number; pa?: boolean }): number {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = b;
    src.playbackRate.value = opts.rate ?? 1;
    const g = ctx.createGain();
    g.gain.value = volume * voiceBoost(name);
    if (opts.pa) {
      // Through the stadium's public address: no bass, no top, a little grit, and the slap of it off the far stand.
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 420;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3200;
      const mid = ctx.createBiquadFilter(); mid.type = "peaking"; mid.frequency.value = 1500; mid.gain.value = 6;
      const sh = ctx.createWaveShaper(), curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) { const x = (i / 255) * 2 - 1; curve[i] = Math.tanh(2.2 * x) / Math.tanh(2.2); }
      sh.curve = curve;
      const dl = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain();
      dl.delayTime.value = 0.23; fb.gain.value = 0.32; wet.gain.value = 0.45;
      src.connect(hp).connect(lp).connect(mid).connect(sh).connect(g);
      sh.connect(dl); dl.connect(fb).connect(dl); dl.connect(wet).connect(g);
    } else if (opts.muffle) {
      const f = ctx.createBiquadFilter();
      f.type = "lowpass"; f.frequency.value = 300 + (1 - opts.muffle) * 8000;
      src.connect(f).connect(g);
    } else src.connect(g);
    g.connect(this.master);
    // A spoken line is let go once it has been said (decoded sound is big, and on a phone memory is what runs
    // out); it is decoded again if it is wanted again. His own short barks are kept: they come round too often.
    if (Audio.spoken(name) && !/^pc_/.test(name)) src.onended = () => { this.buffers.delete(name); this.loading.delete(name); };
    src.start();
    return b.duration;
  }
  /** The public address's two-note "ding dong" before an announcement (only before Grozz's own: owner, 2 Dec). Synthesised,
   *  bell-like, about a second. Returns how long it lasts. */
  chime(volume = 0.6): number {
    const lg = (globalThis as any).__audioLog as [string, number, number][] | undefined; if (lg) lg.push(["chime", (globalThis as any).__scene?.s?.tick ?? 0, volume]);
    if (!this.ctx || this.muted) return 1.1;
    const ctx = this.ctx, t0 = ctx.currentTime + 0.02;
    for (const [f, at] of [[659.3, 0], [523.3, 0.42]] as const) {
      for (const [mult, amp] of [[1, 1], [2.76, 0.25], [5.4, 0.08]] as const) {
        const o = ctx.createOscillator(), gg = ctx.createGain();
        o.type = "sine"; o.frequency.value = f * mult;
        gg.gain.setValueAtTime(0, t0 + at); gg.gain.linearRampToValueAtTime(volume * amp * 0.5, t0 + at + 0.01); gg.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 1.1);
        o.connect(gg).connect(this.master); o.start(t0 + at); o.stop(t0 + at + 1.2);
      }
    }
    return 1.1;
  }

  /** Play a clip you can cut off (a phone call hung up mid-sentence). Loads it first if need be. */
  async playCut(name: Clip, volume = 1): Promise<{ dur: number; stop: () => void }> {
    if (!this.ctx || this.muted) return { dur: 0, stop: () => {} };
    // A line that is not ready in a second and a half is skipped: whoever asked carries on without it
    // (a phone call shows its words anyway). Nothing in the game may wait on sound for longer.
    if (!this.buffers.has(name)) await Promise.race([this.load(name), new Promise((r) => setTimeout(r, 1500))]);
    const b = this.buffers.get(name);
    if (!b || !this.ctx || this.ctx.state !== "running") { this.wake(); return { dur: 0, stop: () => {} }; }
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
    src.buffer = b; g.gain.value = volume * voiceBoost(name);
    src.connect(g).connect(this.master);
    if (Audio.spoken(name) && !/^pc_/.test(name)) src.onended = () => { this.buffers.delete(name); this.loading.delete(name); };
    src.start();
    return { dur: b.duration, stop: () => { try { src.stop(); } catch { /* already done */ } } };
  }

  // ---------- Commentary (WP6) ----------
  // One voice at a time on a channel of its own: starting a line stops whatever line was playing, so the two
  // commentators can never be heard over each other whatever the booth's clock thinks. The crowd is turned
  // down a little under them. Recordings are decoded when the booth says one is coming and let go once heard
  // (a match is a few minutes of speech, and decoded sound is what a phone runs out of room for).
  crowdDuck!: GainNode;
  private booth: { src: AudioBufferSourceNode; gain: GainNode; name: string } | null = null;
  /** Fetch and decode these now; they are about to be said. */
  prepare(names: string[]): void {
    if (!this.ctx || this.muted) return;
    // (Whatever was fetched for the last exchange and never said, a reply dropped for a goal, is let go.)
    for (const n of this.prepared) if (!names.includes(n) && this.booth?.name !== n) { this.buffers.delete(n); this.loading.delete(n); }
    this.prepared = [...names];
    for (const n of names) void this.load(n);
  }
  private prepared: string[] = [];
  has(name: string): boolean { return !this.ctx || this.muted || this.buffers.has(name); }
  /** Say it, if it is ready. `muffle`: heard through a wall or a telly. */
  commentary(name: Clip, volume = 1, muffle = 0): void {
    const lg = (globalThis as any).__audioLog as [string, number, number][] | undefined; if (lg) lg.push([name, (globalThis as any).__scene?.s?.tick ?? 0, Math.round(volume * 100) / 100]);
    this.hush(0.03);
    const ctx = this.ctx, b = this.buffers.get(name);
    if (!ctx || this.muted || !b || ctx.state !== "running") { this.wake(); return; }
    const src = ctx.createBufferSource(), gain = ctx.createGain(), hp = ctx.createBiquadFilter();
    src.buffer = b; gain.gain.value = volume * voiceBoost(name);
    hp.type = "highpass"; hp.frequency.value = 160;
    let node: AudioNode = src.connect(hp);
    if (muffle) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 300 + (1 - muffle) * 8000; node = node.connect(f); }
    node.connect(gain).connect(this.master);
    src.start();
    const me = { src, gain, name };
    this.booth = me;
    const t = ctx.currentTime;
    this.crowdDuck.gain.cancelScheduledValues(t);
    this.crowdDuck.gain.setTargetAtTime(0.62, t, 0.08);
    this.crowdDuck.gain.setTargetAtTime(1, t + b.duration, 0.35);
    src.onended = () => { if (this.booth === me) this.booth = null; this.buffers.delete(name); this.loading.delete(name); };
  }
  /** Stop the commentator mid-word (something more important has happened). */
  hush(fade = 0.07): void {
    const b = this.booth, ctx = this.ctx;
    if (!b || !ctx) return;
    this.booth = null;
    try { b.gain.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); b.src.stop(ctx.currentTime + fade); } catch { /* already over */ }
    this.crowdDuck.gain.cancelScheduledValues(ctx.currentTime);
    this.crowdDuck.gain.setTargetAtTime(1, ctx.currentTime, 0.3);
  }

  // ---------- Music ----------
  /** Under everything: matchday, then the chase or the hiding when it comes to that. Decoded one or
   *  two at a time (a decoded minute of music is big). */
  private tune: { name: string; src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private tunes = new Map<string, AudioBuffer>();
  private wantTune: string | null = null;
  musicVol = 0.3;
  async music(name: string | null, loop = true): Promise<void> {
    if (!this.ctx || this.wantTune === name) return;
    this.wantTune = name;
    const ctx = this.ctx, old = this.tune;
    if (old) {
      old.gain.gain.cancelScheduledValues(ctx.currentTime);
      old.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      old.src.stop(ctx.currentTime + 2);
      this.tune = null;
    }
    if (!name) return;
    let buf = this.tunes.get(name);
    if (!buf) {
      try {
        const r = await fetch(`${this.base}${name}.mp3`);
        buf = (await this.decode(ctx, await r.arrayBuffer(), name)) ?? undefined;
      } catch { buf = undefined; }
      // No tune this time: forget we wanted it in half a minute, so a later request tries again (not at once:
      // the game asks for its tune several times a second).
      if (!buf) { setTimeout(() => { if (this.wantTune === name && this.tune?.name !== name) this.wantTune = null; }, 30000); return; }
      // Keep the one we're leaving too (chase music comes and goes), drop anything older.
      for (const k of [...this.tunes.keys()]) if (k !== name && k !== old?.name) this.tunes.delete(k);
      this.tunes.set(name, buf);
    }
    if (this.wantTune !== name) return; // changed our mind while it loaded
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = buf; src.loop = loop;
    gain.gain.value = 0;
    // Alert music slams in, louder; the calm stuff sits under everything.
    const vol = ({ mus_alert: 0.55, mus_evasion: 0.42, mus_caution: 0.36 } as Record<string, number>)[name] ?? this.musicVol;
    gain.gain.setTargetAtTime(vol, ctx.currentTime, name === "mus_alert" ? 0.08 : 0.5);
    src.connect(gain).connect(this.master);
    src.start();
    this.tune = { name, src, gain };
  }

  /** The tannoy: just the voice (the jingle before it was the most hated sound in the game), and never
   *  two announcements inside twenty seconds. Announcements never talk over each other. */
  tannoy(name: Clip, volume = 0.9, muffle = 0): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (now < this.tannoyBusyUntil) return;
    const voice = this.buffers.get(name);
    if (!voice) { void this.load(name).then(() => { if (this.buffers.has(name) && this.ctx!.currentTime - now < 2) this.tannoy(name, volume, muffle); }); return; }
    this.tannoyBusyUntil = now + voice.duration + 20;
    this.play(name, volume * 0.8, { muffle });
  }

  /** The game's own small sounds (a step done, a plan pulled off, something noted): a soft synthesised
   *  note or two, quiet and short, and never more than one in half a second. Nothing recorded, nothing
   *  that can be mistaken for the tannoy. */
  lastBlip = 0;
  blip(kind: "step" | "done" | "note" = "step", pitch = 1): void {
    const lg = (globalThis as any).__audioLog as [string, number, number][] | undefined; if (lg) lg.push([`blip_${kind}`, (globalThis as any).__scene?.s?.tick ?? 0, 0.1]);
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastBlip < 0.5) return;
    this.lastBlip = now;
    const notes = kind === "done" ? [[587, 0], [880, 0.11]] : kind === "note" ? [[494, 0]] : [[659, 0]];
    for (const [hz, at] of notes) {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = now + at;
      o.type = "sine"; o.frequency.value = hz * pitch;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kind === "done" ? 0.09 : 0.06, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.22);
      o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.25);
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.9, this.ctx.currentTime, 0.05);
    try { localStorage.setItem("kd-muted", this.muted ? "1" : "0"); } catch { /* ignore */ }
    return this.muted;
  }
}
