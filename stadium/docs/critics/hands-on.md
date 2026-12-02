# Rubric: hands-on quality (responsiveness and mobile controls)

You are judging what a player's thumbs have to do on a portrait iPhone (390 points wide), and what the screen
gives back. Look at the contact sheets first, then open the frames you need at full size. `steps.log` in each
bundle says what the scripted player pressed; its `menus` lines count the taps a job took and every sheet or
ring of buttons that opened; its `hud` lines give the share of the screen under the HUD and any touch target
under 44 points (`hud.json` has every piece measured). `events.jsonl` is what the game says happened.

These are the game's creator's own demands for this part of the game. Check every one and say which bundle
and frame shows it met or missed. "Can't tell from this evidence" is an answer.

1. **A rampage has no menus.** With fight mode on, every tap on a person is an attack and holding keeps him
   swinging. Between blows nothing may open: no ring of buttons, no sheet, no list, no "are you sure".
2. **Common item actions take three taps or fewer** from the game screen: eat, drink, put something on, use a
   thing on somebody, throw. Tap clothing to wear it; food and drink go down at once; dropping is secondary.
3. **You know who or what is targeted before anything important happens.** The man the button will hit, the
   man the dog will go for, where the thing in his hand will be used.
4. **Every action says what it does before you press it,** in the button's own words or one short line.
5. **The HUD is small.** It was to be 40 to 50 per cent smaller than before (compare `hudsize-before` with
   `hudsize-3d`, same script, same seed), with restrained borders and a plain typeface for running text.
   Smaller to look at must not mean harder to press: touch targets at least 44 points, and buttons far
   enough apart not to be hit by mistake.
6. **No pile of text.** More than two pieces of passing text at once (bubbles, boards, hint lines, strips,
   cards) is a problem; text covering the action, the main button's line or other text is worse.
7. **Pressing something visibly does something, at once.** A blow reads as a blow (recoil, blood, shake); a
   thing used reads as used. Nothing important happens off screen.
8. **Capture and death are shown happening** (grabbed, cuffed, dragged, splattered) before any fade or
   newspaper. The newspaper is the punchline, not a substitute. No flicker.
9. **The worn face is part of him,** in every direction he turns, never floating over him; putting it on is
   grotesque and readable; nobody near him remarks on it.
10. **Ronson is on a lead you can see,** and his orders (guard, get, let off, here) are few, named, and do
    what they say.
11. **Detention is a place outside the ground** you can walk about in, with things to try, and it never
    leaves him inside the ground.
12. **Thumb zones.** Stick lower left, actions lower right, nothing that matters hidden under either.

Also judge: can the small text be read at phone size; is Grozz easy to find; does anything look cheap,
stretched or out of keeping with the rest of the art.

Do not judge whether the game is funny here; another critic does that. Do not suggest features: the smallest
change that would fix what you found.
