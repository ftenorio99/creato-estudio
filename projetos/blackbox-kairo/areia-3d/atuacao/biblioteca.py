"""Executado no mesmo processo depois de atuar.py. Guarda as ações no arquivo Blender."""

import sys
from math import cos, pi, radians, sin
from pathlib import Path

import bpy

s = bpy.context.scene
armadura = next(o for o in s.objects if o.type == "ARMATURE")
postura = armadura.pose.bones
filme = armadura.animation_data.action
pasta = Path(sys.argv[sys.argv.index("--") + 1]).resolve()


def salvar(nome):
    arquivo = pasta / nome
    if arquivo.exists():
        raise FileExistsError(arquivo)
    bpy.ops.wm.save_as_mainfile(filepath=str(arquivo), compress=True)


def esfera(nome, raio):
    v = [(raio * cos(i * pi / 12), raio * sin(i * pi / 12), 0) for i in range(24)]
    dados = bpy.data.meshes.new(nome)
    dados.from_pydata(v, [(i, (i + 1) % 24) for i in range(24)], [])
    return bpy.data.objects.new(nome, dados)


# As formas de controle são guias do viewport e não aparecem no render.
circulo = esfera("Controle de pulso", 0.065)
guia = esfera("Controle de cotovelo", 0.031)
for l in ("E", "D"):
    for nome, forma in [("Pulso", circulo), ("Guia", guia)]:
        b = postura[nome + "." + l]
        b.custom_shape = forma
        b.use_custom_shape_bone_size = False
        b.custom_shape_wire_width = 3
for b in postura:
    if b.name.startswith(("G0", "G1", "G2", "G3", "G4", "G5", "G6", "Fluxo", "Pilha")):
        b.bone.hide = True
    if b.name.startswith(("Cotovelo", "Ombro", "Mao")):
        b.bone.hide_select = True


def canais(a):
    return a.layers[0].strips[0].channelbags[0].fcurves


def trecho(nome, ini, fim):
    # Mantém as curvas Bézier. Acrescenta limites avaliados antes de cortar o trecho.
    a = filme.copy()
    a.name = "kairo | " + nome
    a.use_fake_user = True
    a.asset_mark()
    for fc in canais(a):
        for limite in (ini, fim):
            fc.keyframe_points.insert(limite, fc.evaluate(limite))
        for k in reversed(list(fc.keyframe_points)):
            if k.co.x < ini or k.co.x > fim:
                fc.keyframe_points.remove(k, fast=True)
        for k in fc.keyframe_points:
            k.co_ui.x -= ini
        fc.update()
    a.use_frame_range = True
    a.frame_start = 0
    a.frame_end = fim - ini
    return a


for parametros in [
    ("Pular e girar", 359, 402),
    ("Acenar", 402, 450),
    ("Apontar", 204, 270),
    ("Comemorar", 0, 61),
]:
    trecho(*parametros)

# Ciclo de caminhada no lugar. Os pés alternam apoio, avanço e contato.
andar = trecho("Andar", 0, 30)
for fc in canais(andar):
    caminho = fc.data_path
    b = postura[caminho.split('"')[1]]
    eixo = fc.array_index
    valor = fc.evaluate(0)
    fc.keyframe_points.clear()
    lado = 1 if b.name.endswith(".D") else -1
    for quadro in range(0, 31, 2):
        fase = quadro * pi / 15
        avanco = sin(fase) * lado
        apoio = cos(fase) * lado
        passo = max(0, avanco)
        v = valor
        if b.name.startswith("Pe."):
            if caminho.endswith("location"):
                v = (0, 0.052 * passo, 0.068 * apoio)[eixo]
            elif caminho.endswith("rotation_euler"):
                v = (radians(15) * passo * apoio, 0, 0)[eixo]
            else:
                v = 1
        if b.name == "Corpo":
            if caminho.endswith("rotation_euler"):
                v = (0.035, 0, 0.065 * sin(fase))[eixo]
            else:
                h = 1 - 0.022 * cos(2 * fase)
                v = h if eixo == 1 else h**-0.5
        if b.name.startswith("Pulso.") and caminho.endswith("location"):
            v += (-0.01 * lado, 0.012 * (1 + avanco), -0.052 * apoio)[eixo]
        fc.keyframe_points.insert(quadro, v, options={"FAST"})
    fc.update()

# O arquivo do filme abre no início da atuação. A cópia de trabalho começa sem ação.
s.frame_set(0)
salvar("kairo-areia-rig-v2.blend")
armadura.animation_data_clear()
for b in postura:
    b.matrix_basis.identity()
for obj in s.objects:
    if obj.type == "MESH" and obj.data.shape_keys:
        sk = obj.data.shape_keys
        sk.animation_data_clear()
        for k in sk.key_blocks:
            k.value = 0
s.timeline_markers.clear()
armadura.name = "kairo | Controles IK"
s.frame_set(0)
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        espaco = area.spaces.active
        espaco.overlay.show_overlays = True
        espaco.overlay.show_floor = False
        espaco.overlay.show_axis_x = False
        espaco.overlay.show_axis_y = False
        espaco.overlay.show_relationship_lines = False
        espaco.overlay.show_extras = False
        espaco.overlay.show_cursor = False
        espaco.shading.light = "STUDIO"
bpy.ops.object.mode_set(mode="POSE")
bpy.ops.pose.select_all(action="DESELECT")
salvar("kairo-rig-neutro-v2.blend")
