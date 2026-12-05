// Asset packs: the game's few hundred pictures and sounds travel as three bundle files (art,
// audio, everything else) with an index, so the published page needs only a handful of files.
// At start-up they're fetched once; after that, any request the game makes for one of the files
// inside (Phaser's loader uses XHR, the audio uses fetch, the HTML uses <img src>) is answered from
// memory. Without packs (local development) nothing changes: files load from their own paths.

interface Entry { pack: string; off: number; len: number; type: string }
const files = new Map<string, Entry>();
// (Held as Blobs, not ArrayBuffers: sixty megabytes of packs kept in the page's own memory for the whole session was
// a good part of what a phone had to find room for. A Blob's bytes are the browser's to keep where it likes, and a
// slice of one is read only when something asks for it.)
const packs = new Map<string, Blob>();
const blobUrls = new Map<string, string>();
const baseDir = () => new URL(".", location.href).pathname;

/** "art/fan-rot.png" for anything that points at one of our files, however it was written. */
function norm(url: string | URL): string | null {
  try {
    const u = new URL(String(url), location.href);
    if (u.origin !== location.origin) return null;
    const b = baseDir();
    return u.pathname.startsWith(b) ? decodeURIComponent(u.pathname.slice(b.length)) : null;
  } catch { return null; }
}
const lookup = (url: string | URL) => { const p = norm(url); return p ? files.get(p) : undefined; };
const blobOf = (e: Entry) => packs.get(e.pack)!.slice(e.off, e.off + e.len, e.type);
const bytesOf = (e: Entry) => blobOf(e).arrayBuffer();

/** A URL for an asset: a blob URL if it's in a pack, else its own path. For <img src>. */
export function assetURL(path: string): string {
  const e = files.get(path);
  if (!e) return path;
  let u = blobUrls.get(path);
  if (!u) { u = URL.createObjectURL(blobOf(e)); blobUrls.set(path, u); }
  return u;
}

/** Fetch the packs (if this build has them) and start answering requests from them. */
export async function loadPacks(progress: (done: number, total: number) => void): Promise<void> {
  let index: { packs: Record<string, number>; files: Record<string, [string, number, number, string]>; v?: string };
  try {
    // Never a stale index: it's tiny, and it names the version of the packs to fetch.
    const r = await fetch(`packs/index.json?t=${Date.now()}`, { cache: "no-store" });
    if (!r.ok) return;
    index = await r.json();
  } catch { return; }
  const total = Object.values(index.packs).reduce((a, b) => a + b, 0);
  // (Owner, 5 Dec: "the game now doesn't load". One pack cut short by a dropped signal, or a half-kept copy in the
  // phone's cache, used to be swallowed, and the game started with no pictures. Each pack is now checked against
  // the size the index gives, and fetched again, past the cache, up to three times; after that, loadPacks fails.)
  const got = new Map<string, number>();
  const one = async (name: string, attempt: number): Promise<void> => {
    const url = `packs/${name}.pack.mp3${index.v ? `?v=${index.v}` : ""}`;
    const r = await fetch(url, attempt ? { cache: "reload" } : undefined);
    if (!r.ok) throw new Error(`pack ${name}: HTTP ${r.status}`);
    let blob: Blob;
    if (!r.body) blob = await r.blob();
    else {
      // Read in chunks so there's a progress bar on a slow phone connection.
      const reader = r.body.getReader(), chunks: Uint8Array[] = [];
      for (;;) {
        const { done: end, value } = await reader.read();
        if (end) break;
        chunks.push(value); got.set(name, (got.get(name) ?? 0) + value.byteLength);
        progress([...got.values()].reduce((a, b) => a + b, 0), total);
      }
      blob = new Blob(chunks as BlobPart[]);
    }
    if (blob.size !== index.packs[name]) throw new Error(`pack ${name}: ${blob.size} of ${index.packs[name]} bytes`);
    packs.set(name, blob); got.set(name, blob.size);
    progress([...got.values()].reduce((a, b) => a + b, 0), total);
  };
  await Promise.all(Object.keys(index.packs).map(async (name) => {
    for (let attempt = 0; ; attempt++) {
      try { await one(name, attempt); return; } catch (e) {
        got.set(name, 0);
        if (attempt >= 2) throw e;
        await new Promise((res) => setTimeout(res, 800 * (attempt + 1)));
      }
    }
  }));
  for (const [path, [pack, off, len, type]] of Object.entries(index.files)) files.set(path, { pack, off, len, type });
  install();
}

function install(): void {
  // fetch(): the sound loader.
  const realFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const e = lookup(typeof input === "string" || input instanceof URL ? input : input.url);
    if (!e) return realFetch(input, init);
    return Promise.resolve(new Response(blobOf(e), { status: 200, headers: { "Content-Type": e.type } }));
  };
  // XMLHttpRequest: Phaser's loader. Answer from the pack, firing the usual events.
  const X = XMLHttpRequest.prototype as XMLHttpRequest & { __pack?: Entry };
  const realOpen = X.open, realSend = X.send;
  X.open = function (this: XMLHttpRequest & { __pack?: Entry }, method: string, url: string | URL, ...rest: unknown[]) {
    this.__pack = lookup(url);
    return (realOpen as (...a: unknown[]) => void).call(this, method, url, ...rest);
  } as typeof X.open;
  X.send = function (this: XMLHttpRequest & { __pack?: Entry }, body?: Document | XMLHttpRequestBodyInit | null) {
    const e = this.__pack;
    if (!e) return realSend.call(this, body);
    const rt = this.responseType;
    const def = (k: string, v: unknown) => Object.defineProperty(this, k, { configurable: true, get: () => v });
    const fail = () => { this.dispatchEvent(new ProgressEvent("error")); this.dispatchEvent(new ProgressEvent("loadend")); };
    void bytesOf(e).then((bytes) => {
      const text = rt === "" || rt === "text" || rt === "json" ? new TextDecoder().decode(bytes) : null;
      const response = rt === "blob" ? blobOf(e) : rt === "arraybuffer" ? bytes : rt === "json" ? JSON.parse(text!) : text;
      def("readyState", 4); def("status", 200); def("statusText", "OK"); def("response", response);
      if (text !== null) def("responseText", text);
      def("responseURL", new URL(e.pack, location.href).href);
      this.dispatchEvent(new ProgressEvent("progress", { lengthComputable: true, loaded: e.len, total: e.len }));
      this.dispatchEvent(new Event("readystatechange"));
      this.dispatchEvent(new ProgressEvent("load", { lengthComputable: true, loaded: e.len, total: e.len }));
      this.dispatchEvent(new ProgressEvent("loadend", { lengthComputable: true, loaded: e.len, total: e.len }));
    }, fail);
  } as typeof X.send;
}
