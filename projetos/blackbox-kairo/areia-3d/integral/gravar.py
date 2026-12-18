"""Troca todas as malhas de areia da V4 pelas trajetórias do conjunto completo."""

import sys
from pathlib import Path

import bpy
import numpy as np

arquivo, destino = (Path(v).resolve() for v in sys.argv[-2:])
if destino.exists():
    raise FileExistsError(destino)
cache = np.load(arquivo)
pos, raio = cache["pos"], cache["r"]
s = bpy.context.scene
rig = next(o for o in s.objects if o.type == "ARMATURE")
m = bpy.data.objects["Reserva"].data.materials[0]
for nome in ("Grãos físicos", "Reserva", "Depósito"):
    bpy.data.objects.remove(bpy.data.objects[nome], do_unlink=True)
n = len(raio)
mesh = bpy.data.meshes.new("Areia integral")
# Um pacote físico corresponde a sete amostras visuais. A posição de cada uma
# vem de um subpasso da trajetória. Em repouso, formam um volume compacto.
rng = np.random.default_rng(71)
eixos, _ = np.linalg.qr(rng.normal(size=(n, 3, 3)))
delta = np.concatenate((eixos, -eixos, np.zeros((n, 1, 3))), axis=1)
delta = delta[np.arange(n)[:, None], rng.random((n, 7)).argsort(axis=1)]
delta = (delta * raio[:, None, None] * 0.66).astype(np.float32)


def pontos(i):
    amostras = pos[np.clip(i * 8 + np.arange(-3, 4), 0, len(pos) - 1)].transpose(
        1, 0, 2
    )
    return ((amostras + delta + np.array([0, 0, 107], np.float32)) / 200).reshape(-1, 3)


mesh.from_pydata(pontos(0).tolist(), [], [])
obj = bpy.data.objects.new(mesh.name, mesh)
s.collection.objects.link(obj)
obj.parent = rig
obj.vertex_groups.new(name="Corpo").add(list(range(n * 7)), 1, "REPLACE")
obj.modifiers.new("Esqueleto", "ARMATURE").object = rig
obj["gravidade"] = 9.81
obj["partículas"] = n
obj["subpassos"] = 16
obj["contatos"] = int(cache["contatos"].sum())
for i in range(451):
    k = obj.shape_key_add(name=f"Física {i}", from_mix=False)
    k.interpolation = "KEY_LINEAR"
    if i:
        k.data.foreach_set("co", pontos(i).ravel())
sk = mesh.shape_keys
sk.use_relative = False
for i in (0, 450):
    sk.eval_time = 10 * i
    sk.keyframe_insert(data_path="eval_time", frame=i)
for fc in sk.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
    for k in fc.keyframe_points:
        k.interpolation = "LINEAR"
mesh.attributes.new("raio", "FLOAT", "POINT").data.foreach_set(
    "value", np.repeat(raio, 7) / 200
)
grupo = bpy.data.node_groups.new("Grãos | instâncias", "GeometryNodeTree")
for tipo in ("INPUT", "OUTPUT"):
    grupo.interface.new_socket(
        name="Geometry", in_out=tipo, socket_type="NodeSocketGeometry"
    )


def no(tipo, x, y):
    node = grupo.nodes.new(tipo)
    node.location = (x, y)
    return node


a = no("NodeGroupInput", -420, 260)
z = no("NodeGroupOutput", 600, 240)
g = no("GeometryNodeMeshIcoSphere", -420, 10)
g.inputs["Subdivisions"].default_value = 1
g.inputs["Radius"].default_value = 0.526
material = no("GeometryNodeSetMaterial", -150, 0)
material.inputs["Material"].default_value = m
r = no("GeometryNodeInputNamedAttribute", -150, -220)
r.data_type = "FLOAT"
r.inputs["Name"].default_value = "raio"
inst = no("GeometryNodeInstanceOnPoints", 150, 240)
link = grupo.links.new
link(a.outputs[0], inst.inputs["Points"])
link(g.outputs[0], material.inputs[0])
link(material.outputs[0], inst.inputs["Instance"])
link(r.outputs[0], inst.inputs["Scale"])
real = no("GeometryNodeRealizeInstances", 360, 240)
link(inst.outputs[0], real.inputs[0])
link(real.outputs[0], z.inputs[0])
obj.modifiers.new("Grãos", "NODES").node_group = grupo
s.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(destino), compress=True)
