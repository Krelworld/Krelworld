"""Render a Meshy GLB into the game's sprite sheets (run with the bpy Python: /opt/blender-venv/bin/python3).

  render_sprites.py model.glb outdir --name grozzm --height 1.78 [--cell 88 --feet 73] [--anims idle=Idle,walk=Walking ...]
                    [--frames 8] [--ss 4] [--static]

Sheets match src/view/sprites.ts: <name>-rot.png is 8 cells across (S, SE, E, NE, N, NW, W, SW);
each animation is 8 rows (directions) by --frames columns. Orthographic camera at the game's pitch
(38 degrees down). Scale is fixed, not fitted: 32 pixels per metre of standing height on screen,
the game's PPM, so a 1.8 m man is about 58 px tall, like the PixelLab cast. Rendered at --ss times
the size with Cycles on the CPU, transparent; the pixel pass (pixelate.py) brings it down.
Light: a key from the front left and above (the game's light), a soft fill, no ground shadow (the game
draws its own under people).
"""
import bpy, math, sys, os, json, argparse
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
ap = argparse.ArgumentParser()
ap.add_argument("glb"); ap.add_argument("out")
ap.add_argument("--name", required=True)
ap.add_argument("--height", type=float, default=1.8, help="standing height in metres the model is scaled to")
ap.add_argument("--cell", type=int, default=88); ap.add_argument("--feet", type=int, default=73)
ap.add_argument("--ppm", type=float, default=32.0)
ap.add_argument("--pitch", type=float, default=38.0)
ap.add_argument("--frames", type=int, default=8)
ap.add_argument("--ss", type=int, default=4)
ap.add_argument("--samples", type=int, default=24)
ap.add_argument("--anims", nargs="*", default=[], help="sheet=substring of the action name")
ap.add_argument("--list", action="store_true")
ap.add_argument("--dirs", default="0,1,2,3,4,5,6,7")
ap.add_argument("--fwd", type=float, default=0.0, help="extra turn (degrees) if the model does not face -Y")
ap.add_argument("--extra", nargs="*", default=[], help="name=file.glb: take that file's animation as action <name>")
ap.add_argument("--headscale", type=float, default=1.0, help="scale the head bone (a bigger head keeps more face at sprite size)")
ap.add_argument("--nohead", action="store_true", help="leave the head out (a drawn head is stamped on afterwards: pixelate.py --heads)")
ap.add_argument("--toon", action="store_true", help="cartoon render: Workbench, flat colour with one hard shadow tone, outlines")
ap.add_argument("--norender", action="store_true", help="record head and joint positions only (for pl_skeleton.py)")
ap.add_argument("--keepdrift", default="", help="comma list of sheets whose travel is kept (default: taken out)")
a = ap.parse_args(argv)

bpy.ops.wm.read_factory_settings(use_empty=True)
import addon_utils
addon_utils.enable("cycles", default_set=True)
bpy.ops.import_scene.gltf(filepath=a.glb)
sc = bpy.context.scene
for spec in a.extra:
    nm, f = spec.split("=", 1)
    before_o, before_a = set(bpy.data.objects), set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=f)
    new = list(set(bpy.data.actions) - before_a)
    for x in new:
        # One clip in the file: it takes the given name; several: they keep their own, after the name.
        x.name = nm if len(new) == 1 else f"{nm}:{x.name}"; x.use_fake_user = True
    for o in set(bpy.data.objects) - before_o: bpy.data.objects.remove(o, do_unlink=True)
acts = [x for x in bpy.data.actions]
if a.list:
    for x in acts: print("ACTION", x.name, x.frame_range[:])
    sys.exit(0)

arm = next((o for o in sc.objects if o.type == "ARMATURE"), None)
# Meshy's animation files carry a helper sphere beside the character: anything not on the rig goes.
if arm:
    for o in [o for o in sc.objects if o.type == "MESH" and o.parent is None]: bpy.data.objects.remove(o, do_unlink=True)
meshes = [o for o in sc.objects if o.type == "MESH"]
# One root to turn and scale everything by.
root = bpy.data.objects.new("root", None); sc.collection.objects.link(root)
inner = bpy.data.objects.new("inner", None); sc.collection.objects.link(inner); inner.parent = root
for o in sc.objects:
    if o not in (root, inner) and o.parent is None: o.parent = inner

def use(act):
    arm.animation_data_create(); arm.animation_data.action = act
    if act is not None and hasattr(arm.animation_data, "action_slot") and len(getattr(act, "slots", [])):
        arm.animation_data.action_slot = act.slots[0]

def bbox():
    dg = bpy.context.evaluated_depsgraph_get()
    lo = Vector((1e9,) * 3); hi = Vector((-1e9,) * 3)
    for o in meshes:
        e = o.evaluated_get(dg); m = e.to_mesh()
        for v in m.vertices:
            w = e.matrix_world @ v.co
            lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
        e.to_mesh_clear()
    return lo, hi

# Scale and stand on the ground at the origin, from the rest (or first) pose.
if arm and acts:
    use(acts[0]); sc.frame_set(int(acts[0].frame_range[0]))
bpy.context.view_layer.update()
lo, hi = bbox()
k = a.height / (hi.z - lo.z)
inner.scale = (k, k, k); bpy.context.view_layer.update()
lo, hi = bbox()
inner.location = (-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)
bpy.context.view_layer.update()
hips = None
if arm:
    hips = next((b for b in arm.pose.bones if "hip" in b.name.lower()), None) or next(b for b in arm.pose.bones if b.parent is None)
def hip_xy():
    bpy.context.view_layer.update()
    w = arm.matrix_world @ hips.head
    return Vector((w.x, w.y, 0))

# Leave the head out: faces whose corners are mostly weighted to the head bones.
if a.nohead:
    import bmesh
    HEADS = {"Head", "head_end", "headfront"}
    for o in meshes:
        gi = {g.index for g in o.vertex_groups if g.name in HEADS}
        bad = {v.index for v in o.data.vertices if sum(g.weight for g in v.groups if g.group in gi) > 0.5}
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if sum(1 for v in f.verts if v.index in bad) >= 2], context="FACES")
        bm.to_mesh(o.data); bm.free()

# Materials: matte, no gloss (the game is overcast).
for m in bpy.data.materials:
    if not m.use_nodes: continue
    for n in m.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED":
            n.inputs["Roughness"].default_value = 0.85
            if "Specular IOR Level" in n.inputs: n.inputs["Specular IOR Level"].default_value = 0.2
            if "Metallic" in n.inputs and not n.inputs["Metallic"].is_linked: n.inputs["Metallic"].default_value = 0.0

# Camera: orthographic, looking down at the pitch, from the south (-Y).
P = math.radians(a.pitch)
cam = bpy.data.cameras.new("cam"); cam.type = "ORTHO"
co = bpy.data.objects.new("cam", cam); sc.collection.objects.link(co); sc.camera = co; co_obj = co
co.rotation_euler = (math.pi / 2 - P, 0, 0)
# Camera-plane pixels per metre: an upright metre shows as cos(P) of itself, so this keeps
# a metre of standing height at ppm on screen.
ppc = a.ppm / math.cos(P)
C = a.cell
cam.ortho_scale = C / ppc
# Put the feet (origin) at row `feet` of the cell: shift the camera so the origin projects there.
fwd = Vector((0, math.cos(P), -math.sin(P)))   # camera looks along this
up = Vector((0, math.sin(P), math.cos(P)))
dy = (a.feet - C / 2) / ppc                     # metres in the camera plane from cell centre down to feet
co.location = Vector((0, 0, 0)) - fwd * 20 + up * dy
cam.clip_end = 100

def sun(name, rot, energy, color=(1, 1, 1), angle=10):
    l = bpy.data.lights.new(name, "SUN"); l.energy = energy; l.color = color; l.angle = math.radians(angle)
    o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.rotation_euler = rot
# Key from the front left, high; cool fill from the right; a rim from behind.
sun("key", (math.radians(50), 0, math.radians(-35)), 3.2, (1.0, 0.96, 0.9))
sun("fill", (math.radians(65), 0, math.radians(60)), 0.9, (0.8, 0.86, 1.0), 30)
sun("rim", (math.radians(-60), 0, math.radians(20)), 1.0, (0.9, 0.95, 1.0))
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.53, 0.58, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.35

r = sc.render
r.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = a.samples; sc.cycles.use_denoising = True
if a.toon:
    r.engine = "BLENDER_WORKBENCH"
    sh = sc.display.shading
    sh.light = "FLAT"; sh.color_type = "TEXTURE"
    sh.show_shadows = True; sc.display.shadow_shift = 0.1; sc.display.shadow_focus = 0.0; sh.shadow_intensity = 0.42
    sc.display.light_direction = (-0.45, -0.55, 0.7)
    sh.show_object_outline = True; sh.object_outline_color = (0.03, 0.03, 0.04)
    sh.show_cavity = True; sh.cavity_type = "WORLD"; sh.cavity_ridge_factor = 0.6; sh.cavity_valley_factor = 1.4
    sh.show_specular_highlight = False
    sc.display.render_aa = "OFF"
r.film_transparent = True
r.resolution_x = r.resolution_y = C * a.ss
r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"
sc.view_settings.view_transform = "Standard"
r.use_persistent_data = True

# Sheet direction order S, SE, E, NE, N, NW, W, SW: facing the viewer, then turning to face screen right...
# The model faces -Y (towards the camera) at yaw 0; facing screen right (+X) is a turn of +90 about Z.
DIRS = [int(x) for x in a.dirs.split(",")]
def face(d): root.rotation_euler = (0, 0, math.radians(d * 45 + a.fwd))

os.makedirs(a.out, exist_ok=True)
tmp = os.path.join(a.out, "_f"); os.makedirs(tmp, exist_ok=True)
manifest = {"name": a.name, "cell": C, "feet": a.feet, "sheets": {}}

from bpy_extras.object_utils import world_to_camera_view
heads = {}
def head_note(key):
    """Where the head is in this frame, in cell pixels: the base of the skull, the crown, and which of the
    eight sheet directions the face points (from the 'headfront' bone)."""
    if not arm or "Head" not in arm.pose.bones: return
    bpy.context.view_layer.update()
    W = r.resolution_x
    def px(co):
        v = world_to_camera_view(sc, co_obj, co)
        return [round(v.x * W / a.ss, 2), round((1 - v.y) * W / a.ss, 2)]
    # (glTF import guesses bone tails, so only bone heads are trusted: the crown is head_end's joint,
    #  and the face points from the Head joint towards headfront's.)
    hb = arm.pose.bones["Head"]; M = arm.matrix_world
    he, hf = arm.pose.bones.get("head_end"), arm.pose.bones.get("headfront")
    base = M @ hb.head
    top = M @ he.head if he else M @ hb.tail
    f = (M @ hf.head - base) if hf else (top - base)
    ang = math.degrees(math.atan2(f.y, f.x))
    v = top - base
    heads[key] = {"base": px(base), "top": px(top), "dir": int(round((ang + 90) / 45)) % 8, "len": round(v.length, 3),
                  "up": round(v.z / max(1e-6, v.length), 3)}

joints = {}
def joint_note(key):
    """The 18 joints PixelLab's skeleton tools use, in cell pixels, with depth (128 at the hips, higher nearer)."""
    if not arm: return
    pb = arm.pose.bones; M = arm.matrix_world
    J = lambda n: M @ pb[n].head
    W = r.resolution_x
    camf = (co_obj.matrix_world.to_quaternion() @ Vector((0, 0, -1))).normalized()
    hips = (J("LeftUpLeg") + J("RightUpLeg")) / 2
    def kp(label, v):
        c = world_to_camera_view(sc, co_obj, v)
        dep = 128 + ((hips - co_obj.location).dot(camf) - (v - co_obj.location).dot(camf)) * 90
        return {"label": label, "x": round(c.x * W / a.ss, 2), "y": round((1 - c.y) * W / a.ss, 2), "depth": round(max(0, min(255, dep)), 1)}
    base, crown = J("Head"), (J("head_end") if "head_end" in pb else J("Head") + Vector((0, 0, 0.25)))
    up = (crown - base); hl = up.length; up = up.normalized()
    f = (J("headfront") - base) if "headfront" in pb else Vector((0, -1, 0))
    f = (f - up * f.dot(up)).normalized()
    right = f.cross(up).normalized()
    out = [kp("NOSE", base + up * hl * 0.42 + f * 0.12), kp("NECK", (J("LeftArm") + J("RightArm")) / 2)]
    for side, S in (("RIGHT", "Right"), ("LEFT", "Left")):
        out += [kp(f"{side} SHOULDER", J(f"{S}Arm")), kp(f"{side} ELBOW", J(f"{S}ForeArm")), kp(f"{side} ARM", J(f"{S}Hand")),
                kp(f"{side} HIP", J(f"{S}UpLeg")), kp(f"{side} KNEE", J(f"{S}Leg")), kp(f"{side} LEG", J(f"{S}Foot"))]
    for side, k in (("RIGHT", 1), ("LEFT", -1)):
        out += [kp(f"{side} EYE", base + up * hl * 0.55 + f * 0.1 + right * k * 0.035), kp(f"{side} EAR", base + up * hl * 0.45 + right * k * 0.08)]
    joints[key] = out

def shoot(path):
    if a.norender: return
    r.filepath = path; bpy.ops.render.render(write_still=True)

def pick(sub):
    for x in acts:
        if sub.lower() in x.name.lower(): return x
    raise SystemExit(f"no action matching {sub}: {[x.name for x in acts]}")

# Standing turnaround: the idle's first frame, or the rest pose.
jobs = [("rot", None)] + [tuple(s.split("=", 1)) for s in a.anims]
for sheet, sub in jobs:
    act = pick(sub) if sub else ((pick(a.anims[0].split('=',1)[1]) if a.anims and a.anims[0].startswith('idle=') else None))
    if arm:
        use(act)
        if act is None:
            for pb in arm.pose.bones: pb.matrix_basis = Matrix()
    f0, f1 = (act.frame_range if act else (0, 0))
    n = 1 if sheet == "rot" else a.frames
    files = []
    keep = sheet in a.keepdrift.split(",")
    for di in DIRS:
        face(di); root.location = (0, 0, 0)
        p0 = p1 = None
        if arm and act and not keep:
            sc.frame_set(int(f0), subframe=f0 - int(f0)); p0 = hip_xy()
            sc.frame_set(int(f1), subframe=f1 - int(f1)); p1 = hip_xy()
        for i in range(n):
            # Loops: evenly over the clip, the last frame not repeating the first.
            t = f0 + (f1 - f0) * (i / n if n > 1 else 0)
            sc.frame_set(int(t), subframe=t - int(t))
            # Keep him on the spot: the clip's travel (hips, start to end) taken out along the way,
            # and the start put on the spot (the sway within a stride stays).
            if p0 is not None:
                u = (t - f0) / max(1e-6, f1 - f0)
                d = p0 + (p1 - p0) * u
                root.location = (-d.x, -d.y, 0)
                bpy.context.view_layer.update()
            if a.headscale != 1 and arm and "Head" in arm.pose.bones:
                arm.pose.bones["Head"].scale = (a.headscale,) * 3
                bpy.context.view_layer.update()
            head_note(f"{sheet}_{di}_{i}"); joint_note(f"{sheet}_{di}_{i}")
            p = os.path.join(tmp, f"{sheet}_{di}_{i}.png"); shoot(p); files.append((di, i, p))
    manifest["sheets"][sheet] = {"action": act.name if act else None, "frames": n, "files": files}
manifest["heads"] = heads; manifest["joints"] = joints; manifest["ss"] = a.ss
json.dump(manifest, open(os.path.join(a.out, "manifest.json"), "w"), indent=1)
print("DONE", a.name)
