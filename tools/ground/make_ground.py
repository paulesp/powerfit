"""
Convierte la foto aérea (oblicua) en una textura de suelo vista desde arriba para la
escena 3D de la web.

  1. Rectifica la foto con una homografía fijada en las 4 esquinas del parque (conocidas).
     Resultado: plano donde este = +u y sur = +v (las calles quedan rectas y ortogonales).
  2. Borra el edificio de PowerFit de la textura (en la foto se "tumba" sobre el suelo) y
     rellena el hueco con techos clonados de las casas vecinas. El edificio real lo
     pone el modelo 3D de Blender.
  3. Hornea un desvanecido radial en el canal alfa y exporta WebP.

Uso:  python3 tools/ground/make_ground.py [salida.webp]
"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from homog import homography, apply
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "aerial-original.jpg")
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "ground.webp")

# esquinas del parque en la foto (px de la foto de 2000x1116): NO, NE, SE, SO
PLAZA_IMG = [(1093, 733), (1435, 856), (1283, 1094), (853, 927)]
S = 500.0          # lado norte-sur del parque en el plano (px)
ASP = 0.95         # este-oeste / norte-sur del parque
U0, V0 = -1100, -1000   # esquina superior izquierda del lienzo en coordenadas del plano
OW, OH = 2200, 1800

# silueta del edificio en la foto (todo lo que se "tumba" sobre el suelo)
BUILDING_IMG = [(676, 338), (700, 326), (842, 238), (850, 236), (968, 236), (975, 262), (1135, 262), (1140, 300),
                (1178, 395), (1182, 530), (1165, 590), (1100, 640), (1010, 700), (930, 745), (905, 748),
                (880, 745), (780, 690), (700, 640), (676, 560)]
# centro de la huella del edificio en píxeles del lienzo (u,v del plano - origen)
CENTER = (820, 1000)
FADE_FULL, FADE_END = 700, 1000     # radio (px) donde empieza y termina el desvanecido
CROP = (0, 100, 1720, 1800)        # zona que se exporta

photo = Image.open(SRC).convert("RGB")
W, H = photo.size
plane = [(0, 0), (S * ASP, 0), (S * ASP, S), (0, S)]
out_px = [(u - U0, v - V0) for u, v in plane]
to_photo = homography(out_px, PLAZA_IMG)      # lienzo -> foto
to_canvas = homography(PLAZA_IMG, out_px)     # foto -> lienzo

rect = photo.transform((OW, OH), Image.PERSPECTIVE, to_photo, Image.BICUBIC)
valid = Image.new("L", (W, H), 255).transform((OW, OH), Image.PERSPECTIVE, to_photo, Image.BILINEAR)
valid = valid.filter(ImageFilter.MinFilter(7))   # quita el borde negro

# ── hueco del edificio ──
poly = [apply(to_canvas, x, y) for x, y in BUILDING_IMG]
hole = Image.new("L", (OW, OH), 0)
d = ImageDraw.Draw(hole)
d.polygon(poly, fill=255)
d.line(poly + [poly[0]], fill=255, width=46, joint="curve")
hole = hole.filter(ImageFilter.GaussianBlur(22))

# relleno suave: convolución normalizada a varias escalas (solo usa píxeles fuera del hueco)
from PIL import ImageMath
SC = 4
sw, sh = OW // SC, OH // SC
known = ImageChops.multiply(ImageOps.invert(hole.point(lambda v: 255 if v > 8 else 0)), valid).resize((sw, sh), Image.BOX)
small = rect.resize((sw, sh), Image.BOX)
K = known.point(lambda v: 255 if v > 127 else 0)
chans = []
for ch in small.split():
    num0 = ImageChops.multiply(ch, K)
    result = None
    for sigma in (150, 70, 34, 16, 8):
        num = num0.filter(ImageFilter.GaussianBlur(sigma))
        den = K.filter(ImageFilter.GaussianBlur(sigma))
        est = ImageMath.lambda_eval(lambda a: a["n"] * 255.0 / (a["d"] + 0.01), n=num.convert("F"), d=den.convert("F"))
        if result is None:
            result = est
        else:
            conf = ImageMath.lambda_eval(lambda a: a["d"] / 255.0, d=den.point(lambda v: min(255, v * 4)).convert("F"))
            result = ImageMath.lambda_eval(lambda a: a["e"] * a["c"] + a["r"] * (1.0 - a["c"]), e=est, c=conf, r=result)
    chans.append(result.convert("L"))
smooth = Image.merge("RGB", chans).resize((OW, OH), Image.BICUBIC)
fill = smooth.point(lambda v: int(v * 0.82))   # un poco más oscuro: queda detrás del edificio, entre la bruma
noise = Image.effect_noise((OW, OH), 16).filter(ImageFilter.GaussianBlur(1.2)).convert("RGB")
fill = ImageChops.add(fill, noise, 1.0, -128)
ground = Image.composite(fill, rect, hole)

# ── alfa: válido + desvanecido radial (más corto hacia el noroeste, detrás del edificio) ──
def radial(center, full, end):
    g = Image.radial_gradient("L").resize((end * 2, end * 2), Image.BICUBIC)
    lut = []
    for v in range(256):
        r = v / 255 * end
        t = 0.0 if r <= full else min(1.0, (r - full) / (end - full))
        lut.append(int(255 * (1 - t * t * (3 - 2 * t))))
    c = Image.new("L", (OW, OH), 0)
    c.paste(g.point(lut), (center[0] - end, center[1] - end))
    return c

iso = radial(CENTER, FADE_FULL, FADE_END)
nw = radial((CENTER[0] + 300, CENTER[1] + 300), 700, 1150)
alpha = ImageChops.multiply(ImageChops.multiply(iso, nw), valid)
ground.putalpha(alpha)

out = ground.crop(CROP)
out.save(OUT, "WEBP", quality=84, method=6)
print("OK", OUT, out.size, os.path.getsize(OUT) // 1024, "KB")
# vista previa sobre fondo oscuro
bg = Image.new("RGB", out.size, (12, 12, 12)); bg.paste(out, mask=out.split()[3])
bg.resize((out.width // 2, out.height // 2)).save(os.path.join(HERE, "preview.png"))
