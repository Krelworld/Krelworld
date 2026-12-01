#!/usr/bin/env python3
"""Writes the stress scenarios (tools/qa/scenarios/stress-*.json): the steps share long snippets of page
script, so they are put together here rather than typed out five times. Run from stadium/ after a change:
    python3 tools/qa/make-stress.py
Run them (each prints PASS or FAIL and sets the exit code):
    for s in chase alert hide capture faults; do node tools/qa/session.cjs tools/qa/scenarios/stress-$s.json --3d; done
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
# Page script (sc is the scene). The plans sheet is told it has been seen, so it does not open by itself
# under a scripted player who would not close it.
READY = "sc.planAsked=true; sc.closeSheet(); return 'ready'"
STEWARD = "const s=sc.s, st=s.stadium, pc=sc.pc; st.admitted=true; st.flags.koGo=1; const g=Object.values(s.actors).filter(a=>['steward','patrol'].includes(a.npc?.job)&&!a.dead&&Math.abs(a.y)<46&&Math.abs(a.x)<56).sort((a,b)=>a.id<b.id?-1:1)[0]; if(!g) return 'no steward'; pc.x=g.x+3; pc.y=g.y; pc.hiddenIn=undefined; window.__g=g.id;"
DOG = " st.dog.state='led'; const d=s.actors[st.dog.id]; d.x=pc.x+0.6; d.y=pc.y;"
SIC = "sc.run({label:'Set Ronson',priority:1,action:{verb:'sic',actor:sc.pc.id,target:{k:'actor',id:window.__g}}}); return 'dog '+sc.s.stadium.dog.state"
# The wife rings nine seconds after a big incident seen by three or more: the very thing that used to stop the game.
WIFE = "sc.callTriggers({type:'incident',by:sc.s.stadium.pc,severity:3,seen:3}); return 'wife will ring'"
STATE = "const h=window.__health.state(); return ['tick',h.tick,'speed',h.speed,'fps',h.fps,'pausers',h.pausers.join('+')||'-','heat',h.heat,'pursuers',h.pursuers,'held',h.held,'hidden',h.hidden,'custody',h.custody,'ending',h.ending,'sound',h.sound].join(' ')"
STAND_DOWN = "for(const a of Object.values(sc.s.actors)){const n=a.npc; if(n){n.sus={}; if(n.mode!=='routine'){n.mode='routine';n.target=null;n.crime=0;}}} sc.s.stadium.wanted=[]; sc.s.stadium.flags.heatMode=0; sc.pc.heldBy=undefined; return 'security stood down'"
KEV = "void sc.incomingCall('kev','Kev','kev',[['g','What?','v_ph_gwhat'],['r','Kev here. Half-time. Word is their keeper likes a bet.','v_in_kev_keeper'],['g','Nice one, Kev.','v_ph_gnice']],''); return 'Kev rings'"

state = {"do": "eval", "js": STATE, "ms": 300}
W = lambda s: {"do": "wait", "s": s}
shot = lambda n: {"do": "shot", "name": n}
ev = lambda js, ms=500: {"do": "eval", "js": js, "ms": ms}
hold = lambda k, s: {"do": "hold", "keys": k, "s": s}
close = {"do": "close"}
strike = {"do": "strike"}


def save(name, about, steps, stress, **kw):
    d = {"name": name, "seed": "qa-" + name, "about": about, "everyMs": 8000, "maxShots": 40, **kw, "stress": stress, "steps": steps}
    with open(os.path.join(HERE, "scenarios", name + ".json"), "w") as f:
        f.write(json.dumps(d, indent=1) + "\n")


# 1. Chase: the owner's freeze, with the sound on and its decoding never answering (as an iPhone's can).
save("stress-chase", "The owner's freeze. Sound on, decoding stalled like an interrupted iPhone. The dog is set on a steward in front of witnesses, the wife rings about it, and he runs for a minute with the bag and menu opened on the way. The clock must never stand still for long.",
  [W(6), ev(READY), ev(STEWARD + DOG + " return g.npc.job+' at '+g.x.toFixed(0)+','+g.y.toFixed(0)"), W(4), shot("before"),
   ev(SIC), ev(WIFE), W(3), state, shot("dog-on"),
   hold("WD", 4), state, hold("A", 4), ev("sc.openBag(); return 'bag open, '+sc.speed"), W(2), shot("bag-in-chase"), close,
   hold("SD", 5), state, ev(STEWARD.replace("pc.x=g.x+3; pc.y=g.y;", "") + " return 'same steward again'"), ev(SIC), hold("W", 4), state, shot("mid-chase"),
   {"do": "click", "sel": "#menuBtn"}, W(2), shot("menu-in-chase"), close, hold("AS", 5), state,
   W(12), state, shot("call-or-after"), hold("D", 5), W(10), state, hold("WA", 5), W(10), state, shot("settled")],
  {"maxStill": 12, "expect": ["audio"]}, audioHang=True, diag=True)

# 2. Alert: a steward punched in the concourse, then the phone answered while decoding is stalled part-way through.
save("stress-alert", "Alerts. A steward is punched three times in the concourse; security comes. Part-way through, sound decoding stalls. A call comes in and is answered (its lines have no sound and must still move on); the plans, bag and phone sheets are opened and closed while the alert is on.",
  [W(6), ev(READY), ev(STEWARD + " return g.npc.job"), W(3), strike, W(1), strike, W(1), strike, W(2), state, shot("alert"),
   ev("window.__hang=true; return 'decoding stalled from here'"), hold("WA", 5), state,
   ev("sc.openPlans(); return 'plans open, '+sc.speed"), W(2), shot("plans-in-alert"), close, hold("D", 4),
   ev(STAND_DOWN), W(3), ev(KEV),
   W(2), shot("ringing"), {"do": "click", "sel": ".call .ans .yes"}, W(3), shot("answered"), state, W(8), state, shot("after-call"),
   ev("sc.openBag(); return 'bag'"), W(1), close, ev("sc.openPhone(); return 'phone'"), W(1), close, strike, hold("S", 4), W(8), state, shot("end-alert")],
  {"maxStill": 20, "expect": ["audio"]}, audioHang="later", diag=True)

# 3. Hide: chased, out of sight, the hide countdown run down, and out again.
save("stress-hide", "Hiding. The dog goes for a steward, he legs it out of sight and the hide countdown runs; then he climbs into the back of the lorry and out again. Sound on, decoding stalled from the start.",
  [W(6), ev(READY), ev(STEWARD + DOG + " return g.npc.job"), W(3), ev(SIC), ev(WIFE), W(4), state, shot("trouble"),
   ev("const pc=sc.pc; pc.x=-44; pc.y=70; pc.moveX=pc.moveY=0; return 'legged it to the pub'"), W(6), state, shot("out-of-sight"),
   W(10), state, W(10), state, shot("countdown"),
   ev("const s=sc.s, pc=sc.pc; const it=Object.values(s.items).find(i=>['lorry_hold','bus_hold','laundry','kit_hamper'].includes(i.def)&&i.loc.k==='ground'); if(!it) return 'nothing to hide in'; pc.x=it.loc.x+0.5; pc.y=it.loc.y; window.__hide=it.id; return 'beside '+it.def"), W(2),
   ev("if(!window.__hide) return 'skipped'; sc.run({label:'Hide',priority:1,action:{verb:'hide',actor:sc.pc.id,target:{k:'item',id:window.__hide}}}); return 'hidden in '+sc.pc.hiddenIn"), W(6), state, shot("hidden"),
   W(12), state, {"do": "option", "match": "Climb out"}, W(5), state, shot("out-again"), hold("D", 4), W(6), state],
  {"maxStill": 12, "expect": ["audio"]}, audioHang=True, diag=True)

# 4. Capture: caught, held, dealt with, and the game carries on afterwards.
save("stress-capture", "Capture. He punches a steward and stands there until they take him: caught, held, warned or thrown out or locked up, then play goes on. Twice over, the second time at the fast-forward speed the custody screen offers.",
  [W(6), ev(READY), ev(STEWARD + " return g.npc.job"), W(3), strike, W(1), strike, W(1), strike, state, shot("hit"),
   {"do": "until", "event": "caught", "max": 60}, state, shot("caught"), W(8), state, shot("dealt-with"), W(8), state,
   ev(STEWARD + " return 'again: '+g.npc.job"), W(3), strike, W(1), strike, W(1), strike, W(1), strike,
   {"do": "until", "event": "caught", "max": 60}, state, shot("caught-again"), W(4), {"do": "click", "sel": "#custody button"}, W(8), state, shot("custody"),
   {"do": "speed", "n": 1}, W(10), state, hold("D", 4), W(4), state, shot("carried-on")],
  {"maxStill": 12, "expect": []}, sound=True, diag=True)

# 5. Faults on purpose: every way the game can be stopped, and the watch must put each one right.
save("stress-faults", "Faults set off on purpose, one at a time: something thrown in the drawing every frame for a while, something thrown inside the sim's event handling, the step itself throwing, the clock left at 0 with nothing on screen, the frames stopped dead, the step clock poisoned, a call that never moves on, a cutscene left switched on, a whole frame thrown away, a picture made late in the frame from a sheet the 3D world keeps no copy of. After each, the game must be moving again by itself.",
  [W(6), ev(READY), state,
   ev("const o=sc.drawHud; let n=0; sc.drawHud=function(){ if(n++<40) throw new Error('fault test: drawing'); sc.drawHud=o; return o.apply(sc,arguments); }; return 'drawing throws for 40 frames'"), W(6), state,
   ev("const o=sc.reactTo; let n=0; sc.reactTo=function(){ if(n++<5) throw new Error('fault test: event handler'); sc.reactTo=o; return o.apply(sc,arguments); }; return 'event handling throws 5 times'"), W(6), state,
   ev("const o=sc.applyInput; let n=0; sc.applyInput=function(){ if(n++<45) throw new Error('fault test: the step'); sc.applyInput=o; return o.apply(sc,arguments); }; return 'the step throws for a while'"), W(6), state,
   ev("sc.setSpeed(0); return 'clock left at 0, nothing on screen'"), W(5), state, shot("after-stranded-pause"),
   ev("sc.game.loop.raf.stop(); return 'frames stopped'"), W(8), state,
   ev("sc.stepper.acc=NaN; return 'step clock poisoned'"), W(8), state,
   ev("const el=sc.codec('Kev','kev','incoming'); el.querySelector('.st').textContent='is calling...'; return 'a call that never moves on'"), W(3), shot("dead-call"), W(18), state, shot("after-dead-call"),
   ev("sc.sceneOn=true; sc.cine=null; return 'cutscene left on'"), W(6), state,
   ev("const o=sc.update; sc.update=function(){ sc.update=o; throw new Error('fault test: whole frame'); }; return 'one frame throws outright'"), W(4), state,
   ev("const o=sc.drawHud; sc.drawHud=function(){ sc.drawHud=o; const src=sc.spritePool.get(sc.pc.id); window.__late=sc.add.image(src.x,src.y-40,src.texture.key,src.frame.name).setDepth(1e5); return o.apply(sc,arguments); }; return 'a picture of Grozz made late in the frame (in 3D his sheet has no copy on the graphics card: the freeze in the owner report)'"), W(4), state, shot("end"),
   {"do": "click", "sel": "#menuBtn"}, W(1), shot("menu"), {"do": "click", "sel": "[data-diag]"}, W(2), shot("diagnostics"), {"do": "click", "sel": "#diag [data-d=close]"}, W(2), state],
  {"maxStill": 19, "expect": ["error", "pause", "loop", "sim", "call", "scene"], "expect3d": ["gfx"], "allowErrors": True})
# 6. Soak: round after round of trouble for about five minutes, the long run the short ones are not.
CALM = STAND_DOWN.replace("return 'security stood down'", "sc.s.stadium.warnings=0; sc.s.stadium.banned=[]; return 'stood down, slate wiped'")
rounds = []
for i in range(8):
    # (Arrested last round? Then a new match day, as the ending screen's own button would start.)
    rounds += [ev("if(!sc.s.stadium.ending) return 'still the same day'; sc.newGame(); document.getElementById('ending').hidden=true; sc.setSpeed(1); sc.planAsked=true; return 'arrested: new match day'"), W(3), {"do": "click", "sel": "#start"}, W(3),
               ev(STEWARD + DOG + f" return 'round {i + 1}: '+g.npc.job"), W(2)]
    rounds += [ev(SIC), ev(WIFE)] if i % 2 == 0 else [strike, W(1), strike]
    rounds += [hold("WD" if i % 2 else "SA", 4), state,
               ev("sc.openBag(); return 'bag'") if i % 3 == 0 else ev("sc.openMenu(); return 'menu'") if i % 3 == 1 else ev("sc.openPlans(); return 'plans'"), W(1), close,
               ev("const pc=sc.pc; pc.x=-44; pc.y=70; pc.moveX=pc.moveY=0; return 'out of sight'"), W(14), state, shot(f"round{i + 1}"), ev(CALM), W(3)]
save("stress-soak", "A long run: eight rounds of trouble, about five minutes. Each round the dog or his fists start it in front of a steward, he runs, opens a sheet on the way, gets out of sight and sits through the hide countdown; then security is stood down and it starts again (on a new match day, if the last one ended in his arrest). Sound on, decoding stalled from the start.",
  [W(6), ev(READY)] + rounds + [state],
  {"maxStill": 12, "expect": ["audio"]}, audioHang=True, diag=True)
print("stress scenarios written")
