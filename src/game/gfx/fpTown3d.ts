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
 */

type Info = Record<string, { w: number; h: number; d: number }>;
interface Slot {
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
  private bytes: Uint8Array;
  private dead = false;
  private shown = 0;

  constructor(vw: number, vh: number, f: number, eye: number) {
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
      scene.add(new THREE.AmbientLight(0xffffff, Math.PI * 0.62));
      const sun = new THREE.DirectionalLight(0xfff0e0, Math.PI * 0.7);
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

  /** Where a building stands (its block in the 2D town, and how tall). Fetches its model the first time. */
  place(id: string, x0: number, x1: number, y0: number, y1: number, h: number) {
    if (this.dead) return;
    let s = this.slots.get(id);
    if (!s) {
      s = { code: this.slots.size + 1, obj: null, asked: false, x0, x1, y0, y1, h };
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
    if (!THREE || !this.loader || s.asked || !this.info[id]) return;
    s.asked = true;
    this.loader.load(
      `art/fp/3d/${id}.glb`,
      (g) => {
        if (this.dead || !this.scene) return;
        g.scene.traverse((o) => {
          const m = o as T3.Mesh;
          if (!m.isMesh) return;
          const old = m.material as T3.MeshStandardMaterial;
          if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals();
          // (no blending, and its alpha is its number: that's how the first-person picture knows whose pixel it is)
          m.material = new THREE.MeshLambertMaterial({ map: old.map ?? null, side: THREE.DoubleSide, blending: THREE.NoBlending, opacity: s.code / 255 });
          old.dispose?.();
        });
        s.obj = g.scene;
        this.fit(id, s);
        this.scene.add(g.scene);
      },
      undefined,
      () => {
        /* stays a painted block */
      },
    );
  }

  private fit(id: string, s: Slot) {
    const i = this.info[id];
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
    for (const s of this.slots.values()) if (s.obj) any = true;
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
