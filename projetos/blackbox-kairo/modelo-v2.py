"""Modelo editável derivado da folha V1, do estudo Higgsfield e da prova Tripo.
Execute com bpy 4.3.0. O eixo Z aponta para cima. A frente olha para -Y.
"""

import bpy
from math import cos, sin, pi, radians, sqrt
from mathutils import Vector
from pathlib import Path
import sys

pasta = Path(sys.argv[1])
lado = int(sys.argv[2])
nome = "kairo-mascote-v2"
for ext in [".blend", ".glb", "-frente.png", "-tres-quartos.png", "-costas.png"]:
    if (pasta / (nome + ext)).exists():
        raise FileExistsError(nome + ext)

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
cena.render.engine = "CYCLES"
cena.cycles.samples = 18 if lado < 800 else 80
cena.cycles.use_denoising = True
cena.render.resolution_x = cena.render.resolution_y = lado
cena.render.film_transparent = True
cena.render.image_settings.color_mode = "RGBA"
cena.view_settings.view_transform = "Khronos PBR Neutral"
cena.world = bpy.data.worlds.new("Estúdio")
cena.world.color = (0.38, 0.37, 0.38)


def tinta(nome, rgb, aspereza, verniz=0, alpha=1):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    cor = tuple(
        ((int(rgb[i : i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 for i in (0, 2, 4)
    )
    m.diffuse_color = (*cor, alpha)
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*cor, 1)
    p.inputs["Roughness"].default_value = aspereza
    p.inputs["Coat Weight"].default_value = verniz
    p.inputs["Coat Roughness"].default_value = 0.21
    p.inputs["Alpha"].default_value = alpha
    if alpha < 1:
        m.surface_render_method = "BLENDED"
        m.use_backface_culling = True
    return m


vinho = tinta("Vinho | laca", "9f1239", 0.36, 0.15)
rosa = tinta("Rosa | porcelana", "f08a9f", 0.37, 0.15)
olho = tinta("Vinho | olhos", "640c26", 0.32, 0.06)
sorriso = tinta("Vinho | expressão", "80102e", 0.39)
branco = tinta("Branco | pontos de luz", "ffffff", 0.21)
vidro = tinta("Vidro | rosa", "f08a9f", 0.17, 0.55, 0.18)
areia = tinta("Vinho | areia", "9f1239", 0.76)
ruido = areia.node_tree.nodes.new("ShaderNodeTexNoise")
ruido.inputs["Scale"].default_value = 95
relevo = areia.node_tree.nodes.new("ShaderNodeBump")
relevo.inputs["Strength"].default_value = 0.4
relevo.inputs["Distance"].default_value = 0.0013
ligar = areia.node_tree.links.new
ligar(ruido.outputs["Fac"], relevo.inputs["Height"])
ligar(
    relevo.outputs["Normal"], areia.node_tree.nodes["Principled BSDF"].inputs["Normal"]
)


def ponto(x, y, z=0):
    return Vector((x / 200, -z / 200, (227 - y) / 200))


def acabamento(obj, nome, material):
    obj.name = nome
    obj.data.name = nome
    obj.data.materials.append(material)
    for face in getattr(obj.data, "polygons", []):
        face.use_smooth = True
    return obj


def elipse(nome, centro, raios, material, n=32):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=n, ring_count=n // 2, location=ponto(*centro)
    )
    obj = acabamento(bpy.context.object, nome, material)
    x, y, z = raios
    obj.scale = x / 200, z / 200, y / 200
    return obj


def bezier(a, b, c, d, n=24):
    return [
        tuple(
            (1 - t) ** 3 * w
            + 3 * t * (1 - t) ** 2 * x
            + 3 * t * t * (1 - t) * y
            + t**3 * z
            for w, x, y, z in zip(a, b, c, d)
        )
        for t in (i / n for i in range(n + 1))
    ]


def torno(nome, perfil, material, n=96):
    # Perfil de cima para baixo, com raios medidos a partir do eixo vertical.
    vs, faces, anterior = [], [], []
    for r, y in perfil:
        anel = []
        for i in range(n if r else 1):
            a = 2 * pi * i / n
            anel.append(len(vs))
            vs.append(ponto(r * cos(a), y, -r * sin(a)))
        if anterior:
            for i in range(n):
                j = (i + 1) % n
                if len(anterior) == 1:
                    faces.append((anterior[0], anel[i], anel[j]))
                elif len(anel) == 1:
                    faces.append((anterior[i], anel[0], anterior[j]))
                else:
                    faces.append((anterior[i], anel[i], anel[j], anterior[j]))
        anterior = anel
    malha = bpy.data.meshes.new(nome)
    malha.from_pydata(vs, [], faces)
    obj = bpy.data.objects.new(nome, malha)
    cena.collection.objects.link(obj)
    return acabamento(obj, nome, material)


def curva(nome, pontos, raio, material):
    curva = bpy.data.curves.new(nome, "CURVE")
    curva.dimensions = "3D"
    curva.bevel_depth = raio / 200
    curva.bevel_resolution = 4
    curva.use_fill_caps = True
    linha = curva.splines.new("POLY")
    linha.use_smooth = True
    linha.points.add(len(pontos) - 1)
    for p, xyz in zip(linha.points, pontos):
        p.co = (*ponto(*xyz), 1)
    obj = bpy.data.objects.new(nome, curva)
    cena.collection.objects.link(obj)
    return acabamento(obj, nome, material)


for rotulo, meio in [("Tampa", 40), ("Base", 200)]:
    borda = bezier((57, -12), (67, -12), (70, -8), (70, 0), 12)
    perfil = (
        [(0, -12), (53, -12)]
        + borda
        + [(r, -y) for r, y in borda[-2::-1]]
        + [(53, 12), (0, 12)]
    )
    torno(rotulo, [(r, meio + y) for r, y in perfil], vinho)

perfil = bezier((56, 51), (56, 97), (5, 106), (5, 120), 48)
torno("Bulbo superior", [(0, 51)] + perfil + [(0, 120)], rosa)
torno("Bulbo inferior", [(r, 240 - y) for r, y in reversed(perfil)], vidro)
torno("Aro", [(54, 186), (55.9, 186), (56.15, 186.5), (56.15, 188), (54, 188)], rosa)
torno(
    "Areia acumulada",
    bezier((0, 158), (10, 158), (30, 179), (51, 185)) + [(51, 189), (0, 189)],
    areia,
)
torno(
    "Fio de areia", [(0, 119), (3, 119), (1.25, 127), (0.85, 140), (0, 141)], areia, 24
)
for i, (x, y, z, r) in enumerate(
    [
        (0, 143, 0, 0.9),
        (0.6, 146, 0.3, 0.66),
        (-0.7, 148, 0, 0.91),
        (0.1, 151, 0.8, 0.77),
        (0.9, 154, -0.4, 1),
        (-1.8, 155, 0, 0.52),
        (0, 157, 0, 0.62),
    ]
):
    elipse("Grão %d" % i, (x, y, z), (r, r * 1.2, r), areia, 12)


def frente(x, y, alto=0):
    for (r, a), (s, b) in zip(perfil, perfil[1:]):
        if a <= y <= b:
            raio = r + (s - r) * (y - a) / (b - a)
            return x, y, sqrt(raio**2 - x * x) + alto
    raise ValueError(y)


def traco(nome, perfil, r):
    pontos = [frente(x, y, 0.25) for x, y in perfil]
    curva(nome, pontos, r, sorriso)
    for p in (pontos[0], pontos[-1]):
        elipse(nome + " ponta", p, (r, r, r), sorriso, 16)


for s, n in [(-1, "E"), (1, "D")]:
    pe = elipse("Pé " + n, (s * 26, 218, 0), (17, 12, 24), vinho, 48)
    for v in pe.data.vertices:
        v.co.z = max(-9 / 12, v.co.z)
    pe.rotation_euler.z = radians(s * 8)
    curva(
        "Braço " + n,
        bezier((s * 38, 85, 0), (s * 51, 96, 0), (s * 61, 114, 3), (s * 64, 136, 6)),
        4.5,
        vinho,
    )
    mao = elipse("Mão " + n, (s * 64, 137, 6), (7.9, 10, 8), vinho)
    mao.rotation_euler.y = radians(-s * 12)
    polegar = elipse("Polegar " + n, (s * 58, 136, 11), (4.2, 6.2, 4.2), vinho)
    polegar.rotation_euler.y = radians(s * 29)
    x, y, z = frente(s * 17, 81, 0.5)
    o = elipse("Olho " + n, (x, y, z), (7.7, 9.75, 3.2), olho, 48)
    # A base de cada olho acompanha a curvatura do bulbo, mesmo de perfil.
    for v in o.data.vertices:
        px = x + 7.7 * v.co.x
        py = y - 9.75 * v.co.z
        v.co.y -= (frente(px, py, 0.5)[2] - z) / 3.2
    elipse("Brilho " + n, frente(x - 2.4, 77.6, 3.35), (2.05, 2.05, 1.35), branco)
    traco(
        "Sobrancelha " + n,
        bezier((s * 10, 65), (s * 14, 63), (s * 20, 63), (s * 25, 67)),
        2.05,
    )
traco("Sorriso", bezier((-8, 97), (-4, 101.7), (4, 101.7), (8, 97)), 1.6)

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.convert(target="MESH")
bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
bpy.ops.export_scene.gltf(
    filepath=str(pasta / (nome + ".glb")),
    export_format="GLB",
    use_selection=True,
    export_yup=True,
)

# No Blender, a luz nas bordas do vidro depende do ângulo de visão.
# No GLB, o material alfa permite ver os grãos mesmo em leitores simples.
nos = vidro.node_tree.nodes
ligar = vidro.node_tree.links.new
p = nos["Principled BSDF"]
p.inputs["Alpha"].default_value = 1
p.inputs["Base Color"].default_value = (0.55, 0.18, 0.25, 1)
p.inputs["Roughness"].default_value = 0.12
f = nos.new("ShaderNodeLayerWeight")
rampa = nos.new("ShaderNodeValToRGB")
rampa.color_ramp.elements[0].color = (0.045, 0.045, 0.045, 1)
rampa.color_ramp.elements[1].color = (0.76, 0.76, 0.76, 1)
transparente = nos.new("ShaderNodeBsdfTransparent")
transparente.inputs[0].default_value = (1, 0.977, 0.985, 1)
mistura = nos.new("ShaderNodeMixShader")
ligar(f.outputs["Facing"], rampa.inputs[0])
ligar(rampa.outputs[0], mistura.inputs[0])
ligar(transparente.outputs[0], mistura.inputs[1])
ligar(p.outputs[0], mistura.inputs[2])
ligar(mistura.outputs[0], nos["Material Output"].inputs[0])
vidro.use_backface_culling = False


def luz(nome, local, energia, tamanho, altura):
    bpy.ops.object.light_add(type="AREA", location=local)
    obj = bpy.context.object
    obj.name = nome
    obj.data.energy = energia
    obj.data.shape = "RECTANGLE"
    obj.data.size = tamanho
    obj.data.size_y = altura
    obj.rotation_euler = (
        (Vector((0, 0, 0.5)) - obj.location).to_track_quat("-Z", "Y").to_euler()
    )


luz("Principal", (-1.4, -1.65, 2.5), 63, 1.5, 1.2)
luz("Rebatedor", (1.6, -1.9, 1.35), 32, 1.2, 2)
luz("Recorte", (1.25, 1, 1.5), 64, 0.45, 1.6)
luz("Faixa", (-1.6, 0.1, 0.95), 30, 0.27, 1.6)
bpy.ops.object.camera_add()
cam = cena.camera = bpy.context.object
cam.data.type = "ORTHO"
cam.data.ortho_scale = 1.22
for vista, angulo, altura in [
    ("tres-quartos", 21, 0.072),
    ("frente", 0, 0.025),
    ("costas", 155, 0.10),
]:
    a = radians(angulo)
    cam.location = Vector((3 * sin(a), -3 * cos(a), 0.50 + altura * 3))
    cam.rotation_euler = (
        (Vector((0, 0, 0.5)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    )
    cena.render.filepath = str(pasta / (nome + "-" + vista + ".png"))
    if vista == "tres-quartos":
        for area in bpy.context.screen.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.region_3d.view_distance = 2.1
                area.spaces.active.region_3d.view_location = (0, 0, 0.5)
                area.spaces.active.region_3d.view_perspective = "CAMERA"
                area.spaces.active.shading.color_type = "MATERIAL"
                area.spaces.active.overlay.show_overlays = False
        bpy.ops.object.select_all(action="DESELECT")
        cena.render.filepath = "//" + nome + "-estudo.png"
        bpy.ops.wm.save_as_mainfile(filepath=str(pasta / (nome + ".blend")))
        cena.render.filepath = str(pasta / (nome + "-" + vista + ".png"))
    bpy.ops.render.render(write_still=True)
