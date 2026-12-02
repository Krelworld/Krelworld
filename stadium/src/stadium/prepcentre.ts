// THE PREPARATION CENTRE (WP7, bible section 11). Five machines in a row across the plaza from the turnstiles,
// and a dial that says who gets what they make. See docs/WP7_BUILD_SPEC.md.
import { PREPCENTRE, VENUE } from "./layout";

export type Machine = "press" | "printer" | "programmer" | "gramophone" | "telex";
export const MACHINES: Machine[] = ["press", "printer", "programmer", "gramophone", "telex"];
/** What each window makes, machine by machine, in window order (left to right). */
export const WINDOWS: Record<Machine, string[]> = {
  press: ["springs"],
  printer: ["attack", "bus", "keeper"],
  programmer: ["party"],
  gramophone: ["polite", "team", "me", "kill", "drill"],
  telex: ["var"],
};
/** The machines' names as painted on them. */
export const MACHINE_NAME: Record<Machine, string> = {
  press: "THE BOOT PRESS", printer: "THE TACTICS PRINTER", programmer: "THE CELEBRATION PROGRAMMER", gramophone: "THE TEAM TALK GRAMOPHONE", telex: "THE VAR TELEX",
};
/** What is painted on each window's card. */
export const CARD: Record<string, string> = {
  springs: "SPRINGS", attack: "ALL OUT ATTACK", bus: "PARK THE BUS", keeper: "MARK THEIR KEEPER", party: "CELEBRATE EVERYTHING",
  polite: "MANNERS", team: "TEAMWORK", me: "ME ME ME", kill: "KILL", drill: "DISCIPLINE", var: "VAR COMPLAINT",
};

const mx = (x: number) => (VENUE.id === "sf" ? -x : x);

/** Where everything is at this ground (the semi-final mirrors x). */
export function prepSpots() {
  const P = PREPCENTRE, flip = VENUE.id === "sf";
  const machines = MACHINES.map((id) => {
    const mc = P.machines[id];
    return {
      id, x0: Math.min(mx(mc.x0), mx(mc.x1)), x1: Math.max(mx(mc.x0), mx(mc.x1)), y0: P.y0, y1: P.y1, h: mc.h,
      /** Each window: what it makes, where it is on the machine's front, and where to stand at it. */
      windows: mc.windows.map((x, i) => ({ kind: WINDOWS[id][i], x: mx(x), y: P.y1, stand: { x: mx(x), y: P.standY } })),
    };
  });
  return {
    flip, y0: P.y0, y1: P.y1, standY: P.standY, machines,
    gantry: { x0: Math.min(mx(P.gantry.x0), mx(P.gantry.x1)), x1: Math.max(mx(P.gantry.x0), mx(P.gantry.x1)), y: P.gantry.y, z0: P.gantry.z0, z1: P.gantry.z1 },
    dial: { x: mx(P.dial.x), y: P.dial.y, stand: { x: mx(P.dial.stand.x), y: P.dial.stand.y } },
    /** The tube, [x, y, height], from the top of the mast into the outer wall. */
    run: P.run.map(([x, y, z]) => [mx(x), y, z] as [number, number, number]),
  };
}
