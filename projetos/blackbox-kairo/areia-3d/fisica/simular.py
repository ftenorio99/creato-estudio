"""Simula os grãos soltos em coordenadas do mundo e grava as trajetórias no Blender."""

import ctypes as ct
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

lib, destino = (Path(v).resolve() for v in sys.argv[-2:])
if destino.exists() or destino.with_suffix(".npz").exists():
    raise FileExistsError(destino)
s = bpy.context.scene
rig = next(o for o in s.objects if o.type == "ARMATURE")
objetos = bpy.data.objects
objetos.remove(objetos["Cascata"], do_unlink=True)
n, sub = 2400, 12
poses = np.empty((450 * sub + 1, 15), np.float32)
bone = rig.pose.bones["Corpo"]
origem = Vector((0, 0, 107 / 200))
rest = bone.bone.matrix_local.inverted()


# Ler as alturas diretamente das duas superfícies animadas da V3.
def perfil(nome):
    sk = objetos[nome].data.shape_keys
    return np.array(
        [[k.data[j].co.z * 200 - 107 for j in (0, 640)] for k in sk.key_blocks]
    )


reserva = perfil("Reserva")
deposito = perfil("Depósito")
for i in range(451):
    s.frame_set(i)
    M = rig.matrix_world @ bone.matrix @ rest
    p = poses[i * sub]
    p[:3] = np.array(M @ origem) * 200
    p[3:12] = np.array(M.to_3x3()).T.ravel()

    def nivel(array, i=i):
        return np.interp(i, np.arange(len(array)) * 6, array)

    p[12] = nivel(reserva[:, 1])
    p[13] = 69 + nivel(deposito[:, 0])
    p[14] = np.clip(p[12] - nivel(reserva[:, 0]) - 3, 1, 5.1)
    if i:
        for j in range(1, sub):
            poses[(i - 1) * sub + j] = poses[(i - 1) * sub] * (1 - j / sub) + p * (
                j / sub
            )
pos = np.zeros((451, n, 3), np.float32)
r = np.zeros((451, n), np.float32)
contatos = np.zeros(451, np.int32)
sim = ct.CDLL(str(lib)).simular
sim.argtypes = [ct.c_void_p] * 4
print("Simulando", poses[::1080, 12:], flush=True)
resultado = sim(*[a.ctypes.data for a in (poses, pos, r, contatos)])
if resultado != 0:
    raise RuntimeError(f"Partícula fora da grade no passo {resultado - 1000}")
assert np.isfinite(pos).all() and contatos.min() > 0
print(
    "Contatos", contatos.sum(), "limites", pos.min((0, 1)), pos.max((0, 1)), flush=True
)
np.savez(destino.with_suffix(".npz"), pos=pos, r=r, contatos=contatos, poses=poses)
# Malha compacta. Cada partícula usa um octaedro com normais suavizadas.
vertices = np.vstack((np.eye(3), -np.eye(3))).astype(np.float32)
tri = np.array(
    [
        (0, 1, 2),
        (1, 3, 2),
        (3, 4, 2),
        (4, 0, 2),
        (1, 0, 5),
        (3, 1, 5),
        (4, 3, 5),
        (0, 4, 5),
    ]
)
faces = (tri[None, :, :] + 6 * np.arange(n)[:, None, None]).reshape(-1, 3)


def pontos(i):
    p = pos[i, :, None, :] + r[i, :, None, None] * vertices[None, :, :]
    p[:, :, 2] += 107
    return (p / 200).reshape(-1, 3)


mesh = bpy.data.meshes.new("Grãos físicos")
mesh.from_pydata(pontos(0).tolist(), [], faces.tolist())
mesh.polygons.foreach_set("use_smooth", np.ones(len(faces), bool))
obj = objetos.new(mesh.name, mesh)
s.collection.objects.link(obj)
obj.parent = rig
obj.data.materials.append(objetos["Reserva"].data.materials[0])
obj.vertex_groups.new(name="Corpo").add(list(range(n * 6)), 1, "REPLACE")
obj.modifiers.new("Esqueleto", "ARMATURE").object = rig
obj["gravidade"] = 9.81
obj["subpassos"] = sub
obj["contatos"] = int(contatos.sum())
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
s.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(destino), compress=True)
