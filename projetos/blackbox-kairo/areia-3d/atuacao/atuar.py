"""Blender 5.3. Abra o rig V1 e execute em modo de fundo."""

import sys
from math import cos, pi, radians, sin, sqrt
from pathlib import Path

import bpy
from mathutils import Vector

destino = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
destino.mkdir(parents=True, exist_ok=True)
cena = bpy.context.scene
rig = next(o for o in cena.objects if o.type == "ARMATURE")
arm = rig.data
ossos = rig.pose.bones
lados = [(-1, "E"), (1, "D")]
acao = rig.animation_data.action
acao.name = "Areia que escapa | 15 s"


def curvas(ação):
    return ação.layers[0].strips[0].channelbags[0].fcurves


def pos(x, y, d=0):
    return Vector((x, -d, 227 - y)) / 200


def controle(nome, ponto, base, tamanho):
    b = arm.edit_bones.new(nome)
    b.head = ponto
    b.tail = ponto + Vector((0, 0, tamanho / 200))
    b.parent = arm.edit_bones[base]
    b.use_deform = False


# Apaga só os canais que serão reencenados na cópia em memória.
fc = curvas(acao)
for c in list(fc):
    if any(k in c.data_path for k in ("Ombro.", "Cotovelo.", "Mao.", "Raiz", "Corpo")):
        fc.remove(c)
for b in ossos:
    b.matrix_basis.identity()
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
eb = arm.edit_bones
for s, l in lados:
    o, c, m = [eb[n + "." + l] for n in ("Ombro", "Cotovelo", "Mao")]
    o.tail = c.head
    c.tail = m.head
    c.use_connect = m.use_connect = True
    # O plano de repouso define o eixo local X e a direção preferencial da dobra.
    eixo = (m.head - o.head).normalized()
    v = c.head - o.head
    pole = (v - v.dot(eixo) * eixo).normalized()
    o.align_roll(pole.cross(o.tail - o.head))
    c.align_roll(pole.cross(c.tail - c.head))
    controle("Pulso." + l, m.head, "Corpo", 14)
    controle("Guia." + l, c.head + pole * 0.25, "Corpo", 9)
    pe = eb["Pe." + l]
    pe.parent = eb["Raiz"]
    pe.head = pos(s * 26, 227)
    pe.tail = pos(s * 26, 213)
    controle("Dedo." + l, pos(s * 61, 133, 9), "Mao." + l, 7)
    eb["Dedo." + l].use_deform = True
bpy.ops.object.mode_set(mode="OBJECT")
for s, l in lados:
    k = ossos["Cotovelo." + l].constraints.new("IK")
    k.name = "Alcance da mão"
    k.target = k.pole_target = rig
    k.subtarget = "Pulso." + l
    k.pole_subtarget = "Guia." + l
    k.chain_count = 2
    k.use_stretch = False
    k.iterations = 150
    r = ossos["Mao." + l].constraints.new("COPY_ROTATION")
    r.target = rig
    r.subtarget = "Pulso." + l
    r.owner_space = r.target_space = "POSE"
    polegar = bpy.data.objects["Polegar " + l]
    polegar.vertex_groups["Mao." + l].name = "Dedo." + l
    for n in ["Guia.", "Pulso.", "Dedo.", "Pe."]:
        b = ossos[n + l]
        b.rotation_mode = "XYZ"
        b.bone.color.palette = "THEME04" if n == "Guia." else "THEME03"
    br = bpy.data.objects["Braço " + l]
    br.modifiers["Esqueleto"].use_deform_preserve_volume = True
    suave = br.modifiers.new("Curva do cotovelo", "SMOOTH")
    suave.factor = 0.74
    suave.iterations = 3
    br.modifiers.new("Acabamento", "SUBSURF").render_levels = 1

cena.frame_set(0)
for s, l in lados:
    c = ossos["Cotovelo." + l]
    print(
        "REPOUSO",
        l,
        tuple(round(v * 200, 2) for v in c.head),
        tuple(round(v * 200, 2) for v in c.tail),
        "erro",
        (c.head - c.bone.head_local).length * 200,
    )


def chave(b, prop, val, f):
    setattr(b, prop, val)
    b.keyframe_insert(data_path=prop, frame=f, group=b.name)


def mover(nome, p, f):
    b = ossos[nome]
    chave(b, "location", b.bone.matrix_local.inverted() @ p, f)


# Elevação medida para baixo, raio, avanço, plano de dobra, orientação da mão e polegar.
# Cada alvo é convertido para o espaço local do controle, relativo ao tronco.
def braco(l, f, angulo, raio, avanco, dobra, pulso, dedo=0):
    s = 1 if l == "D" else -1
    a, r = radians(angulo), radians(dobra)
    eixo = Vector((s * cos(a), 0, -sin(a)))
    fora = Vector((s * sin(a), 0, cos(a)))
    mao = eixo * raio + Vector((0, -avanco, 0))
    atras = Vector((0, 1, 0))
    atras = (atras - atras.project(mao)).normalized()
    guia = fora * cos(r) + atras * sin(r)
    origem = pos(s * 38, 85)
    mover("Pulso." + l, origem + mao / 200, f)
    mover("Guia." + l, origem + (mao * 0.48 + guia * 61) / 200, f)
    chave(
        ossos["Pulso." + l],
        "rotation_euler",
        (radians(avanco * 0.44), 0, radians(s * pulso)),
        f,
    )
    chave(ossos["Dedo." + l], "rotation_euler", (0, 0, radians(s * dedo)), f)


repouso = (63, 56, 6, 12, 0, 0)
alto = (-29, 57, 7, 152, 120, 12)
cintura = (90, 37, 11, 17, -61, 10)
apontar = (-5, 57, 9, 80, 78, -17)
aceno = (-28, 49, 10, 166, 147, 16)
for s, l in lados:
    # Primeiro o ombro, depois a ponta dos dedos. Lados desencontrados em dois quadros.
    atraso = 2 if l == "E" else 0
    for f, p in [
        (0, repouso),
        (9, repouso),
        (13, (69, 52, 11, 18, -12, 3)),
        (18, (30, 54, 16, 65, 18, 7)),
        (22, (-12, 55, 12, 126, 59, 11)),
        (27, (-32, 57, 6, 156, 113, 14)),
        (31, alto),
        (36, (-26, 56, 8, 151, 121, 12)),
        (40, (-22, 53, 12, 133, 130, 7)),
        (44, (15, 54, 13, 85, 89, 5)),
        (49, (68, 55, 10, 20, 13, 0)),
        (53, (60, 55, 8, 15, -7, 0)),
        (60, repouso),
        (77, repouso),
        (90, (69, 53, 12, 15, -6, 1)),
        (95, (74, 51, 13, 12, -15, 4)),
        (100, (26, 53, 17, 47, 20, 15)),
        (104, (33, 52, 14, 42, 48, 12)),
        (110, (53, 54, 10, 20, 19, 6)),
        (119, repouso),
        (144, (64, 56, 7, 14, -2, 1)),
        (158, (61 + 8 * s, 53, 14, 18, -5 * s, 4)),
        (177, (63 - 7 * s, 54, 11, 24, 7 * s, 6)),
        (193, (64 + 5 * s, 53, 14, 20, -4 * s, 2)),
        (204, (69, 52, 15, 14, -8, 2)),
    ]:
        braco(l, f + (atraso if 9 <= f <= 53 or 95 <= f <= 110 else 0), *p)
    if s == 1:
        for f, p in [
            (211, (73, 49, 14, 5, -10, 1)),
            (215, (38, 46, 21, 8, 6, 3)),
            (219, (-10, 56, 11, 59, 64, -8)),
            (223, apontar),
            (230, (-4, 57, 9, 80, 79, -15)),
            (250, (-3, 57, 8, 77, 77, -13)),
            (255, (-6, 56, 9, 80, 81, -12)),
            (260, (27, 53, 14, 42, 68, -3)),
            (265, (68, 54, 9, 20, 14, 1)),
            (270, repouso),
        ]:
            braco(l, f, *p)
    else:
        braco(l, 215, 54, 54, 8, 27, -4)
        braco(l, 224, 59, 55, 6, 15, 8)
        braco(l, 253, 61, 56, 7, 15, 6)
        braco(l, 267, *repouso)
    for f, p in [
        (285, (61, 56, 8, 16, 3, 1)),
        (313, (65, 55, 9, 20, -3, 2)),
        (330, repouso),
        (334, (51, 52, 13, 24, 3, 3)),
        (339, (72, 39, 16, 10, -30, 8)),
        (344, cintura),
        (351, (83, 33, 11, 13, -64, 9)),
        (359, cintura),
        (364, (86, 40, 15, 30, -61, 10)),
        (371, (79, 36, 12, 22, -54, 12)),
        (380, cintura),
        (385, (85, 41, 16, 26, -61, 10)),
        (391, (55, 49, 13, 27, -24, 6)),
        (397, (65, 56, 6, 17, 5, 1)),
        (405, repouso),
    ]:
        braco(l, f + (atraso if 330 <= f <= 344 or 385 <= f <= 397 else 0), *p)
    if s == 1:
        for f, p in [
            (409, (68, 54, 9, 22, -8, 2)),
            (412, (31, 51, 17, 70, 22, 9)),
            (415, (-6, 51, 17, 128, 74, 10)),
            (419, aceno),
            (422, (-31, 48, 11, 170, 173, 18)),
            (427, (-12, 55, 8, 160, 120, 13)),
            (430, (-14, 54, 10, 166, 98, 12)),
            (435, aceno),
            (438, (-29, 49, 11, 171, 164, 15)),
            (443, (-12, 54, 9, 166, 115, 13)),
            (447, (-16, 53, 10, 165, 106, 12)),
            (450, (-16, 53, 10, 165, 111, 12)),
        ]:
            braco(l, f, *p)
    else:
        braco(l, 420, 58, 55, 7, 16, 3)
        braco(l, 442, 63, 55, 8, 10, 1)
        braco(l, 450, *repouso)


def corpo(f, altura, inclinacao, frente=0):
    chave(ossos["Corpo"], "scale", (1 / sqrt(altura), altura, 1 / sqrt(altura)), f)
    chave(
        ossos["Corpo"], "rotation_euler", (radians(frente), 0, radians(-inclinacao)), f
    )
    # O monte e o fluxo tendem à vertical mesmo quando o corpo inclina.
    for n in ["Pilha", "Fluxo"]:
        chave(
            ossos[n],
            "rotation_euler",
            (-radians(frente) * 0.72, 0, radians(inclinacao) * 0.72),
            f,
        )


for key in [
    (0, 1, 0),
    (10, 0.997, -1),
    (14, 0.953, -1.8),
    (22, 1.04, 1.5),
    (29, 1.101, 1),
    (36, 1.058, -1.1),
    (44, 0.988, -1.6),
    (50, 1.012, 0.5),
    (60, 1, 0),
    (74, 1.009, 0),
    (83, 0.99, 0, 3),
    (92, 0.966, 1, 5),
    (96, 0.914, -1, 3),
    (100, 1.113, -2, -3),
    (104, 1.052, -1, -1),
    (110, 0.944, 1.7, 1),
    (114, 1.022, -0.5, 1),
    (121, 1, 0),
    (145, 1.003, 0, 1),
    (151, 0.975, -1, 2),
    (161, 1, -4.2, 1),
    (168, 0.977, -3.9, 1),
    (177, 1.019, 4.1, 1),
    (182, 1, 3.7, 0),
    (192, 0.988, -2.6, 2),
    (201, 0.975, -1.8, 3),
    (210, 0.946, -2, 3),
    (216, 1.082, 1.6, -1),
    (222, 1.012, 4.3, -1),
    (230, 1, 3.1),
    (245, 1.012, 2.8),
    (253, 0.997, 2.7),
    (263, 0.981, -0.9),
    (271, 1.012, 1.9),
    (285, 1, 1.3),
    (301, 1.011, 1.7),
    (325, 1, 1.3),
    (332, 0.977, 0),
    (341, 1.036, -1, -2),
    (350, 0.954, 0, 1),
    (358, 1.036, 0.8, -1),
    (360, 1.023, 1),
    (364, 0.84, 2.4, 3),
    (368, 1.101, -3.6, -1),
    (373, 1.118, 0, 0),
    (379, 1.045, 2, 0),
    (382, 1.012, -1, 1),
    (385, 0.863, -2.1, 3),
    (390, 1.044, 1.3, -1),
    (395, 0.992, -0.7, 0),
    (402, 1, 0),
    (410, 0.982, 1.8, 1),
    (418, 1.026, -3.4, -1),
    (427, 0.999, -1.5, 0),
    (435, 1.012, -2.7),
    (444, 1, -1),
    (450, 1, -1),
]:
    corpo(*key)


def raiz(f, y, giro=0):
    chave(ossos["Raiz"], "location", (0, y / 200, 0), f)
    chave(ossos["Raiz"], "rotation_euler", (0, radians(giro), 0), f)


# Os pés se soltam do chão só no impulso. Giro contínuo sem inversão de sentido.
for f, h, r in [
    (0, 0, 0),
    (96, 0, 0),
    (97, 6, 0),
    (101, 18, 0),
    (105, 8, 0),
    (109, 0, 0),
    (364, 0, 0),
    (365, 14, 7),
    (368, 50, 47),
    (373, 70, 196),
    (378, 47, 338),
    (381, 15, 358),
    (382, 0, 360),
    (450, 0, 360),
]:
    raiz(f, h, r)
for s, l in lados:
    for f, y, ang, h in [
        (0, 0, 0, 1),
        (95, 0, 0, 0.88),
        (96, 0, 0, 0.83),
        (100, 4 + s * 2, 14, 1.04),
        (105, 1, -7, 1),
        (109, 0, 0, 1),
        (110, 0, 0, 0.83),
        (115, 0, 0, 1),
        (359, 0, 0, 1),
        (364, 0, 0, 0.79),
        (368, 5 + s * 2, 12, 1.04),
        (373, 10 + s * 4, 17, 1),
        (380, 1, -6, 1),
        (382, 0, 0, 1),
        (385, 0, 0, 0.81),
        (390, 0, 0, 1),
    ]:
        b = ossos["Pe." + l]
        chave(b, "location", (0, y / 200, 0), f)
        chave(b, "rotation_euler", (radians(ang), 0, radians(ang * s * 0.55)), f)
        chave(b, "scale", (1 / sqrt(h), h, 1 / sqrt(h)), f)


def suavizar(action):
    for c in curvas(action):
        if len(c.keyframe_points) > 200:
            continue
        for k in c.keyframe_points:
            k.interpolation = "BEZIER"
            k.handle_left_type = k.handle_right_type = "AUTO_CLAMPED"
        c.update()


suavizar(acao)
cena.render.engine = "BLENDER_EEVEE"
cena.eevee.taa_render_samples = 12
bpy.data.objects["Bulbo inferior"].active_material.use_backface_culling = True
cena.render.resolution_x = 640
cena.render.resolution_y = 810
cena.render.resolution_percentage = 100
cena.render.image_settings.file_format = "PNG"
cena.render.image_settings.color_mode = "RGBA"
cena.render.film_transparent = True
cena.render.use_overwrite = False
cena.render.filepath = "//quadros-kairo-v2/"
cena.camera.location = (0, -3, 0.71)
cena.camera.rotation_euler = (pi / 2, 0, 0)
cena.camera.data.ortho_scale = 1.62
cena.frame_set(0)

# Uma pálpebra desce antes da outra. O olhar começa a virada antes do peso do tronco.
for lado in ("D", "E"):
    for parte in ("Olho", "Brilho", "Sobrancelha"):
        sk = bpy.data.objects[parte + " " + lado].data.shape_keys
        for c in curvas(sk.animation_data.action):
            for k in c.keyframe_points:
                t = k.co.x
                if parte == "Sobrancelha":
                    k.co.x -= 1.4 if lado == "E" else 0.8
                elif "piscar" in c.data_path or any(
                    abs(t - f) < 5 for f in (60, 168, 276, 348, 426)
                ):
                    k.co.x += 0.52 if lado == "E" else 0
            c.update()
# Mais volume nas pálpebras fechadas e brilho levemente maior no sorriso.
for lado in ("D", "E"):
    brilho = bpy.data.objects["Brilho " + lado].data.shape_keys
    for k in brilho.key_blocks:
        centro = sum((v.co for v in k.data), Vector()) / len(k.data)
        for v in k.data:
            v.co = centro + (v.co - centro) * 1.14
for c in curvas(acao):
    if "Rosto" in c.data_path:
        for k in c.keyframe_points:
            if 132 < k.co.x < 264:
                k.co.x -= 1.8
                k.co.y *= 0.91
        c.update()

# Grãos menores ao redor do fio. Compartilham o movimento de queda dos grãos maiores.
for i in range(7):
    grao = bpy.data.objects["Grão " + str(i)]
    for j in (-1, 1):
        novo = grao.copy()
        novo.data = grao.data.copy()
        novo.name = f"Areia fina {i} {j:+}"
        cena.collection.objects.link(novo)
        centro = sum((v.co for v in novo.data.vertices), Vector()) / len(
            novo.data.vertices
        )
        desvio = Vector((j * (0.85 + i % 3 * 0.28), 0.5 * j, 1.1 * j)) / 200
        for v in novo.data.vertices:
            v.co = centro + desvio + (v.co - centro) * (0.34 + 0.07 * (i % 3))

# A câmera ortográfica inclui a altura total do pulo. Só o personagem sai no PNG.
cena.frame_set(0)
