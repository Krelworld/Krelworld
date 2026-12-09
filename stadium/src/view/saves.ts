// A saved game on the phone (owner, 3 Dec: "add a save feature (can save from the checkpoints)"). One slot: the
// checkpoint chosen, the ones before it (so going back further still works after a load), and the tournament as it
// stood that morning. Kept in IndexedDB, which stores the world's state as it is (a structured copy, the same as a
// checkpoint) and has room for it; localStorage has neither. Every call is wrapped: a private window, a full
// phone or blocked storage means no save, never a fault.
import type { Checkpoint } from "../stadium/game";
import type { Campaign } from "../stadium/campaign";

export interface Save {
  v: 1;
  /** When it was saved (ms since 1970). */
  at: number;
  /** The checkpoint it goes back to. */
  id: Checkpoint["id"];
  label: string;
  /** "quarter-final", "semi-final", "final". */
  round: string;
  campaign: Campaign;
  cps: Checkpoint[];
  /** The day's kick-off (seconds after the coach): 540, or a minute for a quick start. */
  kickoffAt?: number;
}

const DB = "knockout-day", STORE = "saves", SLOT = "slot1";

function db(): Promise<IDBDatabase | null> {
  return new Promise((res) => {
    try {
      const rq = indexedDB.open(DB, 1);
      rq.onupgradeneeded = () => { try { rq.result.createObjectStore(STORE); } catch { /* already there */ } };
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => res(null);
      rq.onblocked = () => res(null);
    } catch { res(null); }
  });
}

/** The save on this phone, if there is one. */
export async function savedGame(): Promise<Save | null> {
  const d = await db();
  if (!d) return null;
  return new Promise((res) => {
    try {
      const rq = d.transaction(STORE, "readonly").objectStore(STORE).get(SLOT);
      rq.onsuccess = () => { const sv = rq.result as Save | undefined; d.close(); res(sv && sv.v === 1 && sv.cps?.some((c) => c.id === sv.id) ? sv : null); };
      rq.onerror = () => { d.close(); res(null); };
    } catch { d.close(); res(null); }
  });
}

/** Keep this one (it replaces the last). Says whether it worked. */
export async function writeSave(sv: Save): Promise<boolean> {
  const d = await db();
  if (!d) return false;
  return new Promise((res) => {
    try {
      const tx = d.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(sv, SLOT);
      tx.oncomplete = () => { d.close(); res(true); };
      tx.onerror = tx.onabort = () => { d.close(); res(false); };
    } catch { d.close(); res(false); }
  });
}

/** "Kick-off, semi-final, 3 Dec 21:04". */
export function saveLabel(sv: Save): string {
  const t = new Date(sv.at), mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][t.getMonth()];
  return `${sv.label}, ${sv.round}, ${t.getDate()} ${mon} ${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
}

/** What the title screen chose: the film and a new tournament, the save, or straight to a seat at kick-off. */
export type BootChoice = { kind: "new" } | { kind: "load"; save: Save } | { kind: "quick" } | { kind: "free" };
export const BOOT: { choice: BootChoice } = { choice: { kind: "new" } };
