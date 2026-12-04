// What's that? A tap on a thing in the world says what it is and what it's for (owner, 4 Dec: "not clear what any of
// this stuff is to a casual player, no obvious explanation or way to click it and see"). Read-only, like the ideas:
// one card at a time, through the same ticker line, and the tap still walks him there.
import type { World } from "../core/world";
import { VENUE } from "../stadium/layout";
import { ballSpots } from "../stadium/balls";
import { plantSpots } from "../stadium/scheme_special";
import { CURIOS } from "./curios";

export interface Look { id: string; name: string; text: string; at: (w: World) => { x: number; y: number } | null | undefined; w: number; h: number }

const yard = () => VENUE.id !== "final";
const NAMES: Record<string, string> = {
  dog: "Ronson", cellar: "Cellar hatch", publadder: "Ladder", pigeons_w: "Pigeons", barriers: "Crowd barriers", board: "Newsboard",
  pigeons_e: "Pigeons", lorry: "Drayman's lorry", hose: "The standpipe", flask: "His flask", policevan: "Police van", burgervan: "Burger van",
  staffdoor: "Staff door", scaffold: "Scaffolding", bus: "Their team coach", lenny: "Lenny the Lion", del: "Dodgy Del", pawn: "Cash Kings",
  bootbag: "Boot bag", hotel: "The team hotel",
};

export const LOOKS: Look[] = [
  { id: "vend", name: "Experimental balls", w: 3, h: 2.6, at: () => { if (!yard()) return null; const v = ballSpots().vend; return { x: (v.x0 + v.x1) / 2, y: v.y1 }; },
    text: "Official experimental match balls. Buy one at a window, put it in the tower next door and pull the lever: it flies over the stand into the game. Each kind does something different." },
  { id: "feeder", name: "Ball feeder", w: 1.8, h: 3.4, at: () => { if (!yard()) return null; const f = ballSpots().feeder; return { x: (f.x0 + f.x1) / 2, y: f.y1 }; },
    text: "The ball feeder. A ball in the top and a pull on the lever, and it goes up and over the stand on to the pitch." },
  { id: "plant", name: "Hydration plant", w: 2.6, h: 2.4, at: () => { if (!yard()) return null; const p = plantSpots(); return { x: p.cx, y: p.y1 }; },
    text: "The players' water. HOME runs to England's dressing room, VISITORS to the other lot's at the hotel. Whatever goes in a hatch, that team drinks." },
  ...CURIOS.map((c) => ({ id: c.id, name: NAMES[c.id] ?? "Look", text: c.text, at: c.at, w: c.r * 0.6, h: 2.2 })),
];
