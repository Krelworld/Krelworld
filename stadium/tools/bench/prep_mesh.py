"""Make a Meshy GLB fit for the phone's 3D world (run with the bpy Python).

  prep_mesh.py in.glb out.glb --size 2.4 [--faces 20000] [--tex 1024] [--spin]

Scales the model so its height is --size metres (feet on the ground, centred), decimates to about
--faces, shrinks the texture to --tex and stores it as JPEG, and with --spin splits out the parts
that should turn: discs (wheels, gears; axis through the thin side) and rollers (long cylinders;
axis along them). Each is its own node named spin_<x|y|z>_<n> with its origin at its centre, so the
game turns it in place; everything else is joined into one mesh. Prints what it did as JSON.
"""
import bpy, bmesh, sys, json, argparse, math
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("dst")
ap.add_argument("--size", type=float, required=True)
ap.add_argument("--faces", type=int, default=0)
ap.add_argument("--tex", type=int, default=1024)
ap.add_argument("--spin", action="store_true")
ap.add_argument("--minspin", type=float, default=0.18, help="smallest part (metres) worth turning; smaller ones stay in the body")
ap.add_argument("--front", type=float, default=0.0, help="turn about the vertical, degrees")
a = ap.parse_args(argv)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a.src)
objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
bpy.ops.object.select_all(action="DESELECT")
for o in objs: o.select_set(True)
bpy.context.view_layer.objects.active = objs[0]
if len(objs) > 1: bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active
# Bake the import's transforms (glTF's Y-up turn) in, then turn and scale.
ob.rotation_euler.z += math.radians(a.front)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
lo = Vector([min(v.co[i] for v in ob.data.vertices) for i in range(3)])
hi = Vector([max(v.co[i] for v in ob.data.vertices) for i in range(3)])
k = a.size / (hi.z - lo.z)
for v in ob.data.vertices:
    v.co = Vector(((v.co.x - (lo.x + hi.x) / 2) * k, (v.co.y - (lo.y + hi.y) / 2) * k, (v.co.z - lo.z) * k))
info = {"faces_in": len(ob.data.polygons), "dims": [round((hi[i] - lo[i]) * k, 2) for i in range(3)]}

if a.faces and len(ob.data.polygons) > a.faces:
    m = ob.modifiers.new("dec", "DECIMATE"); m.ratio = a.faces / len(ob.data.polygons)
    bpy.ops.object.modifier_apply(modifier="dec")
info["faces"] = len(ob.data.polygons)

for im in bpy.data.images:
    if im.size[0] > a.tex: im.scale(a.tex, a.tex)
for mat in bpy.data.materials:
    if not mat.use_nodes: continue
    for n in mat.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED":
            n.inputs["Roughness"].default_value = 0.9
            if not n.inputs["Metallic"].is_linked: n.inputs["Metallic"].default_value = 0.0

spins = []
if a.spin:
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.separate(type="LOOSE"); bpy.ops.object.mode_set(mode="OBJECT")
    parts = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    big = a.minspin
    keep = []
    n = 0
    for o in parts:
        vs = [v.co for v in o.data.vertices]
        plo = Vector([min(v[i] for v in vs) for i in range(3)]); phi = Vector([max(v[i] for v in vs) for i in range(3)])
        d = phi - plo; ds = sorted(range(3), key=lambda i: d[i])
        thin, mid, long_ = d[ds[0]], d[ds[1]], d[ds[2]]
        axis = None
        c = (plo + phi) / 2
        def round_about(ax):
            # Round across this axis: the furthest point from the centre line is no further than the
            # half-width (a square's corner would be 1.41 times it).
            o1, o2 = [i for i in range(3) if i != ax]
            r = max(math.hypot(v[o1] - c[o1], v[o2] - c[o2]) for v in vs)
            return r < 1.12 * max(d[o1], d[o2]) / 2
        if long_ > big and mid > long_ * 0.8 and thin < long_ * 0.5 and round_about(ds[0]): axis = ds[0]          # a disc
        elif long_ > big and long_ > mid * 2.5 and thin > mid * 0.75 and round_about(ds[2]): axis = ds[2]        # a roller
        if axis is None: keep.append(o); continue
        for v in o.data.vertices: v.co -= c
        o.location = c
        ax3 = "xzy"[axis]  # Blender x, y, z are three's x, -z, y
        o.name = f"spin_{ax3}_{n}"; n += 1
        spins.append({"name": o.name, "axis": ax3, "size": round(long_, 2)})
    bpy.ops.object.select_all(action="DESELECT")
    for o in keep: o.select_set(True)
    bpy.context.view_layer.objects.active = keep[0]
    bpy.ops.object.join(); bpy.context.view_layer.objects.active.name = "body"
info["spins"] = spins
bpy.ops.export_scene.gltf(filepath=a.dst, export_format="GLB", export_image_format="JPEG", export_jpeg_quality=82,
                          export_apply=True, export_animations=False, export_yup=True)
import os
info["bytes"] = os.path.getsize(a.dst)
print("PREP", json.dumps(info))
