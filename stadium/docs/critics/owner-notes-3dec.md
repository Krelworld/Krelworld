# Rubric: the owner's notes of 3 December (the pipes, the match, the referee's face)

Use the findings format and severities in `README.md`. Judge from what a player would see; open the contact
sheet (`sheet.png`) of each bundle first, then the frames you need at full size. `steps.log` says what the
scripted player did, `events.jsonl` what the game says happened, `audio.json` what was played and how loud
(name, tick, volume; nobody has listened to it). Bundles may use a setup step ("eval") to put a thing in his
hand or a state on a team; judge what follows, not the setup.

These are the game's creator's own words after playing. Check each and say which bundle and frame shows it met
or missed. "Can't tell from this evidence" is an answer.

1. **Coke into the drinks pipes:** "when you select cocaine in the inventory you automatically do a line. The game
   should ask you how much of the bag to put in there, with up to four portions per bag." Is he asked? Does each
   choice say what it will do before it's pressed?
2. **After the pipes:** "after the cutscene showing it moving through the pipes it should show it being poured
   into drinks, whether cocaine or sewage or whatever, with the captain saying 'now it's time for our special
   drink' and drinking it, showing the instant after effects (coke is immediately violent, and the player is like
   talking about how he wishes someone would give him a weapon, as that will guarantee England's victory)."
   Is each step seen, in order, and readable? Is the violence visible?
3. **Grozz's line when he spikes it:** "Grozz should say a little phrase when he spikes the pump like 'enjoy your
   piss and shit, you fucking foreign cunts' and stuff like that." Is a line said and readable, and voiced
   (audio.json: clips named `pc_...`)?
4. **People on the pitch:** "There are so many people additional to the players on the pitch." During play, who
   is on the grass who isn't playing or officiating?
5. **Seeing what he caused:** "events that you have triggered need to be shown on screen, even if it means pausing
   your control and showing on a mini cut scene rendered as actual game play, such as players attacking each other;
   stabbing each other etc." Is the stabbing shown, from the seat and from outside the ground? Can you tell who
   did it to whom?
6. **The house rules:** one piece of writing at a time (captions, bubbles, strips, hints); no line said twice; a
   cut-away short enough not to annoy (the creator earlier: "intrusive and break immersion. There should be some
   cause and effect, but the cutscene is too long and distracting").

Second round, the same day, after playing again:

7. **Coke and a knife:** "I gave England cocaine and a knife, there was no notable aggression from the team. If you
   give them coke they're supposed to immediately start lumping the other team, maybe even the ref, and if you give
   them a weapon it gets fatal." How soon after kick-off does it start, how often, who gets it, and is a stabbing
   fatal? (events.jsonl: `fb_assault`, `fb_stabbed`, `killed`, `fb_ref_down`.)
8. **Attack animations:** "give players attack animations duh". Can you see a footballer throw a punch, a kick, a
   headbutt or a knife, and the other one go down?
9. **Ball works:** "Where did the ball delivery system go? It should be proximate to the drink pipes." Is it beside
   them, and in the first frame?
10. **Crash at 4x:** "Game also just crashed while watching the match at 4x speed." Did the 4x run play to full time
    without errors? (Nobody can see a real phone's memory from here: say what the evidence does and doesn't show.)

Also judge: anything that looks cheap, broken, hidden behind scenery or out of keeping with the art.
Do not judge whether it is funny. Do not suggest features: the smallest change that would fix what you found.
