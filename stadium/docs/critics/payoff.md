# Rubric: causality and payoff (the special footballs and the machine that delivers them)

You are judging one thing a player can do in this game: buy a strange football from a machine outside the
ground, send it in, and watch what it does to the match. Look at each bundle's contact sheet (`sheet.png`)
first, then open the frames you need at full size. `steps.log` says what the scripted player pressed;
`events.jsonl` is what the game says happened; `causes.json` says what followed from what and whether each
step was on screen. Frames named `...held...` are one moment frozen for the camera; everything else is the
game running.

These are the game's creator's own demands for this part of the game. Check every one and say which bundle
and frame shows it met or missed. "Can't tell from this evidence" is an answer.

1. **Simple to do.** Buy, carry, put in the feeder, pull the lever. No menu, no list, no settings. Each
   button says what it will do before it is pressed, and each ball says what it does before it is bought.
2. **The journey is visible.** The ball can be seen going into the machine, up, along a run over the wall
   and into the ground, waiting in a rack, and being thrown onto the pitch. A player should be able to point
   at where his ball is at any moment, or be told.
3. **It arrives when he was told it would** (kick-off, goal kick or corner), in the order he loaded them,
   and he can find out what is queued without a new screen.
4. **Each ball is its own thing at a glance.** On the pitch, from the seat, you can tell which ball it is
   and that it is not the ordinary one, before it does anything.
5. **Exploding:** goes off at its first kick; everyone near is thrown, either side; play restarts with a
   plain ball. The blast is a payoff: big, grotesque, seen.
6. **Magnetic:** flies to a horseshoe magnet he has hidden (ideally in their net). Ends change at half-time,
   so it can turn on England. You can see where the magnet is and that the ball went to it.
7. **Decoy:** a second ball the opposition take for the real one. Their "goal" does not count, and the game
   makes that ruling plain. Only the official ball scores.
8. **Chocolate:** the opposition stop to eat it, grotesquely, while England play on.
9. **It works whatever he is doing:** sat watching, outside the ground, or on the pitch as an England
   player, an opposition player, the referee, the mascot or a pitch invader. When he is near it, it happens
   to him too.
10. **Afterwards the state is clean:** one ball, one score, the match carrying on. Nothing left hanging.
11. **The payoff lands where he can see it, and he can tell he caused it.** If he is somewhere else, the
    game shows it or tells him. It should feel like the thing he paid for.
12. **England can still lose.** A ball is an investment and a gamble, not a win button. (The numbers
    you are given say how often England won with and without them.)

Also judge: does the machine look like part of this world or like a prop dropped into it; can the words on
it be read at phone size; is there ever more than one piece of passing text up at once, or text over the
action; does anything look cheap, stretched or out of keeping with the rest of the art.

Do not suggest new features: the smallest change that would fix what you found. Return the findings format
in `README.md`, with `"critic": "payoff"`.
