"""Recalcula todas as trajetórias a partir do movimento e da vazão da V4."""

import ctypes as ct
import sys
from pathlib import Path

import numpy as np

entrada, lib, destino = (Path(v).resolve() for v in sys.argv[-3:])
if destino.exists():
    raise FileExistsError(destino)
# Do cache anterior, ler só a transformação do vidro e a indicação de vazão.
# As colunas 12 e 13 (níveis antigos) ficam sem uso no solver.
with np.load(entrada) as dados:
    poses = dados["poses"][::12]
if poses.shape != (451, 15) or not np.isfinite(poses).all():
    raise ValueError("É preciso o cache da V4 a 12 subpassos")
a = np.empty((7201, 15), np.float32)
for j in range(15):
    a[:, j] = np.interp(np.arange(7201) / 16, np.arange(451), poses[:, j])
p = np.zeros((3601, 18000, 3), np.float32)
r = np.zeros(18000, np.float32)
c = np.zeros(451, np.int32)
fn = ct.CDLL(str(lib)).simular
fn.argtypes = [ct.c_void_p] * 4
resultado = fn(*[v.ctypes.data for v in (a, p, r, c)])
if resultado:
    raise RuntimeError(f"Limite da grade excedido no passo {resultado - 1000}")
with destino.open("xb") as arquivo:
    np.savez(arquivo, pos=p, r=r, contatos=c, poses=a)
print("Grãos no bulbo inferior a cada segundo", (p[::240, :, 2] < 0).sum(1))
