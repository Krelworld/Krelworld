// The art benchmark (WP4): two Meshy models dropped into the world as live meshes, only when the
// address says ?bench=meshy (or meshy22). A pub with its interior open, and a section of a ball
// delivery machine whose wheels, gears and rollers turn. They come from tools/bench/prep_mesh.py
// (scaled to metres, cut down, JPEG textures) and load from bench/models/ beside the game, never
// from the packs. Nothing in the sim knows they are there: you can walk through them.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { BENCH } from "../sprites";
import { STRETCH } from "./cam";
import type { World3D } from "./world3d";

/** Where each one stands (game x, y of its centre on the ground) and which way it faces (degrees). */
export const BENCH_MODELS = [
  { file: "pub.glb", x: 2, y: 67.5, turn: 0 },
  { file: "machine.glb", x: -11, y: 78.5, turn: 0 },
];

export function buildBench(w: World3D): void {
  if (!BENCH) return;
  const loader = new GLTFLoader();
  for (const m of BENCH_MODELS) {
    loader.load(`bench/models/${m.file}`, (gltf) => {
      try {
        const g = gltf.scene, spins: { o: THREE.Object3D; axis: "x" | "y" | "z"; rate: number }[] = [];
        g.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (mesh.isMesh) {
            // The world's own light (Lambert under the hemisphere and the low sun), not the model's gloss.
            const old = mesh.material as THREE.MeshStandardMaterial;
            mesh.material = new THREE.MeshLambertMaterial({ map: old.map ?? null, color: old.map ? 0xffffff : old.color });
            if (old.map) { old.map.colorSpace = THREE.SRGBColorSpace; old.map.anisotropy = Math.min(4, w.host.maxAniso); }
            old.dispose();
            // Turning parts take no part in the shadow pass (each would be another draw call there).
            mesh.castShadow = !/^spin_/.test(mesh.name); mesh.receiveShadow = true;
          }
          const sm = /^spin_([xyz])_(\d+)/.exec(o.name);
          // Big wheels turn slowly, small gears quickly, and every other one the other way, as if meshed.
          if (sm) { const n = Number(sm[2]), box = new THREE.Box3().setFromObject(o), size = Math.max(0.1, box.getSize(new THREE.Vector3()).length());
            spins.push({ o, axis: sm[1] as "x" | "y" | "z", rate: (n % 2 ? -1 : 1) * 1.6 / size }); }
        });
        g.rotation.y = (m.turn * Math.PI) / 180;
        g.scale.set(1, STRETCH, 1);
        g.position.set(m.x, 0, m.y);
        if (spins.length) {
          // Turned just before each frame is drawn (no timer of its own; it stops when the world does).
          let last = performance.now();
          const anchor = g.getObjectByProperty("isMesh", true) as THREE.Mesh | undefined;
          if (anchor) anchor.onBeforeRender = () => {
            const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
            for (const s of spins) s.o.rotation[s.axis] += s.rate * dt;
          };
        }
        w.root.add(g);
      } catch (e) { console.warn("bench model", m.file, e); }
    }, undefined, (e) => console.warn("bench model", m.file, e));
  }
}
