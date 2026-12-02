// The preparation centre's machinery, made ahead of WP5 (Meshy models, prepared by tools/bench/prep_prop.py
// with --spin so wheels, gears and rollers turn). Not in the game yet: `?machines=1` lines them up in the
// service alley west of the pub (x about -63.5, running north) so they can be looked at in the world's
// light, at the game's camera, beside its sprites. Nothing in the sim knows they are there.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { STRETCH } from "./cam";
import type { World3D } from "./world3d";

const q = typeof location !== "undefined" ? new URLSearchParams(location.search) : new URLSearchParams();
export const MACHINES = q.get("machines") === "1";

/** In order up the alley (from the pub end northwards), and the gap each needs. */
export const MACHINE_SET: { file: string; gap: number }[] = [
  { file: "vending", gap: 3 }, { file: "feeder", gap: 3 }, { file: "pipejunction", gap: 3 }, { file: "conveyor", gap: 3.5 },
  { file: "printer", gap: 3.5 }, { file: "bootpress", gap: 3.5 }, { file: "celebration", gap: 3.5 }, { file: "var", gap: 3.5 },
  { file: "teamtalk", gap: 3.5 }, { file: "magnet", gap: 3.5 }, { file: "panel", gap: 3 }, { file: "geartower", gap: 3.5 },
  { file: "ball_exploding", gap: 1.5 }, { file: "ball_magnetic", gap: 1.5 }, { file: "ball_chocolate", gap: 1.5 }, { file: "ball_decoy", gap: 1.5 },
];
export const MACHINE_X = -63.5, MACHINE_Y0 = 60;

export function buildMachines(w: World3D): void {
  if (!MACHINES) return;
  const loader = new GLTFLoader();
  let y = MACHINE_Y0;
  for (const m of MACHINE_SET) {
    y -= m.gap; const at = y;
    loader.load(`bench/machines/${m.file}.glb`, (gltf) => {
      try {
        const g = gltf.scene, spins: { o: THREE.Object3D; axis: "x" | "y" | "z"; rate: number }[] = [];
        g.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (mesh.isMesh) {
            const old = mesh.material as THREE.MeshStandardMaterial, map = old.map ?? null;
            if (map) { map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.needsUpdate = true; }
            mesh.material = new THREE.MeshLambertMaterial({ map }); old.dispose();
            mesh.castShadow = !/^spin_/.test(mesh.name); mesh.receiveShadow = true;
          }
          const sm = /^spin_([xyz])_(\d+)/.exec(o.name);
          if (sm) { const size = Math.max(0.1, new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).length()); spins.push({ o, axis: sm[1] as "x" | "y" | "z", rate: (Number(sm[2]) % 2 ? -1 : 1) * 1.6 / size }); }
        });
        g.scale.set(1, STRETCH, 1); g.position.set(MACHINE_X, 0, at);
        if (spins.length) {
          let last = performance.now();
          const anchor = g.getObjectByProperty("isMesh", true) as THREE.Mesh | undefined;
          if (anchor) anchor.onBeforeRender = () => { const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; for (const s of spins) s.o.rotation[s.axis] += s.rate * dt; };
        }
        w.root.add(g);
      } catch (e) { console.warn("machine", m.file, e); }
    }, undefined, (e) => console.warn("machine", m.file, e));
  }
}
