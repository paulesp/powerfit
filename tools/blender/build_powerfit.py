"""
Modelo 3D del edificio de PowerFit (Santa Rosa, El Oro) hecho a partir de los planos,
vistas y fotos de referencia.

Uso (genera el .glb para la web y, opcionalmente, una hoja de comparación):
  /Applications/Blender.app/Contents/MacOS/Blender -b -P tools/blender/build_powerfit.py -- \
      apps/web/public/location/powerfit.glb [carpeta_de_renders]

Convención: 1 unidad = 1 metro. X = este, Y = norte, Z = arriba. Origen = centro de la
huella. La fachada principal (con el portal gris y las columnas) mira al SUR, hacia la plaza.

Estructura (según planos y fotos):
  · Podio de 4 niveles, 30 x 21 m. Sur: bandas de vidrio verde azulado, portal central y
    dos portales laterales. Oeste / norte / este: marco gris con paneles de persianas
    (tienda de vidrio en el este).
  · Sobre el podio, dos torres de 3 niveles (oeste y este) separadas por un núcleo central:
    aleta oscura + rendija de vidrio hacia el sur, caja de ascensor en concreto blanco.
  · Torre oeste: fachada oeste toda de vidrio con marco grueso, balcones blancos en las
    caras sur y este (patio interior). Torre este: muro blanco con marco oscuro en L y
    balcones blancos al sur. Azotea con columnas de concreto y caja de instalaciones.
"""
import bpy, bmesh, sys, math, os
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else "powerfit.glb"
RENDER_DIR = argv[1] if len(argv) > 1 else None

bpy.ops.wm.read_factory_settings(use_empty=True)


# ───────────── materiales ─────────────
def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def mat(name, hexcolor, rough=0.6, metal=0.0, emit=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb(hexcolor), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*srgb(emit), 1)
        b.inputs["Emission Strength"].default_value = strength
    return m


M = {
    "frame": mat("Marco gris oscuro", "#3e3e41", 0.8, 0.05),
    "wood": mat("Panel madera oscura", "#5b4434", 0.75),
    "white": mat("Blanco", "#ecebe7", 0.8),
    "concrete": mat("Concreto", "#b3afa7", 0.95),
    "gray": mat("Gris podio", "#8b8b8e", 0.8, 0.05),
    "gray2": mat("Gris liso", "#7d7e83", 0.85),
    "louver": mat("Persiana clara", "#d3d2ce", 0.6, 0.15),
    "glass": mat("Vidrio verde azulado", "#2b8d88", 0.1, 0.5, emit="#16605c", strength=0.18),
    "aqua": mat("Vidrio aqua", "#3aa99d", 0.1, 0.4, emit="#1f7f76", strength=0.2),
    "glass_dark": mat("Vidrio oscuro", "#2c5558", 0.15, 0.5),
    "mullion": mat("Perfil aluminio", "#d6dadc", 0.35, 0.8),
    "sign": mat("Letrero PowerFit", "#ff6a1a", 0.4, emit="#ff6a1a", strength=2.5),
}


# ───────────── helpers ─────────────
def box(name, x0, x1, y0, y1, z0, z1, m):
    x0, x1 = sorted((x0, x1))
    y0, y1 = sorted((y0, y1))
    z0, z1 = sorted((z0, z1))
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


def wbox(axis, s, c, u0, u1, z0, z1, n0, n1, m, name="w"):
    """Caja pegada a una pared. axis 'x': pared en el plano y=c, recorre X;
    axis 'y': pared en el plano x=c, recorre Y. s=±1 es el lado hacia afuera;
    n0..n1 es la distancia hacia afuera medida desde la pared."""
    a, b = c + s * n0, c + s * n1
    if axis == "x":
        return box(name, u0, u1, a, b, z0, z1, m)
    return box(name, a, b, u0, u1, z0, z1, m)


def glass_wall(axis, s, c, u0, u1, zs, cols, gm, name="vidrio", spandrel=None):
    """Muro cortina: vidrio + perfiles. zs = alturas de los travesaños (ordenadas).
    spandrel = lista de índices de franjas (entre zs[i] y zs[i+1]) con vidrio aqua."""
    z0, z1 = zs[0], zs[-1]
    wbox(axis, s, c, u0, u1, z0, z1, 0.0, 0.1, gm, name)
    for i in (spandrel or []):
        wbox(axis, s, c, u0, u1, zs[i], zs[i + 1], 0.0, 0.12, M["aqua"], name + "_aqua")
    for i in range(cols + 1):
        u = u0 + (u1 - u0) * i / cols
        wbox(axis, s, c, u - 0.06, u + 0.06, z0, z1, 0.0, 0.22, M["mullion"], name + "_mv")
    for z in zs:
        wbox(axis, s, c, u0, u1, z - 0.05, z + 0.05, 0.0, 0.22, M["mullion"], name + "_tr")


def railing(axis, s, c, u0, u1, z, n=0.0, h=1.1, thick=0.06):
    wbox(axis, s, c, u0, u1, z, z + h, n, n + thick, M["glass"], "baranda")
    wbox(axis, s, c, u0, u1, z + h - 0.05, z + h + 0.03, n - 0.02, n + thick + 0.02, M["mullion"], "baranda_pasamanos")


# ───────────── cotas ─────────────
XW, XE = -15.0, 15.0           # podio
YS, YN = -10.5, 10.5
G1, G2, G3, PT = 3.6, 6.8, 10.0, 13.2   # techos de los niveles del podio (PT = azotea del podio)
T1, T2, ROOF, FIN = 16.5, 19.8, 23.1, 26.4  # niveles de las torres, azotea, cima del núcleo

# torres
WX0, WX1 = -14.8, -3.0         # torre oeste
EX0, EX1 = 0.8, 12.8           # torre este
TS, TN = -9.2, 10.0            # cara sur / cara norte de las torres
CX0, CX1 = WX1, EX0            # núcleo central

# ───────────── base y podio ─────────────
box("Base", -16.5, 16.5, -12.8, 11.6, -0.6, 0.0, M["concrete"])
box("Podio", XW + 0.1, XE - 0.1, YS + 0.1, YN - 0.1, 0.0, PT, M["gray"])
box("Podio_losa", XW, XE, YS, YN, PT - 0.5, PT, M["concrete"])


def louver_face(axis, s, c, u0, u1, npanels, ground):
    """Cara lateral del podio: marco gris + paneles de persianas + planta baja."""
    post = 1.0
    # marco
    wbox(axis, s, c, u0, u1, 11.5, PT + 0.4, 0.0, 0.4, M["frame"], "marco_sup")
    wbox(axis, s, c, u0, u0 + post, 0.0, PT + 0.4, 0.0, 0.4, M["frame"], "marco_izq")
    wbox(axis, s, c, u1 - post, u1, 0.0, PT + 0.4, 0.0, 0.4, M["frame"], "marco_der")
    wbox(axis, s, c, u0, u1, 4.1, 4.7, 0.0, 0.4, M["frame"], "viga_media")
    # paneles
    inner0, inner1 = u0 + post, u1 - post
    w = (inner1 - inner0) / npanels
    for i in range(npanels):
        a, b = inner0 + i * w, inner0 + (i + 1) * w
        wbox(axis, s, c, a + 0.12, b - 0.12, 4.7, 11.5, 0.0, 0.14, M["louver"], "panel")
        if i % 2 == 1 or npanels == 4 and i == 1:
            for k in range(20):
                z = 4.9 + k * (11.3 - 4.9) / 20
                wbox(axis, s, c, a + 0.12, b - 0.12, z, z + 0.09, 0.14, 0.26, M["louver"], "persiana")
        if i < npanels - 1:
            wbox(axis, s, c, b - 0.12, b + 0.12, 4.7, 11.5, 0.0, 0.3, M["frame"], "poste")
    if ground == "glass":
        glass_wall(axis, s, c + s * -0.1, inner0, inner1, [0.3, 1.9, 4.0], 6, M["glass_dark"], "tienda")
        for i in range(1, 3):
            u = inner0 + (inner1 - inner0) * i / 3
            wbox(axis, s, c, u - 0.3, u + 0.3, 0.0, 4.1, 0.0, 0.35, M["frame"], "pilar")
    else:
        wbox(axis, s, c, inner0, inner1, 0.0, 4.1, 0.0, 0.1, M["gray2"], "muro_liso")


louver_face("y", -1, XW, YS, YN, 3, "plain")
louver_face("y", +1, XE, YS, YN, 3, "glass")
louver_face("x", +1, YN, XW, XE, 4, "plain")
# detalles de los muros lisos: puerta (oeste) y ranura oscura (norte)
wbox("y", -1, XW, 8.6, 10.0, 0.0, 2.6, 0.1, 0.16, M["glass_dark"], "puerta_oeste")
wbox("x", +1, YN, -13.5, -8.5, 1.8, 2.4, 0.1, 0.16, M["glass_dark"], "ranura_norte")

# ───────────── fachada sur del podio ─────────────
# Planta baja: tiendas de vidrio y fajas
glass_wall("x", -1, YS + 0.45, -14.2, 14.2, [0.3, 1.9, 3.5], 18, M["glass_dark"], "tienda_sur")
wbox("x", -1, YS, XW, XE, 3.5, 4.1, 0.0, 0.7, M["gray"], "faja_pb")
# Niveles 2–4: vidrio verde azulado con franjas aqua en cada losa
zs = [4.1, 5.45, 6.55, 7.8, 9.0, 10.3, 11.5, 12.7]
glass_wall("x", -1, YS, -14.2, 14.2, zs, 17, M["glass"], "vidrio_sur", spandrel=[0, 2, 4])
# losas de piso visibles (franjas grises) entre niveles
for z in (G2, G3):
    wbox("x", -1, YS, XW, XE, z - 0.28, z + 0.12, 0.0, 0.5, M["gray"], "losa_frente")
# banda blanca superior y columnas de esquina
wbox("x", -1, YS, XW - 0.1, XE + 0.1, 12.7, PT + 0.45, 0.0, 0.75, M["white"], "banda_blanca")
box("Columna_O", XW - 0.1, XW + 1.2, YS - 0.8, YS + 1.0, 0.0, PT + 0.45, M["frame"])
box("Columna_E", XE - 0.7, XE + 0.1, YS - 0.5, YS + 1.0, 0.0, PT + 0.45, M["gray"])

# Portal central (gris oscuro) + rendija de vidrio
PX0, PX1 = -3.5, 2.5
for a, b in ((PX0, PX0 + 1.1), (PX1 - 1.1, PX1)):
    box("Portal_col", a, b, YS - 1.5, YS, 0.0, PT + 0.6, M["frame"])
box("Portal_dintel", PX0, PX1, YS - 1.5, YS, PT - 1.6, PT + 0.6, M["frame"])
box("Portal_viga", PX0 + 1.1, PX1 - 1.1, YS - 1.1, YS, 4.0, 5.0, M["gray"])
glass_wall("x", -1, YS - 0.1, PX0 + 1.1, PX1 - 1.1, [5.0, 6.9, 8.8, 10.7, PT - 1.6], 3, M["glass"], "portal_vidrio")
wbox("x", -1, YS + 0.05, PX0 + 1.1, PX1 - 1.1, 0.0, 4.0, 0.0, 0.1, M["glass_dark"], "entrada")
box("Entrada_peldanos", PX0 + 1.1, PX1 - 1.1, YS - 1.0, YS - 0.4, 0.0, 0.2, M["concrete"])

# Portales laterales: gran U invertida (3 niveles) + U pequeña interior
for sgn in (-1, 1):
    def X(a, b):
        return (a, b) if sgn > 0 else (-b, -a)
    # columnas exteriores e interiores de la U grande
    for a, b in (X(3.1, 4.0), X(10.6, 11.5)):
        box("PortalLat_col", a, b, YS - 1.2, YS, 0.0, 10.1, M["gray"])
    a, b = X(3.1, 11.5)
    box("PortalLat_dintel", a, b, YS - 1.2, YS, 8.7, 10.1, M["gray"])
    # U pequeña
    for a, b in (X(5.2, 6.0), X(8.4, 9.2)):
        box("PortalLat_col2", a, b, YS - 0.9, YS, 0.0, 7.4, M["gray"])
    a, b = X(5.2, 9.2)
    box("PortalLat_dintel2", a, b, YS - 0.9, YS, 6.5, 7.4, M["gray"])

# ───────────── torres ─────────────
FW = 1.2  # grosor de marco


def frame_rect(axis, s, c, u0, u1, z0, z1, side, top, bottom, depth):
    """Marco gris de cuatro bandas alrededor de un paño de vidrio (el centro queda libre)."""
    wbox(axis, s, c, u0, u0 + side, z0, z1, 0.0, depth, M["frame"], "marco_izq")
    wbox(axis, s, c, u1 - side, u1, z0, z1, 0.0, depth, M["frame"], "marco_der")
    wbox(axis, s, c, u0, u1, z1 - top, z1, 0.0, depth, M["frame"], "marco_sup")
    wbox(axis, s, c, u0, u1, z0, z0 + bottom, 0.0, depth, M["frame"], "marco_inf")


def tower_roof(x0, x1, y0, y1, canopy=None):
    box("Azotea_losa", x0 - 0.1, x1 + 0.1, y0 - 0.1, y1 + 0.1, ROOF, ROOF + 0.4, M["concrete"])
    # pretil bajo
    t = 0.25
    box("Pretil_s", x0 - 0.1, x1 + 0.1, y0 - 0.1, y0 + t, ROOF + 0.4, ROOF + 1.0, M["concrete"])
    box("Pretil_n", x0 - 0.1, x1 + 0.1, y1 - t, y1 + 0.1, ROOF + 0.4, ROOF + 1.0, M["concrete"])
    box("Pretil_o", x0 - 0.1, x0 + t, y0, y1, ROOF + 0.4, ROOF + 1.0, M["concrete"])
    box("Pretil_e", x1 - t, x1 + 0.1, y0, y1, ROOF + 0.4, ROOF + 1.0, M["concrete"])


def balcony(axis, s, c, u0, u1, z, depth=1.9):
    wbox(axis, s, c, u0, u1, z - 0.4, z, 0.0, depth, M["white"], "balcon")
    railing(axis, s, c, u0, u1, z, n=depth - 0.08)
    # laterales del balcón
    wbox(axis, s, c, u0, u0 + 0.08, z, z + 1.1, 0.0, depth, M["glass"], "balcon_lado")
    wbox(axis, s, c, u1 - 0.08, u1, z, z + 1.1, 0.0, depth, M["glass"], "balcon_lado")


# ── Torre oeste (la de vidrio) ──
box("W_nucleo", WX0 + 0.1, WX1 - 0.1, TS + 0.1, TN - 0.1, PT, ROOF, M["frame"])
# oeste: vidrio completo con marco grueso
frame_rect("y", -1, WX0, TS, TN, PT, ROOF + 0.4, FW, 1.2, 1.3, 0.45)
glass_wall("y", -1, WX0 + 0.1, TS + FW, TN - FW, [PT + 1.3, 15.0, 16.4, 17.7, 19.0, 20.3, 21.6, ROOF - 1.2], 8, M["glass"], "W_oeste",
           spandrel=[1, 4])
# norte
wbox("x", +1, TN, WX0, WX1, ROOF - 1.2, ROOF + 0.4, 0.0, 0.45, M["frame"], "W_marco_n_sup")
wbox("x", +1, TN, WX0, WX0 + FW, PT, ROOF + 0.4, 0.0, 0.45, M["frame"], "W_marco_n_o")
glass_wall("x", +1, TN, WX0 + FW, WX1, [PT + 0.6, 15.0, 16.4, 17.7, 19.0, 20.3, 21.6, ROOF - 1.2], 6, M["glass"], "W_norte", spandrel=[1, 4])
# sur: banda de madera a la izquierda, marco superior, ventanas y balcones
wbox("x", -1, TS, WX0, -12.9, PT, ROOF + 0.4, 0.0, 0.5, M["wood"], "W_sur_madera")
wbox("x", -1, TS, WX0, -9.6, ROOF - 1.3, ROOF + 0.4, 0.0, 0.5, M["frame"], "W_sur_marco_sup")
wbox("x", -1, TS, -9.6, WX1, ROOF - 1.4, ROOF + 0.4, 0.0, 1.5, M["white"], "W_sur_techo_blanco")
glass_wall("x", -1, TS, -12.9, WX1, [PT + 0.5, 14.8, 16.1, 18.0, 19.3, 20.6, ROOF - 1.4], 8, M["glass"], "W_sur", spandrel=[0, 3])
for z in (T1, T2):
    balcony("x", -1, TS, -12.9, -9.8, z, 1.9)
    balcony("x", -1, TS, -6.4, WX1, z, 1.9)
# este (patio interior): madera al sur, vidrio y balcones
wbox("y", +1, WX1, TS, -6.0, PT, ROOF + 0.4, 0.0, 0.4, M["wood"], "W_este_madera")
glass_wall("y", +1, WX1, -6.0, 2.0, [PT + 0.5, 14.8, 16.1, 18.0, 19.3, 20.6, ROOF - 0.6], 4, M["glass_dark"], "W_este")
wbox("y", +1, WX1, 2.0, TN, PT, ROOF + 0.4, 0.0, 0.1, M["white"], "W_este_muro")
for z in (PT + 0.4, T1, T2, ROOF):
    balcony("y", +1, WX1, -5.8, 2.0, z, 2.0)
tower_roof(WX0, WX1, TS, TN)
# columnas de concreto en la azotea (varillas de espera)
for i in range(6):
    box("Azotea_col", WX0 + 1.2 + i * 1.9, WX0 + 1.6 + i * 1.9, TS + 1.2, TS + 1.6, ROOF + 0.4, ROOF + 3.0, M["concrete"])
for j in range(3):
    box("Azotea_col", WX0 + 1.2, WX0 + 1.6, TS + 3.4 + j * 2.4, TS + 3.8 + j * 2.4, ROOF + 0.4, ROOF + 3.0, M["concrete"])

# ── Torre este (blanca con marco oscuro en L) ──
box("E_nucleo", EX0 + 0.1, EX1 - 0.1, TS + 0.1, TN - 0.1, PT, ROOF, M["white"])
# sur: banda izquierda oscura, techo oscuro, vidrio y balcones
wbox("x", -1, TS, EX0, 2.6, PT, ROOF + 0.4, 0.0, 0.5, M["frame"], "E_sur_banda")
wbox("x", -1, TS, EX0, EX1, ROOF - 1.4, ROOF + 0.4, 0.0, 0.5, M["frame"], "E_sur_marco_sup")
glass_wall("x", -1, TS, 2.6, EX1 - 0.4, [PT + 0.5, 14.8, 16.1, 18.0, 19.3, 20.6, ROOF - 1.4], 7, M["glass"], "E_sur", spandrel=[0, 3])
for z in (T1, T2):
    balcony("x", -1, TS, 2.6, 4.4, z, 1.9)
    balcony("x", -1, TS, 8.0, 12.4, z, 1.9)
# oeste (patio): muro blanco con ventanas estrechas
for k in range(3):
    z0 = PT + 1.0 + k * 3.3
    wbox("y", -1, EX0, -5.0, -3.4, z0, z0 + 1.6, 0.0, 0.12, M["glass_dark"], "E_oeste_ventana")
# este: vidrio con marco grueso
frame_rect("y", +1, EX1, TS, TN, PT, ROOF + 0.4, FW, 1.2, 1.3, 0.45)
glass_wall("y", +1, EX1 - 0.1, TS + FW, TN - FW, [PT + 1.3, 15.0, 16.4, 17.7, 19.0, 20.3, 21.6, ROOF - 1.2], 8, M["glass"], "E_este", spandrel=[1, 4])
# norte
wbox("x", +1, TN, EX0, EX1, ROOF - 1.2, ROOF + 0.4, 0.0, 0.45, M["frame"], "E_marco_n_sup")
wbox("x", +1, TN, EX1 - FW, EX1, PT, ROOF + 0.4, 0.0, 0.45, M["frame"], "E_marco_n_e")
glass_wall("x", +1, TN, EX0, EX1 - FW, [PT + 0.6, 15.0, 16.4, 17.7, 19.0, 20.3, 21.6, ROOF - 1.2], 6, M["glass"], "E_norte", spandrel=[1, 4])
# balcones plateados en la esquina noreste (vista trasera)
for z in (T1, T2):
    wbox("y", +1, EX1, 5.4, TN - 0.3, z - 0.4, z, 0.0, 1.8, M["louver"], "E_balcon_ne")
tower_roof(EX0, EX1, TS, TN)

# terraza este del podio (franja libre) con baranda
railing("y", +1, XE - 0.2, YS + 0.5, YN - 0.5, PT)
railing("x", -1, YS + 0.2, EX1, XE - 0.2, PT)
railing("x", +1, YN - 0.2, EX1, XE - 0.2, PT)
# barandas del frente del podio (sobre la banda blanca)
railing("x", -1, YS + 0.1, XW + 1.0, PX0, PT + 0.45, n=0.2, h=1.0)
railing("x", -1, YS + 0.1, PX1, XE - 0.7, PT + 0.45, n=0.2, h=1.0)

# ── Núcleo central ──
# aleta oscura de madera hacia el sur con rendija de vidrio
box("Aleta", CX0 + 0.1, CX1 - 0.1, TS - 0.9, TS + 0.4, PT, FIN, M["wood"])
wbox("x", -1, TS - 0.9, CX0 + 1.1, CX1 - 1.1, PT + 0.3, FIN - 2.0, 0.0, 0.1, M["glass"], "Aleta_vidrio")
for z in (15.0, 17.2, 19.4, 21.6, 23.8):
    wbox("x", -1, TS - 0.9, CX0 + 1.1, CX1 - 1.1, z, z + 0.08, 0.0, 0.18, M["mullion"], "Aleta_tr")
# caja de ascensor / escalera (concreto blanco)
box("Nucleo_caja", CX0 + 0.1, CX1 - 0.1, -1.5, 6.0, PT, FIN, M["white"])
box("Nucleo_techo", CX0, CX1, -1.6, 6.1, FIN, FIN + 0.35, M["concrete"])
for y0 in (-0.2, 1.6):
    wbox("y", -1, CX0, y0, y0 + 1.1, FIN - 2.4, FIN - 0.2, 0.0, 0.1, M["wood"], "Nucleo_puerta")
# puente que une las torres sobre el patio (visto en planta)
box("Puente", CX0 - 0.05, CX1 + 0.05, -4.2, -2.0, ROOF - 0.5, ROOF, M["concrete"])

# ── Letrero PowerFit sobre el portal central ──
bpy.ops.object.text_add(location=((PX0 + PX1) / 2, YS - 1.55, PT - 0.8), rotation=(math.radians(90), 0, 0))
t = bpy.context.object
t.name = "Letrero"
t.data.body = "POWERFIT"
t.data.align_x = "CENTER"
t.data.align_y = "CENTER"
t.data.size = 0.78
t.data.extrude = 0.06
t.data.materials.append(M["sign"])


# ───────────── limpieza: un solo mesh por material, normales hacia afuera ─────────────
bpy.ops.object.select_all(action="DESELECT")
for o in bpy.data.objects:
    if o.type == "FONT":
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
bpy.ops.object.convert(target="MESH")

by_mat = {}
for o in bpy.data.objects:
    if o.type == "MESH":
        by_mat.setdefault(o.data.materials[0].name, []).append(o)
for name, objs in by_mat.items():
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = name
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    o.data.update()

stats = {o.name: len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH"}
print("CARAS por material:", stats, "TOTAL", sum(stats.values()))


# ───────────── comparación con las referencias ─────────────
def look(cam_obj, target):
    cam_obj.rotation_euler = (Vector(target) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()


if RENDER_DIR:
    os.makedirs(RENDER_DIR, exist_ok=True)
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 900, 720
    sc.view_settings.view_transform = "Standard"

    ground = box("Suelo_ref", -90, 90, -100, 90, -0.7, -0.6, mat("Suelo", "#9a968e", 0.95))
    sun = bpy.data.lights.new("sol", "SUN")
    sun.energy = 3.5
    sun.color = (1.0, 0.93, 0.82)
    so = bpy.data.objects.new("sol", sun)
    so.rotation_euler = (math.radians(50), 0, math.radians(35))
    bpy.context.collection.objects.link(so)
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.78, 0.84, 0.9, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 1.1
    sc.world = w

    cam = bpy.data.cameras.new("cam")
    co = bpy.data.objects.new("cam", cam)
    bpy.context.collection.objects.link(co)
    sc.camera = co

    views = {
        "front": ((0, -90, 14), (0, 0, 13), "ORTHO", 44),
        "sw": ((-40, -50, 38), (0, 0, 11), "PERSP", 40),
        "se": ((40, -50, 38), (0, 0, 11), "PERSP", 40),
        "back": ((0, 90, 14), (0, 0, 13), "ORTHO", 44),
        "top": ((0, 0, 120), (0, 0, 0), "ORTHO", 52),
        "aerial": ((-46, -62, 52), (0, 0, 10), "PERSP", 55),
    }
    for name, (loc, tgt, kind, p) in views.items():
        cam.type = kind
        if kind == "ORTHO":
            cam.ortho_scale = p
        else:
            cam.lens = p
        co.location = loc
        look(co, tgt)
        sc.render.filepath = os.path.join(RENDER_DIR, name + ".png")
        bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(ground)
    bpy.data.objects.remove(so)
    bpy.data.objects.remove(co)

# ───────────── exportar a glTF ─────────────
bpy.ops.object.select_all(action="DESELECT")
for o in bpy.data.objects:
    if o.type == "MESH":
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
