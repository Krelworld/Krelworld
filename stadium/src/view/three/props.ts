// Street and room props as real 3D models instead of flat pictures (WP4 follow-up). Made by Meshy from the
// current pictures and prepared by tools/bench/prep_prop.py: sized in metres, cut down, their colour baked
// at the world's 32 texels a metre with a small palette and drawn with nearest filtering, so they have the
// same pixel size as the painted walls round them. Files in assets/props3d/, packed with the misc pack.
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
/** On unless the address says ?props=0 (the owner's word, 2 Dec, after they passed the critic). */
export const PROPS3D = q.get("props") !== "0";

/** The props that have a model: which way the model's front faces (0 = south, towards the camera).
 *  Not the rigs' pictures (the burger van, the barriers, the newsboard, the pigeons): the scene draws their
 *  outline and their tricks (a barrier going over, chalk on the board) on the picture itself. */
export const PROP_MODELS: Record<string, { turn: number }> = {
  // Passed the critic (2 Dec, second round): the rest stay pictures (assets/bench/props/raw keeps their models).
  phonebox: { turn: 0 }, bin: { turn: 0 }, busstop: { turn: 0 }, crates: { turn: 0 }, gritbin: { turn: 0 },
  lamppost: { turn: 0 }, skip: { turn: 0 }, smokerbin: { turn: 0 },
  // Room furniture that passed (second round, 2 Dec); the rest stay pictures.
  camorack: { turn: 0 }, clothesrail: { turn: 0 }, guitarrack: { turn: 0 }, icebath: { turn: 0 }, kitbench: { turn: 0 }, massage: { turn: 0 },
  pooltable: { turn: 0 }, reception: { turn: 0 }, sofa: { turn: 0 }, tactics: { turn: 0 }, urinal: { turn: 0 },
};

export function buildProps(w: World3D): void {
  if (!PROPS3D) return;
  const all = placements(w.host.venue);
  const loader = new GLTFLoader();
  for (const key of Object.keys(PROP_MODELS)) {
    // (Not where the world already builds that thing in 3D itself, like the security office's desk.)
    const here = all.filter((p) => p.key === key && !p.flat && !w.replaces(key, p.x, p.y));
    if (!here.length) continue;
    loader.load(`props3d/${key}.glb`, (gltf) => {
      try {
        let src: THREE.Mesh | null = null;
        gltf.scene.updateMatrixWorld(true);
        gltf.scene.traverse((o) => { if (!src && (o as THREE.Mesh).isMesh) src = o as THREE.Mesh; });
        if (!src) return;
        const mesh0 = src as THREE.Mesh;
        const base = mesh0.geometry.clone().applyMatrix4(mesh0.matrixWorld);
        base.computeBoundingBox();
        const bb = base.boundingBox!, depth = bb.max.z - bb.min.z;
        // One mesh per 32 m square of the map for each kind, so what is off screen is not drawn.
        const cells = new Map<string, typeof here>();
        for (const p of here) { const c = `${Math.floor(p.x / 32)},${Math.floor(p.y / 32)}`; if (!cells.has(c)) cells.set(c, []); cells.get(c)!.push(p); }
        const old = mesh0.material as THREE.MeshStandardMaterial;
        const map = old.map ?? null;
        if (map) { map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.anisotropy = Math.min(4, w.host.maxAniso); map.needsUpdate = true; }
        // Flipped copies are mirrored, so both faces are drawn.
        const mat = new THREE.MeshLambertMaterial({ map, side: here.some((p) => p.flip) ? THREE.DoubleSide : THREE.FrontSide });
        const edgeMat = new THREE.MeshBasicMaterial({ color: 0x0c0a0e, side: THREE.BackSide });
        old.dispose();
        for (const [c, group] of cells) {
          const parts: THREE.BufferGeometry[] = [];
          for (const p of group) {
            // The picture's foot is the front edge of the thing; the model's centre sits half its depth behind.
            const m = new THREE.Matrix4().makeTranslation(p.x, 0, p.y - depth / 2)
              .multiply(new THREE.Matrix4().makeRotationY(PROP_MODELS[key].turn))
              .multiply(new THREE.Matrix4().makeScale(p.flip ? -1 : 1, STRETCH, 1));
            parts.push(base.clone().applyMatrix4(m));
          }
          const geo = mergeGeometries(parts, false);
          if (!geo) continue;
          geo.computeBoundingSphere();
          const mesh = new THREE.Mesh(geo, mat);
          mesh.castShadow = mesh.receiveShadow = true; mesh.name = `prop-${key}-${c}`;
          w.root.add(mesh);
          // The sprites' dark outline: the same shape blown up a little along its normals, its back faces drawn
          // in near-black behind it (one more draw call), thin enough to read like their one pixel.
          const hull = geo.clone(), pos = hull.getAttribute("position"), nor = hull.getAttribute("normal");
          if (nor) {
            const t = 0.018;
            for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) + nor.getX(i) * t, pos.getY(i) + nor.getY(i) * t, pos.getZ(i) + nor.getZ(i) * t);
            hull.computeBoundingSphere();
            const edge = new THREE.Mesh(hull, edgeMat); edge.name = `prop-${key}-${c}-edge`; w.root.add(edge);
          }
        }
        for (const p of here) w.replace(key, p.x, p.y);
      } catch (e) { console.warn("prop model", key, e); }
    }, undefined, (e) => console.warn("prop model", key, e));
  }
}
