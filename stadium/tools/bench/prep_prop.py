"""Make a Meshy model into a prop for the painted 3D world (run with the bpy Python).

  prep_prop.py in.glb out.glb --height 2.5 [--faces 1500] [--colors 32] [--ppm 32] [--turn 0]

Scales to --height metres (feet on the ground, centred), decimates to about --faces, then re-bakes its colour
onto a fresh unwrap at --ppm texels per metre of surface (the world is painted at 32), reduces it to --colors
colours and stores it as a small PNG drawn with nearest filtering, so it has the same pixel size as the walls
and pavement around it. Front faces south (towards the game's camera). Prints a JSON line.
"""
import bpy, sys, json, argparse, math, os
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("dst")
ap.add_argument("--height", type=float, required=True)
ap.add_argument("--faces", type=int, default=1500)
ap.add_argument("--colors", type=int, default=32)
ap.add_argument("--ppm", type=float, default=32)
ap.add_argument("--turn", type=float, default=0)
a = ap.parse_args(argv)

bpy.ops.wm.read_factory_settings(use_empty=True)
import addon_utils; addon_utils.enable("cycles", default_set=True)
bpy.ops.import_scene.gltf(filepath=a.src)
objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
bpy.ops.object.select_all(action="DESELECT")
for o in objs: o.select_set(True)
bpy.context.view_layer.objects.active = objs[0]
if len(objs) > 1: bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active
ob.rotation_euler.z += math.radians(a.turn)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
vs = [v.co for v in ob.data.vertices]
lo = Vector([min(v[i] for v in vs) for i in range(3)]); hi = Vector([max(v[i] for v in vs) for i in range(3)])
k = a.height / (hi.z - lo.z)
for v in ob.data.vertices:
    v.co = Vector(((v.co.x - (lo.x + hi.x) / 2) * k, (v.co.y - (lo.y + hi.y) / 2) * k, (v.co.z - lo.z) * k))
if a.faces and len(ob.data.polygons) > a.faces:
    m = ob.modifiers.new("dec", "DECIMATE"); m.ratio = a.faces / len(ob.data.polygons)
    bpy.ops.object.modifier_apply(modifier="dec")

# Fresh unwrap for the bake, sized to the surface: --ppm texels a metre.
area = sum(p.area for p in ob.data.polygons)
orig_uv = ob.data.uv_layers.active.name
bake_uv = ob.data.uv_layers.new(name="bake"); ob.data.uv_layers.active = bake_uv
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
bpy.ops.object.mode_set(mode="OBJECT")
side = math.sqrt(area * a.ppm * a.ppm / 0.55)
N = int(min(1024, max(64, 2 ** math.ceil(math.log2(side)))))
img = bpy.data.images.new("baked", N, N, alpha=False)
mat = ob.data.materials[0]
nt = mat.node_tree
src_tex = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
uvn = nt.nodes.new("ShaderNodeUVMap"); uvn.uv_map = orig_uv
nt.links.new(uvn.outputs["UV"], src_tex.inputs["Vector"])
tgt = nt.nodes.new("ShaderNodeTexImage"); tgt.image = img
tuv = nt.nodes.new("ShaderNodeUVMap"); tuv.uv_map = "bake"; nt.links.new(tuv.outputs["UV"], tgt.inputs["Vector"])
for n in nt.nodes: n.select = False
tgt.select = True; nt.nodes.active = tgt
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 4
sc.render.bake.use_pass_direct = False; sc.render.bake.use_pass_indirect = False; sc.render.bake.use_pass_color = True
sc.render.bake.margin = 2
ob.select_set(True); bpy.context.view_layer.objects.active = ob
bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, use_clear=True)
tmp = os.path.splitext(a.dst)[0] + "_tex.png"
img.filepath_raw = tmp; img.file_format = "PNG"; img.save()

# The palette: a few colours, like the painted world.
# (In a separate ordinary Python: Pillow loaded inside Blender's Python crashes it here, about half the time.)
import subprocess
subprocess.run(["/usr/bin/python3", "-c", "import sys; from PIL import Image; q = Image.open(sys.argv[1]).convert('RGB')"
                ".quantize(int(sys.argv[2]), method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB'); q.save(sys.argv[1])",
                tmp, str(a.colors)], check=True)
# (Reloading the baked image in place can crash Blender; load the reduced file as a new image instead.)
tgt.image = bpy.data.images.load(tmp, check_existing=False)

# A fresh, plain material: the baked picture straight into the shader, through the new unwrap only
# (the exporter does not follow the imported material once it has been rewired).
ob.data.uv_layers.remove(ob.data.uv_layers[orig_uv])
ob.data.uv_layers["bake"].active = True; ob.data.uv_layers["bake"].active_render = True
nm = bpy.data.materials.new("prop"); nm.use_nodes = True
nn = nm.node_tree.nodes; bs = next(n for n in nn if n.type == "BSDF_PRINCIPLED")
tx = nn.new("ShaderNodeTexImage"); tx.image = bpy.data.images.load(tmp, check_existing=False); tx.interpolation = "Closest"
nm.node_tree.links.new(tx.outputs["Color"], bs.inputs["Base Color"])
bs.inputs["Roughness"].default_value = 0.95; bs.inputs["Metallic"].default_value = 0
ob.data.materials.clear(); ob.data.materials.append(nm)
bpy.ops.export_scene.gltf(filepath=a.dst, export_format="GLB", export_image_format="AUTO", export_apply=True, export_animations=False)
print("PROP", json.dumps({"faces": len(ob.data.polygons), "tex": N, "area": round(area, 2), "bytes": os.path.getsize(a.dst),
                          "dims": [round(x, 2) for x in ob.dimensions]}))
