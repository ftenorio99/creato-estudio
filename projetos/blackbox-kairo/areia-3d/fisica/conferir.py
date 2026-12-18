"""Verificação da física gravada, sem depender de render ou GPU."""

import sys
from pathlib import Path

import bpy
import numpy as np

s = bpy.context.scene
obj = bpy.data.objects["Grãos físicos"]
sk = obj.data.shape_keys
assert not sk.use_relative
assert len(sk.key_blocks) == 451
assert len(obj.data.vertices) == 2400 * 6
assert (s.frame_start, s.frame_end, s.render.fps) == (0, 449, 30)
assert obj["gravidade"] == 9.81 and obj["subpassos"] == 12
assert obj["contatos"] > 0
cache = np.load(Path(sys.argv[-1]))
r, p, contatos = (cache[k] for k in ("r", "pos", "contatos"))
assert np.isfinite(p).all() and np.isfinite(r).all()
assert contatos.min() > 0
assert contatos.sum() == obj["contatos"]
assert np.max(np.abs(p[..., 2]) + r) < 69
# Conferir o perfil externo real do bulbo em cada quadro.
u = np.linspace(0, 1, 1001)
v = 1 - u
h = 120 - (51 * v**3 + 291 * u * v**2 + 318 * u**2 * v + 120 * u**3)
raio = 56 - 51 * u**2 * (3 - 2 * u)
limite = np.interp(np.abs(p[..., 2]), h[::-1], raio[::-1])
dist = np.linalg.norm(p[..., :2], axis=2)
assert np.max((dist + r - limite)[r > 0]) < 0.1
# O efeito do salto deve ser visível em relação à superfície, mesmo que
# o observador acompanhe a ampulheta com a câmera.
altura = p[:, :790, 2].mean(axis=1) - cache["poses"][::12, 12]
for a, b, c in ((96, 110, 130), (364, 385, 405)):
    assert altura[a:b].max() > 3
    assert altura[c] < altura[a:b].max() / 2
    print(
        "Salto",
        a,
        "elevação média máxima",
        round(float(altura[a:b].max()), 2),
        "depois de assentar",
        round(float(altura[c]), 2),
    )
centro = p[364:383, :790, :2].mean(axis=1)
assert np.ptp(centro[:, 0]) > 10
buf = np.empty(2400 * 6 * 3, dtype=np.float32)
for i in range(450):
    s.frame_set(i)
    assert abs(sk.eval_time - 10 * i) < 0.01
    sk.key_blocks[i].data.foreach_get("co", buf)
    previsto = buf.reshape(2400, 6, 3).mean(axis=1) * 200
    previsto[:, 2] -= 107
    assert np.max(np.abs(previsto - p[i])) < 0.001
print("450 poses conferidas. Contatos registrados", int(contatos.sum()))
