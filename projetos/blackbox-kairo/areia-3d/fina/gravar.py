"""Grava as trajetórias finas no Blender a partir da V5."""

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
anterior = bpy.data.objects["Areia integral"]
material_antigo = next(
    no
    for no in anterior.modifiers["Grãos"].node_group.nodes
    if no.type == "SET_MATERIAL"
)
m = material_antigo.inputs["Material"].default_value
bpy.data.objects.remove(anterior, do_unlink=True)
n = len(raio)
assert n == 18000
mesh = bpy.data.meshes.new("Areia fina")
# Duas amostras por trajetória, com pequeno deslocamento de sentidos opostos.
# No gargalo e no fio, usar também as seis posições intermediárias da exposição.
rng = np.random.default_rng(401)
delta = rng.normal(size=(n, 3)).astype(np.float32)
delta *= 0.46 * raio[:, None] / np.linalg.norm(delta, axis=1)[:, None]
jato = 420


def pontos(i):
    k = 8 * i
    a = pos[max(0, k - 2)]
    b = pos[min(len(pos) - 1, k + 2)]
    centros = pos[k]
    candidatos = np.flatnonzero(
        (centros[:, 2] < 4)
        & (centros[:, 2] > -66)
        & (np.sum(centros[:, :2] ** 2, axis=1) < 12**2)
    )
    ordem = candidatos[np.argsort((b - a)[candidatos, 2])[:jato]]
    # Completar as vagas com repetições de posições reais, invisíveis no interior do monte.
    if len(ordem) < jato:
        ordem = np.pad(
            ordem, (0, jato - len(ordem)), constant_values=np.argmin(centros[:, 2])
        )
    tempos = np.clip(k + np.array([-4, -3, -1, 0, 1, 3]), 0, len(pos) - 1)
    trilha = pos[tempos[:, None], ordem[None, :]].reshape(-1, 3)
    saida = np.concatenate((a + delta, b - delta, trilha))
    saida[:, 2] += 107
    return saida / 200


mesh.from_pydata(pontos(0).tolist(), [], [])
obj = bpy.data.objects.new(mesh.name, mesh)
s.collection.objects.link(obj)
obj.parent = rig
obj.vertex_groups.new(name="Corpo").add(list(range(n * 2 + 6 * jato)), 1, "REPLACE")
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
    "value", np.concatenate((raio, raio, np.full(jato * 6, 0.66, np.float32))) / 200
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
g.inputs["Radius"].default_value = 0.63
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
