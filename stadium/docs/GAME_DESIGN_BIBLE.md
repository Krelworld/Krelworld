# Knockout Day: game design bible

What has been agreed, in one place. **[AGREED]** is the owner's explicit instruction. **[PLAN]** is the
development plan built on it. **[EXPERIMENT]** is to be tried and may be cut. **[REJECTED]** is out; do not
bring it back. Sources are the briefs in `docs/briefs/` (B1 to B6; B4 is the owner's own Option F directive
and wins any conflict) and the owner's messages (dated).

> **9 Dec: superseded in part.** The owner chose a redesign ("Model b. You can overrule my current rules"):
> `docs/redesign/OPTIONS.md`. Its sections 3 and 5 win over anything below that disagrees (notably "they are
> not chapters" in section 1, "kick-off is the culmination" and autonomous results in section 10). Identity,
> tone, cast, combat, the set pieces and the evening stand. What is below still describes Free Roam.

## 1. Identity [AGREED]

- An interactive British dark comedy that happens to revolve around a football match.
- Grozz: fat, bald, late forties, beer belly, exceptionally stupid, crude, vain, morally bankrupt. Never
  heroic, never clever. He stays the same fool while the world gets stranger.
- Two objectives, always, and only two: **get into the stadium; make England win.** Admission and
  preparation overlap; they are not chapters. Someone who buys a ticket, drinks a pint and watches is
  playing the game properly.
- **Simple actions, elaborate consequences, spectacular payoffs.** The game gets more sophisticated in its
  consequences and more intuitive to play.
- Tone: extremely dark, grotesque, surreal, satirical. GTA's freedom, Hitman's preparation, Wallace and
  Gromit's physical comedy, Brass Eye and The Day Today's straight-faced institutions. Violence is
  exaggerated, cartoonish and impossible (heads pop, limbs fly), never realistic, never instructional.
  Institutions and commentators treat carnage as routine. **Never whimsical, never cute, never sanitised.**
- Satire targets: mindless hooliganism, violent games and media, institutional incompetence, corporate
  football, greenwashing, Grozz himself.
- Successful play is funny. Failed play is funny. Getting into trouble is sometimes as good as a plan.
- Phone first (portrait iPhone, mobile browser). Controls stay: move, one context button, a punch button,
  what's in your hand.
- Preserve: the intro cutscene, Grozz's home life, the coach journey, existing characters and voices, the
  conspiracy material (kept ambiguous), the grim rainy British look.

## 2. What the owner likes and rejects (use this to judge new ideas) [AGREED]

Likes: things that change what happens in the football; visible physical consequences; changed footballer
behaviour; altered equipment; exploiting institutional authority; taking part directly; preparations that
interact; unpredictable but understandable results; spectacular dark payoffs; enjoyable movement.
"I would prefer five extraordinarily entertaining and interconnected mechanics to twenty superficial
novelty activities."

**[REJECTED]** mascot sponsorship contracts, celebrity impersonators, talent shows, mascot rivalries,
ceremonial parades, dance routines, goats and similar peripheral gimmicks; the keg puzzle (B4 s14: remove
it; keep the beer lorry, the drayman and stowing away); the wife's unsolicited phone calls; long mission
lists with step text; multi-layer talk menus; confirmation pop-ups in combat; forced camera pans and long
procedural cutscenes; runtime language-model commentary; a full 3D engine migration; realistic policing.

Ordinary pleasures stay: buy a pint, eat a pie, browse the shops, wander, watch the match. Not everything
is a mission or a contraption.

## 3. Cast and names [AGREED]

| Who | Notes |
|---|---|
| Grozz | See above. Bald, white England shirt, belly. In a dress he is surprised how much he enjoys the attention. |
| Shezleigh | His wife. **East End Cockney; the intro cutscene voice is definitive.** Never Irish. Only authored appearances. |
| The kids | In the home scenes. Never present in or near the bedroom scene (section 12). |
| Ronson | Grozz's dog (XL bully). Owner confirmed the name 1 Dec; the briefs' "Bronson" is wrong. |
| Lenny the Lion | The mascot. Exceptionally broad access including the pitch. Not a sponsorship mechanic. |
| Scronson Flabbergast | England manager, extremely dim, thick Yorkshire. Visible in the dugout and dressing room; gives team talks. |
| Spliff Ricky | Dealer who rings Grozz. If he says he's coming he must arrive, or visibly fail to. |
| Lionel | Cash Kings pawnbroker. |
| Two commentators | A: relentlessly professional ex-pro. B: increasingly bewildered or corporate. Never laugh, never wink. |
| Krunch News | Anchors (Penelope Gristle and co.). England's glory is the news; the bloodshed is a footnote. |

Tournament: **quarter-final** (current ground, v Portugal; people and equipment), **semi-final Jungle
Stadium** (v Brazil; nature), **final Future Stadium** (v Argentina; technology). Owner confirmed 1 Dec.

## 4. Objectives, guidance and menus [AGREED B4 s4, s6]

- Pause menu: two headings with icons (in the ground; England win), a compact picture of what has been
  prepared (what changed, who it affects, whether it's ready, when it lands), minimal scrolling.
- Guidance is short contextual hints, overheard talk, signs, things that visibly invite a tap. One hint at
  a time. A recallable log rather than text on screen.
- The Option E plan cards and step lists are superseded: keep their logic as discoverable opportunities.
- NPC interaction: if there is one obvious action, do it. Offer only actions that are funny, informative,
  open an opportunity or get a reaction. No Talk option on someone with nothing to say. The player must
  know exactly who or what is targeted before anything important happens.
- Fast-forward for waiting (kick-off, vehicle journeys) that never silently skips an event.

## 5. Controlling Grozz [AGREED B4 s5, graphics addendum s2]

Moving him about must be a pleasure in itself: responsive walk, run, sprint, turn, collision feedback,
climbing, hiding, pursuit. He looks clumsy; the controls never feel clumsy. Animation needs anticipation,
exaggeration, follow-through and weight: walking, sprinting, stumbling, exhaustion, drinking, eating,
fighting, falling, mounting a horse, being caught.

## 6. Inventory, clothes, items [AGREED B4 s7; PLAN from B3 s3]

- Two tabs: **Wardrobe** (what he's wearing, with him shown) and **Items**. Tap clothing to wear it. Tap an
  item for its most obvious use. Food and drink are consumed at once. Dropping is secondary. No
  confirmation menus. Compatible targets light up. Touch targets at least 44 points.
- Audit every item for entertainment value; keep ordinary recreational items even if useless.
- A pint has visible effects on Grozz and leaves a reusable empty glass (containers matter for the pub's
  comically broken sewage and for the infection drink, section 13).
- Meat pies matter to Ronson, Grozz and others (recruit, recall, distract).
- Pickpocketing keeps its minigame; getting caught reflects visible attention and how well it was played.

## 7. Combat, weapons, money [AGREED B4 s5; PLAN from B1 phase 2, B3 s4]

- A rampage must be possible with no menu friction: a combat mode in which every tap on a person is an
  attack, hold to keep swinging. Give, plant and the rest are secondary.
- Strong feedback: hit-stop, shake, sparks, victims flailing, bespoke falls. Heads pop like balloons.
- Weapons, each with its own feel: fists and kicks, claw hammer, katana, handgun, shotgun, machine gun
  (plus what exists: knife, sniper rifle, improvised weapons). **Chainsaw** (owner, 1 Dec): hold to rev,
  extremely kinetic and gory; fells the marked giant tree at the Jungle Stadium as a way in; cuts goalposts,
  cages and cable trunks.
- Dead people drop visible money; walking over it collects it. More from businessmen than from hooligans.
- NPC domino reactions are bounded: each person reacts once per incident, chains run two or three hops,
  far-away people don't simulate. VIPs faint, fans cheer a brawl, tourists ignore it.
- Body states: alive and whole, dead, head removed, clothes removed. A face can only be taken from a head
  that is still there; a stripped man looks stripped.

## 8. Disguises and authority [AGREED B4 s8 to s10]

A role-based permission system, coherent and bounded (satire of deference, not a security simulation).
A uniform is neither worthless nor invincible; outrageous misconduct still catches up.

| Role | Gives |
|---|---|
| Steward | Normal entrances and staff areas; authority interactions. Not the pitch. |
| Police | Broader authority; people react to the role. |
| Lenny the Lion | Almost everywhere, including the pitch; increasingly absurd on-pitch incidents. |
| Referee | Extraordinary authority over the match (section 10). |
| Footballer | Either side, each a different game (section 10). |
| Woman | Real utility through attention, flirtation, mistaken identity. Grozz is surprised how much he enjoys it and gets invested. No explicit content. Short, distinctive, funny exchanges. |
| Later stadiums | Scientist, ranger, zookeeper (jungle); engineer, sponsor executive (final). |

**Face mask:** the owner particularly likes Grozz cutting off and wearing a face. It must be a properly
integrated sprite in every direction (never floating), with a grotesque transformation animation, and give
something a uniform alone does not. Nobody bats an eyelid.

## 9. Trouble, capture, failure [AGREED B4 s11; PLAN B3 s8]

- The player always knows which rung they are on and whether it is recoverable: suspicion, warning,
  pursuit, ejection, detention, arrest, incapacitation, death.
- Pursuits are fun in themselves. Hiding is satisfying.
- **Detention moves to a separate building outside the ground**, stays playable, contains opportunities,
  and is never the best way in.
- Capture and death are shown in a short animation (grabbed, cuffed, dragged, splattered). The newspaper is
  the punchline afterwards, never a substitute for the event. No flicker.

## 10. The match is the payoff [AGREED B4 s18 to s22]

- Kick-off is the culmination. The player can sit, drink and watch it unfold; trigger things prepared
  earlier; or take part as referee, England player, opposition player, Lenny, or a pitch invader. One
  football engine for all of it.
- Football stays autonomous. Preparations change conditions, never fix the result. England sometimes wins
  untouched and sometimes loses despite everything.
- **Referee:** move, whistle, stop and restart, penalties, give or disallow goals, cards, ignore things,
  handle the ball, physical confrontations, ridiculous decisions; simple on a phone; powerful, not immune.
  Bending the existing referee stays a separate route with visible effects. When no recognised official is
  on the pitch: **THERE ARE NO MORE RULES**, with physical events still distinct from recognised ones.
- **Footballer:** for England he tries to help, hopelessly; for the opposition he sabotages (own goals).
  Simple move, pass, shoot, tackle. Not a FIFA clone.
- **Three realities** (B1 phase 5, B2 s11): what physically happened, what the officials recognise, what
  the media says. They may disagree; that is the joke and sometimes a lever the player can pull (VAR).
- **Presentation director:** ranks ordinary play, minor incidents, preparation effects, big payoffs, goals,
  rulings. Spectating looks like a television broadcast (zooms, reaction shots, optional replays). When
  the player is on the pitch the camera stays with him. Simultaneous effects are not shown one after
  another. Big cinematics only for the exceptional.
- **Commentary:** two serious British voices, event-driven, authored and pre-recorded (ElevenLabs), with
  variation, no repeats, priorities, interruption, expiry of stale lines, caching, crowd mixing. It replaces
  on-screen explanation. They analyse the absurd in football language and never joke about it.
- Graphics priority: footballers and their reactions must be readable and entertaining; the approved ideas
  depend on animation quality.

## 11. Preparations (quarter-final) [AGREED B4 s15 to s17, B2]

**The operations and preparation centre:** a dedicated building of absurd, over-engineered football
machinery (Heath Robinson, not sleek): transparent pipes, conveyors, pulleys, gears, arms, chutes, hoppers,
control panels, indicator lights. Simple inputs, visible routes to outputs. It prepares equipment, drinks,
kit and tactics for both teams. Not a room of joke buttons: every option is a real advantage, risk or
choice. Long sequences play once, then shorten. It complements, and must differ from, the hotel, the
dressing rooms, the kit room and the referee's room. The hydration plant already built is its first machine.

The six approved mechanics (each must be unmistakable on the pitch):
1. **Spring-loaded boots:** on the players (either side), not only Grozz. Bouncing, leaping, losing balance;
   sometimes an advantage.
2. **Sponsored novelty football:** absurd physics presented by the authorities as an innovative product.
3. **Tactics printer:** ridiculous formations and contradictory orders, visible in positioning.
4. **Goal celebration programme:** players celebrate passes, throw-ins and nothing at all, and it gets in
   the way of playing. A few reusable celebrations, many situations.
5. **VAR bureaucracy:** the authorities trapped in their own logic; the player can sometimes influence
   whether an extraordinary event is recognised. Selectively authored.
6. **The wrong team talk:** instructions taken far too literally (politeness, obsessive teamwork, extreme
   individualism, aggression, absurd discipline).

**Special footballs (B2):** bought (a vending machine of "official experimental balls", and elsewhere),
carried, put in the feeder, lever pulled; the ball visibly travels the machine and out to the pitch. A queue
of up to three or four, released at kick-off and restarts, reorderable at half-time; works whatever role
Grozz is playing. Prices make them an investment (about fifty to a hundred pounds).
- **Exploding:** goes off on first kick; everyone nearby thrown; play restarts with a normal ball. Hurts
  either side.
- **Magnetic:** flies to a giant horseshoe magnet Grozz has hidden (ideally in their net); ends change at
  half-time, so it can turn on England.
- **Decoy:** a second ball the opposition take for the real one; their "goal" doesn't count; VAR may never
  recover.
- **Chocolate:** the opposition stop to eat it, grotesquely, while England play on.
- Shortlist for later: concrete, inflating, super-bouncy, disintegrating, screaming, sticky, invisible,
  parachute.
- Every ball has an identity; only the official ball scores. After any special event the state is clean:
  one ball, one score.

**Who a preparation hits (B3 s28):** one machine that can target the whole team, a position group or one
player (the pipes are shown for all eleven; the logic is a small table).

Combinations matter most: two simple preparations that together do something neither does alone (boots with
tactics; celebrations with ball physics; decoy with VAR). Curated, not everything-times-everything.

Also [AGREED]: horse riding should feel superb (fast, responsive, onto the pitch); a rare **jetpack** is to
be assessed; ladders and rooftops stay; Ronson on a visible lead with follow, defend, target and recall, and
far more expressive attacks; Ricky's promises are kept.

## 12. After the match [AGREED B3 s11 to s19, B6 s8]

1. **Victory in the ground:** broadcast camera, crowd chanting, confetti, Grozz punching the air. Let the
   player enjoy it for five to ten seconds.
2. **It turns:** a cinematic among the fans slides from celebration into senseless violence. Grozz glasses
   someone for no reason. Dozens of fans beat Lenny. No cause, only effect.
3. **Krunch News:** England through is the story. The injuries, deaths and the mascot are afterthoughts
   ("being treated as routine"). Lines assembled from what actually happened. Police seek "a fat, bald
   England fan".
4. **The coach:** Grozz smirks at "fat, bald", belches, drinks. Shezleigh rings about her nail money; he is
   vile to her. A knock at her end: the police. "Someone must have framed me."
5. **Home (playable):** the kids downstairs heard noises. A shotgun on the sofa. Upstairs, Shezleigh is in
   bed with a policeman (implied and censored; the comedy is Grozz's reaction). Branches: do nothing
   (he finds it interesting; the officer jumps out of the window and splats); shout "OI!"; shoot one or
   both (head-pop gore). Then downstairs he lies to the kids, unsympathetically.
6. Flags carry forward (is Shezleigh alive, is the officer, is Grozz more wanted) and the story reconverges
   at the next stadium. If she is dead her calls stop.

Rules for this sequence: the children are never in, near, or aware of the content of the bedroom scene, and
nothing sexual is shown. Defeat gets its own funny ending. Endings mention what the player actually did.

## 13. Brain-eating and zombies [AGREED: owner, 1 Dec, "keep"]

- Eating a brain gives a beast mode (faster, stronger, drooling) and a curse: another brain every so often
  or he rots and dies. A small hunger indicator. Timer paused in cutscenes. Tune by test (aim for two or
  three brains a match).
- An infected drink (a used glass) turns whoever drinks it into a grotesque zombie. Hard cap of two or three
  at once. A zombie footballer ignores the ball and attacks; commentators: "playing like a man possessed".
- Optional and hidden, never required. Fits the Jungle Stadium's labs best; may be findable earlier.

## 14. Jungle Stadium, semi-final v Brazil [AGREED concept, B6 and B1 phase 10]

- An eco-stadium gone wrong: corporate greenwashing, nature exploited. Industrial jungle ruins with pockets
  of biotech. Humid, rain-soaked, oppressive, with Union Jack tat for contrast. **Dark, not a cute jungle
  adventure.** A ramshackle British pub in the vines.
- **Weather lab:** a visible contraption (fans, boilers, rain cannons, a model pitch), not a menu. One or two
  taps for tornado, tsunami, earthquake, hurricane, lightning, torrential rain, hail, cold snap, heatwave,
  fog. Weather is chosen by end of the pitch, so half-time can turn it on England. Protections tag players
  or kit ("green cement" on England's half; anchored boots). A desperate weather presenter sticks to the
  forecast.
- **Creature lab:** pick a base animal, one mutation and one behaviour (predator, coward, pack, ball-mad,
  hates Brazil, likes Grozz) from a small authored library. At most three creatures alive.
- **Wildlife:** tigers, gorillas, crocodiles, giant snakes; a tiger mauls a player mid-attack while the
  commentators discuss a substitution. **The dancing bear:** a sad bear in a grim cage dancing for
  tourists; free it and see.
- **Chainsaw:** a "sustainable forestry" sponsor stand. Fell the marked giant tree across the perimeter as a
  way in; where it lands has consequences.
- Pitch growth (overgrown grass, giant mushrooms, carnivorous plants that eat the ball). Vines, rope
  bridges, a hang-glider. Officials apply normal rules to all of it ("invasive species penalty").
- Weather and creatures combine (tornado plus tiger; flood plus amphibian).

## 15. Future Stadium, final v Argentina [AGREED concept, B5 and B1 phase 11]

- An industrial, corporate football factory: Brazil (the film), RoboCop. Football commodified and automated.
  Bigger, darker, bloodier.
- Core pieces: the **footballer production line** (meddle with the dials: two heads, clones); the **rules
  factory** (printed rulebooks; the player changes which rule is in force; rule content supplied by the
  owner); the **financial exchange** (player values move with the match; Grozz can invest); **advertising
  obligations** (the ball hits a board, play stops for an advert; cross the wires); **parts of the stadium
  under his control** (stands, roof, goals).
- Contraption shortlist from B5 (pick about five, not thirty): exoskeleton overdrive, automated tacklers,
  algorithmic red card, sponsor interference (goals "brought to you by"), laser cannon, robot medics who
  follow procedure, gravity generator, AI referee override, broadcast hijack. Dead players are recycled and
  replaced like paperwork.
- One tap to activate, then watch. No minigames on machines.
- Owner decisions still needed: the actual rules for the rules factory; which contraptions.

## 16. Look, sound, interface [AGREED B4 graphics addendum]

- Keep the pseudo-3D pixel look and the gloom. The game should look like a far more polished version of
  itself. The world is drawn in 3D under pixel sprites (owner chose this on his phone, 27 Nov).
- Animation before more scenery. A style guide for proportions, palette, outline, light direction.
- Crowds: far more variety (bodies, ages, hair, kit, postures) and coordinated reactions, as cheap decoration.
- Grounding: contact shadows, consistent light, wet pavement, window light.
- **HUD 40 to 50 per cent smaller.** Contextual buttons, restrained borders, fewer notifications, a cleaner
  typeface for anything longer than a heading. Commentary replaces explanatory text.
- Entering a building has no cutscene and no flicker: the roof lifts.
- Sound: no jingles, nothing on repeat, nobody saying what was just said (owner, 28 Nov).
