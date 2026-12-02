// Street and room props as real 3D models instead of flat pictures (WP4 follow-up). Made by Meshy from the
// current pictures and prepared by tools/bench/prep_prop.py: sized in metres, cut down, their colour baked
// at the world's 32 texels a metre with a small palette and drawn with nearest filtering, so they have the
// same pixel size as the painted walls round them. Off unless the address says ?props=meshy, until judged.
//
// Every copy of one kind is merged into a single mesh (one draw call, plus one for the shadow), and once
// it is in the world the scene is told to stop drawing that picture (World3D.replace). The sim is not
// touched: what you bump into is still the prop's wall in layout.ts.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { placements } from "../world";
import { STRETCH } from "./cam";
import type { World3D } from "./world3d";

const q = typeof location !== "undefined" ? new URLSearchParams(location.search) : new URLSearchParams();
export const PROPS3D = q.get("props") === "meshy";

/** The props that have a model: which way the model's front faces (0 = south, towards the camera). */
export const PROP_MODELS: Record<string, { turn: number }> = {
  phonebox: { turn: 0 }, busstop: { turn: 0 }, burgervan: { turn: Math.PI }, bin: { turn: 0 }, bench: { turn: 0 },
};

export function buildProps(w: World3D): void {
  if (!PROPS3D) return;
  const all = placements(w.host.venue);
  const loader = new GLTFLoader();
  for (const key of Object.keys(PROP_MODELS)) {
    const here = all.filter((p) => p.key === key && !p.flat);
    if (!here.length) continue;
    loader.load(`bench/props/${key}.glb`, (gltf) => {
      try {
        let src: THREE.Mesh | null = null;
        gltf.scene.updateMatrixWorld(true);
        gltf.scene.traverse((o) => { if (!src && (o as THREE.Mesh).isMesh) src = o as THREE.Mesh; });
        if (!src) return;
        const mesh0 = src as THREE.Mesh;
        const base = mesh0.geometry.clone().applyMatrix4(mesh0.matrixWorld);
        base.computeBoundingBox();
        const bb = base.boundingBox!, depth = bb.max.z - bb.min.z;
        const parts: THREE.BufferGeometry[] = [];
        for (const p of here) {
          // The picture's foot is the front edge of the thing; the model's centre sits half its depth behind.
          const m = new THREE.Matrix4().makeTranslation(p.x, 0, p.y - depth / 2)
            .multiply(new THREE.Matrix4().makeRotationY(PROP_MODELS[key].turn))
            .multiply(new THREE.Matrix4().makeScale(p.flip ? -1 : 1, STRETCH, 1));
          parts.push(base.clone().applyMatrix4(m));
        }
        const geo = mergeGeometries(parts, false);
        if (!geo) return;
        const old = mesh0.material as THREE.MeshStandardMaterial;
        const map = old.map ?? null;
        if (map) { map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestMipmapLinearFilter; map.anisotropy = Math.min(4, w.host.maxAniso); map.needsUpdate = true; }
        // Flipped copies are mirrored, so both faces are drawn.
        const mat = new THREE.MeshLambertMaterial({ map, side: here.some((p) => p.flip) ? THREE.DoubleSide : THREE.FrontSide });
        old.dispose();
        const mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = mesh.receiveShadow = true; mesh.name = `prop-${key}`;
        w.root.add(mesh);
        for (const p of here) w.replace(key, p.x, p.y);
      } catch (e) { console.warn("prop model", key, e); }
    }, undefined, (e) => console.warn("prop model", key, e));
  }
}
