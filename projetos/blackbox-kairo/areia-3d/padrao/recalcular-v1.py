"""Blender em segundo plano. Usar um arquivo de saída novo para cada cena."""
import ctypes as ct
from pathlib import Path
import sys
import bpy
import numpy as np
from mathutils import Vector

destino = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
if destino.exists() or destino.suffix != ".blend":
    raise ValueError("Informe um caminho .blend novo")
s = bpy.context.scene
rig = next(o for o in s.objects if o.type == "ARMATURE" and o.get("kairo_padrao"))
obj = s.objects["Areia fina"]
bone = rig.pose.bones["Corpo"]
rest = bone.bone.matrix_local.inverted()
origem = Vector((0, 0, 107 / 200))
inicio = s.frame_start
fim = s.frame_end
nq = fim - inicio + 1
if s.render.fps / s.render.fps_base != 30 or not 1 <= nq <= 900:
    raise ValueError("Use uma tomada de até 900 quadros a 30 fps")
poses = np.zeros((nq + 1, 15), np.float32)
for i, p in enumerate(poses):
    s.frame_set(inicio + i)
    mat = rig.matrix_world @ bone.matrix @ rest
    p[:3] = np.array(mat @ origem) * 200
    p[3:12] = np.array(mat.to_3x3()).T.ravel()
    p[12] = s["Acelerar areia"]
    p[14] = s["Vazão"]
if not np.isfinite(poses).all() or (np.linalg.norm(poses[:,3:12].reshape(-1,3),axis=1)<.1).any():
    raise ValueError("Transformação inválida no corpo")
a = np.empty((nq * 16 + 1, 15), np.float32)
for j in range(15):
    a[:, j] = np.interp(np.arange(len(a)) / 16, np.arange(nq + 1), poses[:, j])
pos = np.zeros((8 * nq + 1, 18000, 3), np.float32)
raio = np.zeros(18000, np.float32)
c = np.zeros(nq + 1, np.int32)
fn = ct.CDLL(str(Path(__file__).resolve().with_name("graos-v1.so"))).simular
fn.argtypes = [ct.c_void_p] * 4 + [ct.c_int]
if fn(*[v.ctypes.data for v in (a, pos, raio, c)], nq):
    raise RuntimeError("Trajetória fora dos limites da grade")
assert (c > 0).all() and np.isfinite(pos).all()
n = len(raio)
assert n == 18000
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


obj.shape_key_clear()
obj.data.vertices.foreach_set("co", pontos(0).ravel())
obj["contatos"] = int(c.sum())
for i in range(nq + 1):
    k = obj.shape_key_add(name=f"Física {i}", from_mix=False)
    k.interpolation = "KEY_LINEAR"
    if i:
        k.data.foreach_set("co", pontos(i).ravel())
sk = obj.data.shape_keys
sk.use_relative = False
for i in (0, nq):
    sk.eval_time = 10 * i
    sk.keyframe_insert(data_path="eval_time", frame=inicio + i)
for fc in sk.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
    for k in fc.keyframe_points:
        k.interpolation = "LINEAR"
s.frame_set(inicio)
print("Grãos abaixo do gargalo", (pos[[0,-9],:,2]<0).sum(axis=1))
bpy.ops.wm.save_as_mainfile(filepath=str(destino), compress=True)
