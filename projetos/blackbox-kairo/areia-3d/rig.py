"""Aplica à malha V2 as poses amostradas na cena original. Blender 4.3, Python 3.11."""

import sys
import json
from pathlib import Path
from math import pi, radians, sqrt
import bpy
from mathutils import Vector

origem, guia, prefixo = map(Path, sys.argv[1:])
for ext in (".blend", ".glb"):
    if prefixo.with_suffix(ext).exists():
        raise FileExistsError(prefixo.with_suffix(ext))
dados = json.loads(guia.read_text())
bpy.ops.wm.open_mainfile(filepath=str(origem.resolve()))
cena = bpy.context.scene
cena.render.fps = dados["fps"]
cena.frame_start = 0
cena.frame_end = len(dados["poses"]) - 1
cena.render.filepath = "//previa-areia-3d/"
cena.render.use_overwrite = False


# Unidades de desenho do mascote V2, origem na sola dos pés.
def pos(x, y, d=0):
    return Vector((x / 200, -d / 200, (227 - y) / 200))


def unidades(co):
    return co.x * 200, 227 - co.z * 200, -co.y * 200


def limitar(v):
    return min(1, max(0, v))


def frente(x, y):
    # Inversão da curva de revolução de modelo-v2.py.
    a, b = 0, 1
    for _ in range(14):
        t = (a + b) / 2
        h = (
            51 * (1 - t) ** 3
            + 291 * t * (1 - t) ** 2
            + 318 * t * t * (1 - t)
            + 120 * t**3
        )
        if h < y:
            a = t
        else:
            b = t
    r = 56 - 51 * t * t * (3 - 2 * t)
    return sqrt(max(0, r * r - x * x))


def malhas():
    return [o for o in cena.objects if o.type == "MESH"]


def selecionar(objetos):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objetos:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objetos[0]


objetos = bpy.data.objects
# A boca precisa de uma superfície que possa se abrir no susto.
mat = objetos["Sorriso"].data.materials[0]
for o in malhas():
    if o.name.startswith("Sorriso"):
        objetos.remove(o, do_unlink=True)
bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=20)
boca = bpy.context.object
boca.name = "Boca"
boca.data.materials.append(mat)
for face in boca.data.polygons:
    face.use_smooth = True
for lado in ["E", "D"]:
    partes = [o for o in malhas() if o.name.startswith("Sobrancelha " + lado)]
    selecionar(sorted(partes, key=lambda o: o.name))
    bpy.ops.object.join()
selecionar(malhas())
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# Limita a largura do jato pela abertura do gargalo.
for vertice in objetos["Fio de areia"].data.vertices:
    if unidades(vertice.co)[1] < 121:
        vertice.co.x *= 0.42
        vertice.co.y *= 0.42

# Deformações no espaço tangente. Os olhos seguem o bulbo inclusive quando fechados.
# boca (meia largura, altura, arco), olhos (largura, altura, arco, x, y), testa (inclinação, y)
formas = {
    "neutro": ((8, 1.6, 3.7), (1, 1, 0, 0, 0), (0, 0)),
    "contente": ((10, 4.1, 3.6), (1, 0.69, -1.6, 0, -0.5), (0, -1)),
    "surpreso": ((4.5, 5.2, 0), (1.18, 1.19, 0, 0, 0), (-0.12, -4)),
    "preocupado": ((6.5, 1.6, -3.6), (0.9, 0.92, 0, -1, 1), (0.35, 0)),
    "curioso": ((4.4, 1.35, 1.2), (1, 1, 0, 2.4, -1), (0.18, 0)),
    "orgulhoso": ((8.5, 1.8, 3.1), (1, 0.34, 0, 0, 0), (-0.43, 2)),
    "apertar": ((6.5, 1.6, -3.6), (1, 0.26, 0, 0, 1), (-0.48, 3)),
    "piscar": ((8, 1.6, 3.7), (1, 0.16, 2, 0, 1), (0, 0)),
    "olhar baixo": ((4.5, 5.2, 0), (1.18, 1.19, 0, 0, 4), (-0.12, -4)),
}
faciais = []
for obj in malhas():
    tipo = obj.name.split()[0]
    if tipo not in ("Olho", "Brilho", "Boca", "Sobrancelha"):
        continue
    s = -1 if obj.name.endswith(" E") else 1
    base = [v.co.copy() for v in obj.data.vertices]
    formas_ativas = []
    for nome, (labios, olhos, sob) in formas.items():
        if nome in ("piscar", "olhar baixo") and tipo not in ("Olho", "Brilho"):
            continue
        chave = obj.shape_key_add(name=nome, from_mix=False)
        if nome != "neutro":
            formas_ativas.append(chave)
        for v, co in zip(chave.data, base):
            x, y, z = unidades(co)
            if tipo == "Boca":
                w, h, curva = labios
                x = co.x * w
                y = 97 + curva * (1 - co.x**2) - co.z * h
                if nome == "orgulhoso":
                    y -= co.x * 1.75
                z = frente(x, y) + 0.48 - co.y * 1.75
            elif tipo == "Sobrancelha":
                altura = z - frente(x, y)
                y += sob[1] + sob[0] * (s * x - 17)
                if nome == "curioso":
                    y -= s * 2.6
                z = frente(x, y) + altura
            else:
                sx, sy, arco, dx, dy = olhos
                altura = z - frente(x, y)
                u = x - s * 17
                x = s * 17 + u * sx + dx
                y = 81 + (y - 81) * sy + dy + arco * (1 - (u / 7.7) ** 2)
                if tipo == "Brilho" and nome in ("piscar", "apertar", "orgulhoso"):
                    altura = -2
                z = frente(x, y) + altura
            v.co = pos(x, y, z)
    faciais.append((tipo, formas_ativas))

# Um esqueleto com a mesma orientação local em todos os ossos.
arm = bpy.data.armatures.new("kairo")
rig = objetos.new("kairo | Areia que escapa", arm)
cena.collection.objects.link(rig)
selecionar([rig])
rig.show_in_front = True
arm.display_type = "STICK"
bpy.ops.object.mode_set(mode="EDIT")


def osso(nome, x, y, d=0, pai="Corpo", comprimento=12):
    b = arm.edit_bones.new(nome)
    b.head = pos(x, y, d)
    b.tail = pos(x, y - comprimento, d)
    if pai:
        b.parent = arm.edit_bones[pai]


osso("Raiz", 0, 227, 0, None, 16)
osso("Corpo", 0, 227, 0, "Raiz", 107)
osso("Rosto", 0, 119, 0, "Corpo", 60)
osso("Pilha", 0, 189)
osso("Fluxo", 0, 119)
for i in range(7):
    osso(f"G{i}", 0, 143 + 2.3 * i, 0, "Corpo", 2)
for s, l in [(-1, "E"), (1, "D")]:
    osso("Ombro." + l, s * 38, 85, 0, "Corpo", 24)
    osso("Cotovelo." + l, s * 57, 110, 2, "Ombro." + l, 23)
    osso("Mao." + l, s * 64, 136, 6, "Cotovelo." + l, 9)
    osso("Pe." + l, s * 26, 213, 0, "Corpo", 12)
bpy.ops.object.mode_set(mode="OBJECT")
ossos = rig.pose.bones
for b in ossos:
    b.rotation_mode = "XYZ"

for obj in malhas():
    tipo = obj.name.split()[0]
    l = obj.name[-1]
    if tipo == "Braço":
        ombro = obj.vertex_groups.new(name="Ombro." + l)
        cotovelo = obj.vertex_groups.new(name="Cotovelo." + l)
        for v in obj.data.vertices:
            x, y, _ = unidades(v.co)
            a = limitar(0.5 + ((abs(x) - 57) * 0.46 + (y - 110) * 0.89) / 18)
            w = a * a * (3 - 2 * a)
            ombro.add([v.index], 1 - w, "REPLACE")
            cotovelo.add([v.index], w, "REPLACE")
    else:
        alvo = {
            "Pé": "Pe." + l,
            "Mão": "Mao." + l,
            "Polegar": "Mao." + l,
            "Areia": "Pilha",
            "Fio": "Fluxo",
            "Grão": "G" + l,
            "Olho": "Rosto",
            "Brilho": "Rosto",
            "Boca": "Rosto",
            "Sobrancelha": "Rosto",
        }.get(tipo, "Corpo")
        grupo = obj.vertex_groups.new(name=alvo)
        grupo.add(list(range(len(obj.data.vertices))), 1, "REPLACE")
    mod = obj.modifiers.new("Esqueleto", "ARMATURE")
    mod.object = rig


def canal(nome, campo, valor):
    b = ossos[nome]
    setattr(b, campo, valor)
    b.keyframe_insert(data_path=campo, frame=quadro, group=nome)


def girar(nome, angulo):
    canal(nome, "rotation_euler", (0, 0, radians(angulo)))


def rosto(v):
    pesos = {k: max(0, v.get("exp_" + k, 0)) for k in formas}
    baixo = limitar((v["olharY"] - 1) / 4) * pesos["surpreso"]
    aperta = limitar((v["sup"] - 0.2) / 0.45) * pesos["preocupado"]
    for tipo, chaves in faciais:
        p = pesos.copy()
        p["preocupado"] -= aperta
        p["apertar"] = aperta
        if tipo in ("Olho", "Brilho"):
            p["surpreso"] -= baixo
            p["olhar baixo"] = baixo
            fecha = limitar(v["piscar"])
            p = {k: a * (1 - fecha) for k, a in p.items()}
            p["piscar"] = fecha
        soma = max(1, sum(p.values()))
        for chave in chaves:
            chave.value = p[chave.name] / soma
            chave.keyframe_insert(data_path="value", frame=quadro)


for quadro, v in enumerate(dados["poses"]):
    t = quadro / cena.render.fps
    h = 1 + v["estica"]
    canal("Raiz", "location", (0, v["pulo"] / 200, 0))
    canal("Corpo", "scale", (1 / sqrt(h), h, 1 / sqrt(h)))
    salto = t >= 12.12
    volta = (v["giro"] * pi / 2 if salto else 0) + (2 * pi if t >= 12.42 else 0)
    canal("Raiz", "rotation_euler", (0, volta, 0))
    canal("Rosto", "rotation_euler", (0, 0 if salto else radians(62 * v["giro"]), 0))
    for s, l in [(-1, "E"), (1, "D")]:
        a = v["b" + l.lower()]
        dobra = v["db" + l.lower()]
        # No aceno, abrir o cotovelo mantém a mão afastada da tampa.
        aceno = limitar((-dobra - 25) / 30)
        girar("Ombro." + l, s * ((60 - a) * 0.94 - 10 * aceno))
        girar("Cotovelo." + l, s * ((10 - dobra) * 0.88 - 3 * aceno))
        girar("Mao." + l, s * limitar((dobra - 25) / 75) * -14)
    rosto(v)
    p = v["pilha"]
    canal("Pilha", "scale", (0.55 + 0.45 * p, p, 0.55 + 0.45 * p))
    largura = 1 + (v["fluxo"] - 1) * 0.66 + 0.13 * (1 - abs(2 * (t % 1) - 1))
    fim = 189 - 31 * p
    comprimento = fim - 119
    canal(
        "Fluxo",
        "scale",
        (largura, comprimento * (0.59 + 0.068 * largura) / 22, largura),
    )
    for i in range(7):
        fase = (i / 7 + 2 * t + max(0, min(8, t) - 2.5) * 1.5) % 1
        y = 119 + comprimento * (0.54 + 0.46 * fase)
        fator = limitar(min(fase, 1 - fase) * 8) * sqrt(largura)
        canal(
            "G" + str(i),
            "location",
            (((i % 3) - 1) * (largura - 1) / 200, (143 + 2.3 * i - y) / 200, 0),
        )
        canal("G" + str(i), "scale", (max(0.04, fator),) * 3)

for acao in bpy.data.actions:
    for fc in acao.fcurves:
        for k in fc.keyframe_points:
            k.interpolation = "LINEAR"
for t, n in [
    (0, "Contente"),
    (0.35, "Espreguiçar"),
    (2.5, "Fluxo"),
    (3, "Susto"),
    (4, "Queda"),
    (5, "Preocupação"),
    (7, "Ideia"),
    (8, "Encaixes"),
    (11, "Orgulho"),
    (12, "Pulo e giro"),
    (13.6, "Aceno"),
]:
    cena.timeline_markers.new(n, frame=round(t * cena.render.fps))

cena.frame_set(0)
selecionar([rig, *malhas()])
# Material de exibição portátil para o vidro. O .blend guarda o original.
vidro = objetos["Bulbo inferior"]
real = vidro.data.materials[0]
simples = bpy.data.materials.new("Vidro rosa")
simples.use_nodes = True
bsdf = simples.node_tree.nodes.get("Principled BSDF")
bsdf.inputs["Base Color"].default_value = (0.871, 0.254, 0.347, 1)
bsdf.inputs["Alpha"].default_value = 0.24
bsdf.inputs["Roughness"].default_value = 0.18
simples.surface_render_method = "BLENDED"
simples.use_backface_culling = True
vidro.data.materials[0] = simples
bpy.ops.export_scene.gltf(
    filepath=str(prefixo.with_suffix(".glb").resolve()),
    export_format="GLB",
    use_selection=True,
    export_animation_mode="SCENE",
    export_frame_range=True,
    export_anim_scene_split_object=False,
    export_force_sampling=True,
    export_morph_normal=True,
)
vidro.data.materials[0] = real
# No Blender todos os objetos acompanham o esqueleto também no modo Objeto.
for obj in malhas():
    obj.parent = rig
selecionar([rig])
cena.camera.location = (0, -3, 0.65)
cena.camera.rotation_euler = (pi / 2, 0, 0)
cena.camera.data.ortho_scale = 1.5
cena.frame_end -= 1
cena.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(prefixo.with_suffix(".blend").resolve()))
