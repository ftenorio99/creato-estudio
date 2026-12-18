"""Executar na cópia animada V2. Malhas animadas autocontidas em coordenadas do Corpo."""

import sys
from pathlib import Path

import bpy
import numpy as np

cena = bpy.context.scene
objetos = bpy.data.objects
rig = next(o for o in cena.objects if o.type == "ARMATURE")
for o in list(cena.objects):
    if o.name.startswith(("Fio de", "Areia ", "Grão ")):
        objetos.remove(o, do_unlink=True)
objetos["Bulbo superior"].data.materials[0] = objetos["Bulbo inferior"].data.materials[
    0
]
m = bpy.data.materials["Vinho | areia"]
m.name = "Areia | framboesa"
nos = m.node_tree.nodes
ligar = m.node_tree.links.new
ruido = next(n for n in nos if n.type == "TEX_NOISE")
ligar(nos.new("ShaderNodeTexCoord").outputs["Object"], ruido.inputs["Vector"])
ruido.inputs["Scale"].default_value = 210
ruido.inputs["Detail"].default_value = 1.6
rampa = nos.new("ShaderNodeValToRGB")
for e, p, cor in zip(
    rampa.color_ramp.elements,
    [0.31, 0.69],
    [(0.36, 0.016, 0.045, 1), (1, 0.33, 0.39, 1)],
):
    e.position = p
    e.color = cor
bs = nos["Principled BSDF"]
ligar(ruido.outputs["Fac"], rampa.inputs[0])
bs.inputs["Roughness"].default_value = 0.83
ligar(rampa.outputs[0], bs.inputs["Emission Color"])
bs.inputs["Emission Strength"].default_value = 0.87
bs.inputs["Base Color"].default_value = (0.13, 0.02, 0.033, 1)
m.diffuse_color = (0.81, 0.12, 0.21, 1)

# Parede interna da ampulheta. Perfil Bézier do modelo em unidades de desenho.
u = np.linspace(0, 1, 501)
y = 51 * (1 - u) ** 3 + 291 * u * (1 - u) ** 2 + 318 * u**2 * (1 - u) + 120 * u**3
r = 56 - 51 * u * u * (3 - 2 * u) - 1.2


def parede(h):
    return np.interp(120 - h, y, r)


# Integrar secções para conservar o volume que cruza o gargalo.
h = np.linspace(0, 69, 1201)
superior = np.cumsum(parede(h) ** 2) * (h[1] - h[0])
alturas = np.linspace(0, 64, 501)


def monte(z, altura):
    return np.minimum(parede(69 - z), np.maximum(0, (altura - z) / 0.58))


inferior = np.array([np.sum(monte(h, a) ** 2) * h[1] for a in alturas])
f = np.arange(451)


def trans(a, b):
    x = np.clip((f / 30 - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


fluxo = 1 + 2.7 * trans(2.5, 2.85) + 1.4 * trans(5, 5.4)
for inicio in (8, 9.5, 10, 10.5, 11):
    fluxo -= 0.82 * trans(inicio, inicio + 0.3)
q = np.cumsum(fluxo)
q = (q - q[0]) / (q[-1] - q[0])
v0, v1 = np.interp([62, 23], h, superior)
cima = np.interp(v0 - (v0 - v1) * q, superior, h)
baixo = np.interp(
    np.interp(15, alturas, inferior) + (v0 - v1) * np.interp(f - 5, f, q),
    inferior,
    alturas,
)
print("Níveis", cima[::90], baixo[::90], flush=True)


def animar(nome, faces, gerar, passo):
    mesh = bpy.data.meshes.new(nome)
    mesh.from_pydata(gerar(0).tolist(), [], faces)
    obj = bpy.data.objects.new(nome, mesh)
    cena.collection.objects.link(obj)
    obj.parent = rig
    obj.data.materials.append(m)
    mesh.polygons.foreach_set("use_smooth", np.ones(len(faces), dtype=bool))
    obj.vertex_groups.new(name="Corpo").add(
        list(range(len(mesh.vertices))), 1, "REPLACE"
    )
    obj.modifiers.new("Esqueleto", "ARMATURE").object = rig
    obj.shape_key_add(name="Início")
    sk = mesh.shape_keys
    sk.use_relative = False
    for i in range(passo, 451, passo):
        k = obj.shape_key_add(name=f"Tempo {i}", from_mix=False)
        k.interpolation = "KEY_LINEAR"
        k.data.foreach_set("co", np.asarray(gerar(i), dtype=np.float32).ravel())
    for i in (0, 450):
        sk.eval_time = i * 10 / passo
        sk.keyframe_insert(data_path="eval_time", frame=i)
    for fc in sk.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
        for k in fc.keyframe_points:
            k.interpolation = "LINEAR"


n = 64
theta = np.arange(n) * 2 * np.pi / n


def superficie(topo, i):
    if topo:
        z = np.linspace(cima[i], 0, 41)
        raio = parede(z)
        # Depressão ao redor do eixo de escoamento.
        z = np.r_[cima[i] - np.linspace(1, 0.05, 10) ** 3 * (3 + fluxo[i]), z]
        raio = np.r_[np.linspace(0.01, raio[0] * 0.91, 10), raio]
        z = np.r_[z, -2, -2]
        raio = np.r_[raio, 2.25, 0.01]
    else:
        a = baixo[i]
        z = np.linspace(a, 0, 52)
        raio = np.maximum(0.02, monte(z, a))
        z = np.r_[z, 0] - 69
        raio = np.r_[raio, 0.01]
    jitter = 0.12 * np.sin(theta * 9 + z[:, None] * 0.55) + 0.08 * np.cos(
        theta * 17 - z[:, None]
    )
    R = raio[:, None] * (1 + jitter / 50)
    return (
        np.stack(
            [R * np.cos(theta), R * np.sin(theta), 107 + z[:, None] + jitter], axis=-1
        ).reshape(-1, 3)
        / 200
    )


faces = [
    (a, a + n, b + n, b)
    for j in range(52)
    for k in range(n)
    for a, b in [(j * n + k, j * n + (k + 1) % n)]
]
for topo, nome in [(True, "Reserva"), (False, "Depósito")]:
    animar(nome, faces, lambda i, topo=topo: superficie(topo, i), 6)

# Grãos individuais. Queda acelerada, pequeno rebote, depois rolagem na encosta.
rng = np.random.default_rng(401)
N = 290
fase = (np.arange(N) + rng.random(N)) / N
angulo = rng.random(N) * np.pi * 2
dirx, diry = np.cos(angulo), np.sin(angulo)
dist = rng.random(N) ** 0.5
tamanho = rng.uniform(0.38, 0.83, N)
ativo = rng.random(N)
espalhar = rng.uniform(3, 22, N)
salto = rng.uniform(0.4, 4.3, N)
vert = np.vstack([np.eye(3), -np.eye(3)])
tri = [
    (0, 1, 2),
    (1, 3, 2),
    (3, 4, 2),
    (4, 0, 2),
    (1, 0, 5),
    (3, 1, 5),
    (4, 3, 5),
    (0, 4, 5),
]
faces = [tuple(6 * j + k for k in face) for j in range(N) for face in tri]
tempo = np.cumsum(0.048 + 0.011 * fluxo)


def graos(i):
    fase_i = (fase + tempo[i]) % 1
    t = np.minimum(fase_i / 0.65, 1)
    u = np.maximum((fase_i - 0.65) / 0.35, 0)
    densidade = 0.32 + 0.135 * fluxo[i]
    largura = 1.16 + 0.18 * fluxo[i]
    d = dist * (largura * (1 - 0.46 * t) + t * t * dist**7 * 2.3) + espalhar * u
    z = 1 - (70 - baixo[i]) * (0.31 * t + 0.69 * t * t)
    z += 4 * salto * u * (1 - u) - 0.58 * d * t**4
    tamanho_i = (
        tamanho * np.clip((densidade - ativo) * 20, 0, 1) * np.minimum(1, (1 - u) * 5)
    )
    coords = np.stack([d * dirx, d * diry, 107 + z], axis=1)
    delta = vert[None, :, :] * tamanho_i[:, None, None]
    delta[:, :, 2] *= 1 + 0.92 * t[:, None] * (u == 0)[:, None]
    return ((coords[:, None, :] + delta) / 200).reshape(-1, 3)


animar("Cascata", faces, graos, 1)
cena.frame_set(0)
destino = Path(sys.argv[-1]).resolve()
if destino.exists():
    raise FileExistsError(destino)
bpy.ops.wm.save_as_mainfile(filepath=str(destino), compress=True)
