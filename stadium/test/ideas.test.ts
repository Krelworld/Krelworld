// Ideas (owner, 3 Dec): "if you start any of those ways, there could be a cool microtonal Japanese chip tune sound
// effect (vary these) with an onscreen thing that you can press that suggest what you can maybe do with said item…
// not too obnoxious or repetitive or spammy… some way of seeing ideas and what to do with items that's intuitive and
// not too much of a text dump". The chip, the chime's spacing and the bag's Ideas tab are the view's (played in
// tools/qa/scenarios/ideas.json); here, what they stand on.
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync, statSync } from "node:fs";
import { ITEM_DEFS } from "../src/core/items";
import { LEADS } from "../src/stadium/entries";
import { newCampaign } from "../src/stadium/campaign";
import { SHOPS } from "../src/stadium/rules";
import { ITEM_TIPS, WAY_ITEMS } from "../src/view/itemhelp";

test("everything that opens a way is a real thing with a line for what it is for, short enough to read at a glance", () => {
  for (const def of WAY_ITEMS) {
    assert.ok(ITEM_DEFS[def], `${def} is not a thing`);
    assert.ok(ITEM_TIPS[def], `${def} has nothing to say`);
    assert.ok(ITEM_TIPS[def].length <= 110, `${def}: ${ITEM_TIPS[def].length} characters is a paragraph`);
  }
  // Things that are only for hitting people with do not sound the chime.
  for (const def of ["bottle", "chair", "pool_cue", "brick", "pint", "pie"]) assert.ok(!WAY_ITEMS.has(def), def);
});

test("six chimes, each short, and the game knows them by name", () => {
  const audio = readFileSync("src/view/audio.ts", "utf8");
  for (let i = 1; i <= 6; i++) {
    assert.ok(existsSync(`assets/audio/idea_${i}.mp3`), `idea_${i}.mp3`);
    assert.ok(statSync(`assets/audio/idea_${i}.mp3`).size < 22000, "a chime is under two seconds");
    assert.ok(audio.includes(`"idea_${i}"`));
  }
  const view = readFileSync("src/view/stadium.ts", "utf8");
  assert.match(view, /ideaChimeAt < 25000/, "never two inside twenty-five seconds");
  assert.match(view, /\(this\.ideaChimeN \+ 5\) % 6/, "all six before any comes again");
});

test("a way in heard about has a first sentence that stands by itself (it is the line in Ideas)", () => {
  for (const l of LEADS) {
    const first = l.how.split(/(?<=[.!?])\s+/)[0];
    assert.ok(first.length >= 20 && first.length <= 120, `${l.id}: "${first}"`);
  }
});

test("he starts with fifty quid: Del's ticket and nothing else, or a knife and change, not the ticket office", () => {
  const money = newCampaign().money;
  assert.equal(money, 50);
  assert.ok(SHOPS.tout.stock.ticket <= money && SHOPS.ticket.stock.ticket > money);
  assert.ok(money - SHOPS.tout.stock.ticket < SHOPS.surplus.stock.knife, "a ticket leaves him short of a blade");
  const opening = readFileSync("src/view/opening.ts", "utf8");
  assert.match(opening, /I've only got fifty quid\./); assert.match(opening, /"\+£50"/);
  assert.doesNotMatch(opening, /forty quid/i);
});
