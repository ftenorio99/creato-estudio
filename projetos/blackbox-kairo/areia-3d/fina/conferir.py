"""Verificar o miolo dos dois bulbos, limites do vidro e gravação no Blender."""

import sys

import bpy
import numpy as np

cache = np.load(sys.argv[-1])
p, r = cache["pos"], cache["r"]
assert p.shape == (3601, 18000, 3)
assert (r > 0).all() and r.shape == (18000,)
assert np.isfinite(p).all() and (cache["contatos"] > 0).all()
s = bpy.context.scene
obj = s.objects["Areia fina"]
assert not any(
    nome in s.objects
    for nome in ("Areia integral", "Reserva", "Depósito", "Cascata", "Grãos físicos")
)
assert obj["partículas"] == len(r) and obj["subpassos"] == 16
assert obj["contatos"] == cache["contatos"].sum()
assert len(obj.data.vertices) == 2 * len(r) + 6 * 420
assert (s.frame_start, s.frame_end, s.render.fps) == (0, 449, 30)
# Limite externo do vidro e das tampas, incluindo o raio de cada pacote.
u = np.linspace(0, 1, 1001)
v = 1 - u
altura = 120 - (51 * v**3 + 291 * u * v**2 + 318 * u**2 * v + 120 * u**3)
perfil = 56 - 51 * u**2 * (3 - 2 * u)
for lote in np.array_split(p, 150):
    z = np.abs(lote[:, :, 2])
    assert (z + r <= 69).all()
    assert (
        np.linalg.norm(lote[:, :, :2], axis=2) + r
        <= np.interp(z, altura[::-1], perfil[::-1])
    ).all()
# Cada grupo interno é selecionado uma vez antes do impulso. Acompanhar os
# mesmos índices no restante do salto, em coordenadas relativas ao vidro.
quadros = p[::8]
for f in (92, 355):
    a = quadros[f]
    z = a[:, 2]
    dist = np.linalg.norm(a[:, :2], axis=1)
    for nome, grupo in [
        ("alto", (z > 15) & (z < z.max() - 7) & (dist < 18)),
        ("base", (z < -58) & (z > -66) & (dist < 25)),
    ]:
        assert grupo.sum() > 100
        deslocamentos = np.linalg.norm(quadros[f : f + 32, grupo] - a[grupo], axis=2)
        mediana = np.median(deslocamentos.max(axis=0))
        print(
            f,
            nome,
            grupo.sum(),
            "partículas internas, deslocamento máximo mediano",
            mediana,
        )
        assert mediana > 2 * r.max()
# As duas amostras principais têm a mesma identificação ao longo de todo o filme.
sk = obj.data.shape_keys
assert len(sk.key_blocks) == 451 and not sk.use_relative
buf = np.empty(len(obj.data.vertices) * 3, np.float32)
for i in range(450):
    sk.key_blocks[i].data.foreach_get("co", buf)
    observado = buf[: 2 * len(r) * 3].reshape(2, len(r), 3).mean(axis=0) * 200
    observado[:, 2] -= 107
    previsto = (p[max(0, i * 8 - 2)] + p[min(len(p) - 1, i * 8 + 2)]) / 2
    assert np.max(np.abs(previsto - observado)) < 0.001
for i in (0, 100, 373, 449):
    s.frame_set(i)
    assert abs(sk.eval_time - 10 * i) < 0.001
print("Bulbo inferior, início e fim", (quadros[[0, 449], :, 2] < 0).sum(axis=1))
print("450 quadros conferidos")
