"""
Modelo 3D del edificio de PowerFit (Santa Rosa, El Oro) hecho a partir de la foto aérea.

Uso (genera el .glb para la web y una imagen de comparación):
  /Applications/Blender.app/Contents/MacOS/Blender -b -P tools/blender/build_powerfit.py -- \
      apps/web/public/location/powerfit.glb [render.png]

Convención: 1 unidad = 1 metro. X = este, Y = norte, Z = arriba.
Los pisos son de 3.2 m. Los materiales son PBR simples para que viajen bien en glTF.
"""
import bpy, bmesh, sys, math
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else "powerfit.glb"
RENDER = argv[1] if len(argv) > 1 else None

F = 3.2  # alto de piso

bpy.ops.wm.read_factory_settings(use_empty=True)

# ───────────── materiales ─────────────
def mat(name, color, rough=0.6, metal=0.0, emit=None, emit_strength=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = emit_strength
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
    return m

def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)

M = {
    "frame": mat("Marco gris oscuro", srgb("#3a3a3c"), 0.7, 0.1),
    "glass": mat("Vidrio verde azulado", srgb("#2fa89a"), 0.12, 0.55, emit=srgb("#1d7f78"), emit_strength=0.35),
    "glass_dark": mat("Vidrio oscuro", srgb("#1d3d40"), 0.15, 0.5),
    "white": mat("Blanco", srgb("#e9e8e4"), 0.75),
    "wood": mat("Panel madera", srgb("#4a3626"), 0.7),
    "concrete": mat("Concreto", srgb("#a9a59d"), 0.95),
    "louver": mat("Persiana blanca", srgb("#cfcfcc"), 0.55, 0.2),
    "gray": mat("Gris claro", srgb("#8a8a8c"), 0.7),
    "mullion": mat("Perfil aluminio", srgb("#d8dadc"), 0.35, 0.8),
    "sign": mat("Letrero", srgb("#ff6a1a"), 0.4, emit=srgb("#ff6a1a"), emit_strength=2.0),
}

# ───────────── helpers ─────────────
def box(name, x0, x1, y0, y1, z0, z1, m):
    mesh = bpy.data.meshes.new(name)
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
         (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    mesh.from_pydata(v, [], f)
    mesh.update()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(m)
    return o

def lv(n):
    return n * F

# Frente vidriado: panel de vidrio + perfiles verticales y horizontales.
# axis "x": la fachada mira al sur/norte (plano y = c); axis "y": mira al este/oeste (plano x = c).
def curtain(name, axis, c, a0, a1, z0, z1, depth=0.25, cols=None, rows=None, glass=None, flip=False):
    glass = glass or M["glass"]
    cols = cols or max(2, round((a1 - a0) / 1.8))
    rows = rows or max(1, round((z1 - z0) / F))
    d0, d1 = (c, c + depth) if not flip else (c - depth, c)
    def b(n, p0, p1, q0, q1, m):
        if axis == "x":
            return box(n, p0, p1, d0, d1, q0, q1, m)
        return box(n, d0, d1, p0, p1, q0, q1, m)
    b(name + "_vidrio", a0, a1, z0, z1, glass)
    t = 0.16
    po = 0.06 if not flip else -0.06
    for i in range(cols + 1):
        p = a0 + (a1 - a0) * i / cols
        if axis == "x":
            box(name + "_mv", p - t / 2, p + t / 2, d0 - (0.06 if not flip else 0), d1 + (0.06 if flip else 0), z0, z1, M["mullion"])
        else:
            box(name + "_mv", d0 - (0.06 if not flip else 0), d1 + (0.06 if flip else 0), p - t / 2, p + t / 2, z0, z1, M["mullion"])
    for j in range(rows + 1):
        q = z0 + (z1 - z0) * j / rows
        if axis == "x":
            box(name + "_mh", a0, a1, d0 - (0.06 if not flip else 0), d1 + (0.06 if flip else 0), q - t / 2, q + t / 2, M["mullion"])
        else:
            box(name + "_mh", d0 - (0.06 if not flip else 0), d1 + (0.06 if flip else 0), a0, a1, q - t / 2, q + t / 2, M["mullion"])

# ───────────── masas ─────────────
# Huella ~ 28 x 29 m. Sur = -Y, este = +X. La calle principal (este) queda en x ≈ +12.
XW, XE = -16.0, 11.5
YS, YN = -16.0, 12.0
box("Base", XW - 0.5, XE + 1.5, YS - 0.8, YN, -0.4, 0, M["concrete"])

fr = 0.9  # grosor del marco gris

# ── Torre A (suroeste, la grande de vidrio) ──
A = dict(x0=-16.0, x1=0.0, y0=-16.0, y1=-3.0, top=lv(12))
box("A_nucleo", A["x0"], A["x1"], A["y0"], A["y1"], 0, A["top"], M["frame"])
# sur: 4 niveles de persianas, marco, 7 niveles de vidrio
SY = A["y0"] - 0.35
box("A_marco_sur_bajo", A["x0"], A["x1"], SY, A["y0"], 0, lv(4) + 0.5, M["frame"])
nper = 4
pw = (A["x1"] - A["x0"] - 2 * fr) / nper
for i in range(nper):
    x0 = A["x0"] + fr + i * pw
    box("A_persiana", x0 + 0.1, x0 + pw - 0.1, SY - 0.1, SY, 0.6, lv(4), M["louver"])
    for k in range(20):
        z = 0.8 + k * (lv(4) - 1.2) / 19
        box("A_persiana_l", x0 + 0.1, x0 + pw - 0.1, SY - 0.22, SY - 0.1, z, z + 0.07, M["louver"])
box("A_marco_h", A["x0"], A["x1"], SY - 0.2, A["y0"], lv(4) + 0.5, lv(4) + 1.5, M["frame"])
curtain("A_sur", "x", SY - 0.2, A["x0"] + fr, A["x1"] - 3.0, lv(4) + 1.5, A["top"] - fr, depth=0.3, cols=9, rows=7, flip=True)
box("A_marco_der_sur", A["x1"] - 3.0, A["x1"], SY - 0.2, A["y0"], lv(4) + 0.5, A["top"], M["frame"])
box("A_marco_izq_sur", A["x0"], A["x0"] + fr, SY - 0.2, A["y0"], lv(4) + 0.5, A["top"], M["frame"])
box("A_marco_sup_sur", A["x0"], A["x1"], SY - 0.2, A["y0"], A["top"] - fr, A["top"], M["frame"])
box("A_oeste", A["x0"] - 0.1, A["x0"], A["y0"], A["y1"], 0, A["top"], M["gray"])
# este: panel de madera (pegado al borde sur) + vidrio oscuro + balcones blancos
box("A_madera_este", A["x1"], A["x1"] + 0.3, A["y0"], A["y0"] + 3.4, lv(4) + 0.5, A["top"], M["wood"])
curtain("A_este", "y", A["x1"], A["y0"] + 3.4, A["y1"], lv(4) + 1.5, A["top"] - fr, depth=0.3, cols=4, rows=7, glass=M["glass_dark"])
for n in range(4):
    z = lv(5.2) + n * F
    box("A_balcon%d" % n, A["x1"], A["x1"] + 3.4, A["y0"] + 4.0, A["y1"] - 0.3, z, z + 0.4, M["white"])
    box("A_balcon_pretil%d" % n, A["x1"] + 3.1, A["x1"] + 3.4, A["y0"] + 4.0, A["y1"] - 0.3, z + 0.4, z + 1.2, M["white"])
box("A_cubierta", A["x0"], A["x1"] + 0.2, A["y0"] - 0.2, A["y1"] + 0.2, A["top"], A["top"] + 0.35, M["concrete"])
box("A_caja_techo", A["x0"] + 3.0, A["x1"] - 3.0, A["y1"] - 5.5, A["y1"] - 0.2, A["top"] + 0.35, A["top"] + F * 1.2, M["concrete"])
box("A_caja_madera", A["x1"] - 3.0, A["x1"] - 2.0, A["y1"] - 5.5, A["y1"] - 0.2, A["top"] + 0.35, A["top"] + F * 1.2, M["wood"])
for i in range(6):
    box("A_columna_techo", A["x0"] + 1.0 + i * 2.2, A["x0"] + 1.4 + i * 2.2, A["y0"] + 1.0, A["y0"] + 1.4, A["top"] + 0.35, A["top"] + 3.2, M["concrete"])

# ── Torre B (noreste, blanca con marco de madera) ──
B = dict(x0=0.0, x1=8.0, y0=-4.0, y1=10.0, top=lv(13))
box("B_nucleo", B["x0"], B["x1"], B["y0"], B["y1"], 0, B["top"], M["white"])
box("B_marco_este", B["x1"] - 1.2, B["x1"] + 0.3, B["y0"], B["y1"], lv(7), B["top"], M["wood"])
box("B_marco_sur", B["x0"], B["x1"] + 0.3, B["y0"] - 0.3, B["y0"] + 1.2, B["top"] - 1.6, B["top"], M["wood"])
box("B_marco_sup", B["x0"], B["x1"] + 0.3, B["y0"], B["y1"], B["top"] - 1.4, B["top"], M["wood"])
for n in range(3):
    z = lv(8) + n * F
    box("B_balcon%d" % n, B["x1"] - 1.2, B["x1"] + 3.2, B["y0"] + 3.0, B["y1"] - 3.0, z, z + 0.4, M["white"])
    box("B_balcon_pretil%d" % n, B["x1"] + 2.9, B["x1"] + 3.2, B["y0"] + 3.0, B["y1"] - 3.0, z + 0.4, z + 1.2, M["white"])
    curtain("B_vidrio%d" % n, "y", B["x1"] - 1.25, B["y0"] + 3.0, B["y1"] - 3.0, z + 0.4, z + F - 0.2, depth=0.1, cols=3, rows=1, glass=M["glass_dark"])
box("B_cubierta", B["x0"] - 0.2, B["x1"] + 0.4, B["y0"] - 0.2, B["y1"] + 0.2, B["top"], B["top"] + 0.4, M["white"])

# ── Podio C (sobre la calle este: vidrio verde, columnas grises) ──
C = dict(x0=0.0, x1=11.5, y0=-16.0, y1=12.0, top=lv(6))
box("C_nucleo", C["x0"], C["x1"] - 0.1, C["y0"], C["y1"], 0, C["top"], M["gray"])
curtain("C_este", "y", C["x1"] - 0.1, C["y0"] + 1.0, C["y1"] - 1.0, lv(2.6), C["top"] - 0.9, depth=0.3, cols=14, rows=4)
curtain("C_sur", "x", C["y0"] - 0.1, C["x0"] + 1.0, C["x1"] - 1.0, lv(2.6), C["top"] - 0.9, depth=0.3, cols=4, rows=4, flip=True)
box("C_banda_este", C["x1"] - 0.5, C["x1"] + 0.5, C["y0"], C["y1"], C["top"] - 0.9, C["top"], M["white"])
box("C_banda_sur", C["x0"], C["x1"] + 0.5, C["y0"] - 0.5, C["y0"], C["top"] - 0.9, C["top"], M["white"])
box("C_losa", C["x1"] - 0.5, C["x1"] + 0.5, C["y0"], C["y1"], lv(2.6) - 0.5, lv(2.6), M["white"])
for i in range(7):
    y = C["y0"] + 0.8 + i * 4.2
    box("C_columna", C["x1"] - 0.3, C["x1"] + 0.8, y, y + 0.9, 0, lv(2.6), M["gray"])
curtain("C_pb", "y", C["x1"] - 0.15, C["y0"] + 1.0, C["y1"] - 1.0, 0.3, lv(2.6) - 0.5, depth=0.2, cols=10, rows=2, glass=M["glass_dark"])
box("C_terraza", C["x0"], C["x1"] + 0.5, C["y0"], C["y1"], C["top"], C["top"] + 0.3, M["concrete"])
box("C_barandal", C["x1"] + 0.2, C["x1"] + 0.5, C["y0"], C["y1"], C["top"] + 0.3, C["top"] + 1.2, M["glass_dark"])

# portal gris alto (dos columnas y dintel) junto a la esquina de la torre B
py0 = -8.0
box("Portal_izq", C["x1"] + 0.2, C["x1"] + 1.6, py0, py0 + 1.3, 0, lv(7.6), M["frame"])
box("Portal_der", C["x1"] + 0.2, C["x1"] + 1.6, py0 + 5.4, py0 + 6.7, 0, lv(7.6), M["frame"])
box("Portal_dintel", C["x1"] + 0.2, C["x1"] + 1.6, py0, py0 + 6.7, lv(7.6) - 1.0, lv(7.6), M["frame"])

# letrero POWERFIT sobre las columnas, cara este
bpy.ops.object.text_add(location=(C["x1"] + 1.7, py0 + 3.35, lv(2.9)), rotation=(math.radians(90), 0, math.radians(90)))
t = bpy.context.object
t.data.body = "POWERFIT"
t.data.align_x = "CENTER"
t.data.size = 1.5
t.data.extrude = 0.1
t.data.materials.append(M["sign"])

# ───────────── cámara y luces de comparación con la foto ─────────────
cam_pos = (30, -78, 52)
cam = bpy.data.cameras.new("cam")
cam.lens = 38
cam.sensor_width = 36
co = bpy.data.objects.new("cam", cam)
bpy.context.collection.objects.link(co)
co.location = cam_pos
direction = Vector((-2, -2, 14)) - Vector(cam_pos)
co.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
bpy.context.scene.camera = co

sun = bpy.data.lights.new("sol", "SUN")
sun.energy = 4
sun.color = (1.0, 0.82, 0.62)
so = bpy.data.objects.new("sol", sun)
so.rotation_euler = (math.radians(55), 0, math.radians(-120))
bpy.context.collection.objects.link(so)

# suelo de referencia para la imagen de comparación (no se exporta)
ground = box("Suelo_ref", -90, 90, -100, 90, -0.5, -0.4, mat("Suelo", srgb("#6b655d"), 0.95))
ground["no_export"] = True

w = bpy.data.worlds.new("w")
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.95, 0.78, 0.6, 1)
w.node_tree.nodes["Background"].inputs[1].default_value = 0.9
bpy.context.scene.world = w

if RENDER:
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 1400, 1200
    sc.render.filepath = RENDER
    bpy.ops.render.render(write_still=True)

# ───────────── unir por material y exportar a glTF ─────────────
bpy.ops.object.select_all(action="DESELECT")
for o in bpy.data.objects:
    if o.type == "FONT":
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
bpy.ops.object.convert(target="MESH")

by_mat = {}
for o in bpy.data.objects:
    if o.type == "MESH" and not o.get("no_export"):
        by_mat.setdefault(o.data.materials[0].name, []).append(o)
for name, objs in by_mat.items():
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    bpy.context.object.name = name

bpy.ops.object.select_all(action="DESELECT")
for o in bpy.data.objects:
    if o.type == "MESH" and not o.get("no_export"):
        o.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_apply=True,
    export_cameras=False,
    export_lights=False,
    export_draco_mesh_compression_enable=False,
)
print("OK ->", OUT)
