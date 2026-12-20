import type * as T3 from "three";

/**
 * The town's buildings as real 3D models, for first person (laptops only; nothing here is fetched until you are in
 * the town in first person). The models are Meshy's, made from each building's own picture and shrunk to game size
 * (public/art/fp/3d).
 *
 * They're drawn by the graphics card into a small hidden picture the size of the first-person one, from the same
 * eye, and read back: gfx/firstPerson.ts then puts each building's pixels into its own picture where that
 * building's block comes in its back-to-front order, so everything else in the town still goes in front of and
 * behind them as before. A pixel's alpha says whose it is (the building's number), 0 for nobody's.
 *
 * Until a building's model has arrived (or if the graphics card won't play), it stays the painted block it was.
 *
 * Props have models too (the tower, the fountain, trees, lamps, the big machines in rooms: the entries in info.json
 * with `keys`, the 2D pictures they stand for). One model serves every prop that uses that picture; each stays its
 * flat picture until its model is standing there.
 */

/** Which model stands for which 2D picture (fetched once, the first time first person asks; small). */
let propsAsked: Promise<Record<string, string>> | null = null;
let propsNow: Record<string, string> | null = null;
export function fpPropModels(): Record<string, string> | null {
  if (!propsAsked) {
    propsAsked = fetch("art/fp/3d/info.json")
      .then((r) => (r.ok ? r.json() : {}))
      .then((j: Record<string, { keys?: string[] }>) => {
        const m: Record<string, string> = {};
        for (const [id, v] of Object.entries(j)) for (const k of v.keys ?? []) m[k] = id;
        return (propsNow = m);
      })
      .catch(() => (propsNow = {}));
  }
  return propsNow;
}


type Info = Record<string, { w: number; h: number; d: number }>;
interface Slot {
  /** Which model (several props can share one). */
  model: string;
  code: number;
  obj: T3.Object3D | null;
  asked: boolean;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  h: number;
}

export class FpTown3d {
  /** The picture, a row at a time from the BOTTOM up (as the card hands it back); null until there's one. */
  pix: Uint32Array | null = null;
  private vw: number;
  private vh: number;
  private f: number;
  private eye: number;
  private three: typeof T3 | null = null;
  private renderer: T3.WebGLRenderer | null = null;
  private scene: T3.Scene | null = null;
  private camera: T3.PerspectiveCamera | null = null;
  private loader: { load: (url: string, ok: (g: { scene: T3.Object3D }) => void, prog?: unknown, bad?: (e: unknown) => void) => void } | null = null;
  private info: Info = {};
  private slots = new Map<string, Slot>();
  /** Models that have arrived (null: on its way), and who's waiting for each. */
  private models = new Map<string, T3.Object3D | null>();
  private indoor: boolean;
  private bytes: Uint8Array;
  private dead = false;
  private shown = 0;

  constructor(vw: number, vh: number, f: number, eye: number, indoor = false) {
    this.indoor = indoor;
    this.vw = vw;
    this.vh = vh;
    this.f = f;
    this.eye = eye;
    this.bytes = new Uint8Array(vw * vh * 4);
    void this.boot();
  }

  private async boot() {
    try {
      const [THREE, gl, info] = await Promise.all([import("three"), import("three/examples/jsm/loaders/GLTFLoader.js"), fetch("art/fp/3d/info.json").then((r) => (r.ok ? r.json() : {}))]);
      if (this.dead) return;
      const canvas = document.createElement("canvas");
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: false, powerPreference: "high-performance" });
      renderer.setPixelRatio(1);
      renderer.setSize(this.vw, this.vh, false);
      renderer.setClearColor(0x000000, 0);
      const scene = new THREE.Scene();
      // dusk: a soft light everywhere, and a stronger one from in front, to the left and above (so the fronts read
      // as their pictures do, one side is in shade, and the roofs catch it)
      scene.add(new THREE.AmbientLight(0xffffff, Math.PI * (this.indoor ? 0.78 : 0.62)));
      const sun = new THREE.DirectionalLight(0xfff0e0, Math.PI * (this.indoor ? 0.5 : 0.7));
      sun.position.set(-0.5, 0.8, 0.6);
      scene.add(sun);
      const camera = new THREE.PerspectiveCamera((Math.atan(this.vh / 2 / this.f) * 360) / Math.PI, this.vw / this.vh, 6, 9000);
      this.three = THREE;
      this.renderer = renderer;
      this.scene = scene;
      this.camera = camera;
      this.info = info as Info;
      this.loader = new gl.GLTFLoader() as unknown as FpTown3d["loader"];
      for (const [id, s] of this.slots) this.ask(id, s);
    } catch {
      this.dead = true;
    }
  }

  /** Is there a model for this building at all? */
  has(id: string): boolean {
    return !this.dead && (!this.three || !!this.info[id]);
  }

  /** Has the list of models arrived (and the card is playing)? */
  get ready(): boolean {
    return !this.dead && !!this.three;
  }

  /** A model's own size (its width, height and depth), once the list has arrived. */
  dims(model: string): { w: number; h: number; d: number } | null {
    return this.info[model] ?? null;
  }

  /**
   * Where a building (or a prop) stands: its block in the 2D town, and how tall. Fetches its model the first time.
   * `model` is whose model to use when `id` is one of several things sharing it.
   */
  place(id: string, x0: number, x1: number, y0: number, y1: number, h: number, model = id) {
    if (this.dead) return;
    let s = this.slots.get(id);
    if (!s) {
      s = { model, code: this.slots.size + 1, obj: null, asked: false, x0, x1, y0, y1, h };
      if (s.code > 250) return;
      this.slots.set(id, s);
    }
    s.x0 = x0;
    s.x1 = x1;
    s.y0 = y0;
    s.y1 = y1;
    s.h = h;
    if (s.obj) this.fit(id, s);
    else this.ask(id, s);
  }

  private ask(id: string, s: Slot) {
    const THREE = this.three;
    if (!THREE || !this.loader || s.asked || !this.info[s.model]) return;
    s.asked = true;
    const have = this.models.get(s.model);
    if (have) return this.stand(id, s, have);
    if (have === null) return void (s.asked = false); // on its way: asked again next time it's placed
    this.models.set(s.model, null);
    this.loader.load(
      `art/fp/3d/${s.model}.glb`,
      (g) => {
        if (this.dead || !this.scene) return;
        g.scene.traverse((o) => {
          const m = o as T3.Mesh;
          if (m.isMesh && !m.geometry.attributes.normal) m.geometry.computeVertexNormals();
        });
        this.models.set(s.model, g.scene);
        // everything that was waiting for it
        for (const [id2, s2] of this.slots) if (s2.model === s.model && !s2.obj) this.stand(id2, s2, g.scene);
      },
      undefined,
      () => {
        /* stays a painted block */
      },
    );
  }

  /** Stand a copy of a model where this thing is: the shape and picture are shared, the material is its own. */
  private stand(id: string, s: Slot, model: T3.Object3D) {
    const THREE = this.three;
    if (!THREE || !this.scene || s.obj) return;
    const obj = model.clone(true);
    obj.traverse((o) => {
      const m = o as T3.Mesh;
      if (!m.isMesh) return;
      const old = m.material as T3.MeshStandardMaterial;
      // (no blending, and its alpha is its number: that's how the first-person picture knows whose pixel it is)
      m.material = new THREE.MeshLambertMaterial({ map: old.map ?? null, side: THREE.DoubleSide, blending: THREE.NoBlending, opacity: s.code / 255 });
    });
    s.asked = true;
    s.obj = obj;
    this.fit(id, s);
    this.scene.add(obj);
  }

  private fit(_id: string, s: Slot) {
    const i = this.info[s.model];
    if (!s.obj || !i) return;
    s.obj.position.set((s.x0 + s.x1) / 2, 0, (s.y0 + s.y1) / 2);
    s.obj.scale.set((s.x1 - s.x0) / i.w, s.h / i.h, (s.y1 - s.y0) / i.d);
    s.obj.updateMatrixWorld(true);
  }

  /** A building's number in the picture, once its model is standing there (0: not yet, draw the painted block). */
  code(id: string): number {
    const s = this.slots.get(id);
    return s && s.obj && this.pix ? s.code : 0;
  }

  /** Draw the town from here: at (cx, cy) in the 2D town, facing (fx, fy), with the horizon on row hy. */
  render(cx: number, cy: number, fx: number, fy: number, hy: number): boolean {
    const r = this.renderer;
    const cam = this.camera;
    if (this.dead || !r || !cam || !this.scene) return false;
    let any = false;
    for (const s of this.slots.values()) {
      if (!s.obj) continue;
      any = true;
      // (one you're standing in isn't drawn: cut open by the camera, it would only get in the way of the others)
      s.obj.visible = !(cx > s.x0 - 8 && cx < s.x1 + 8 && cy > s.y0 - 8 && cy < s.y1 + 8);
    }
    if (!any) return false;
    try {
      cam.position.set(cx, this.eye, cy);
      cam.up.set(0, 1, 0);
      cam.lookAt(cx + fx, this.eye, cy + fy);
      // (looking up and down slides the picture, as it does in the painted view: no tilt)
      cam.setViewOffset(this.vw, this.vh, 0, this.vh / 2 - hy, this.vw, this.vh);
      r.render(this.scene, cam);
      const gl = r.getContext();
      gl.readPixels(0, 0, this.vw, this.vh, gl.RGBA, gl.UNSIGNED_BYTE, this.bytes);
      if (!this.pix) this.pix = new Uint32Array(this.bytes.buffer);
      this.shown++;
      return true;
    } catch {
      this.dead = true;
      this.pix = null;
      return false;
    }
  }

  /** For tests: how many models are standing, and how many frames have been drawn. */
  state(): { models: number; frames: number; dead: boolean } {
    let n = 0;
    for (const s of this.slots.values()) if (s.obj) n++;
    return { models: n, frames: this.shown, dead: this.dead };
  }

  destroy() {
    this.dead = true;
    this.pix = null;
    try {
      this.scene?.traverse((o) => {
        const m = o as T3.Mesh;
        if (!m.isMesh) return;
        m.geometry.dispose();
        const mat = m.material as T3.MeshLambertMaterial;
        mat.map?.dispose();
        mat.dispose();
      });
      this.renderer?.dispose();
      this.renderer?.forceContextLoss();
    } catch {
      /* nothing */
    }
    this.renderer = null;
    this.scene = null;
  }
}
