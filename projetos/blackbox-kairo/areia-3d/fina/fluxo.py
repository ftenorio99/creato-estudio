"""Mede o maior vão axial entre centros nas primeiras 16 unidades abaixo do gargalo."""

import sys

import numpy as np


def fluxo(arquivo):
    with np.load(arquivo) as dados:
        r = dados["r"]
        p = dados["pos"][::8].copy()
    print(arquivo, len(r), "partículas, diâmetro médio", round(float(2 * r.mean()), 3))
    print(
        "Quantidade embaixo no início e no último quadro",
        (p[[0, 449], :, 2] < 0).sum(1),
    )
    resultado = []
    for a, b in [(0, 75), (148, 240), (403, 450)]:
        falhas = []
        for xyz in p[a:b]:
            z = xyz[:, 2]
            corte = z[(z < 0) & (z > -16)]
            falhas.append(np.diff(np.sort(np.r_[corte, -16, 0])).max())
        resultado.append(np.median(falhas))
        print(
            f"Quadros {a} a {b - 1}, mediana e P90",
            np.round(np.percentile(falhas, [50, 90]), 2),
        )
    return np.array(resultado), np.sum(r.astype(float) ** 3)


antes, vol_a = fluxo(sys.argv[1])
agora, vol_b = fluxo(sys.argv[2])
print("Redução percentual do vão mediano", np.round(100 * (1 - agora / antes), 1))
print("Variação percentual do volume", round(100 * (vol_b / vol_a - 1), 3))
