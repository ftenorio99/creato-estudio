"""Mede o relevo e o movimento radial sem contar o fio ou os saltos."""

import sys

import numpy as np


def medir(arquivo):
    with np.load(arquivo) as cache:
        p = cache["pos"][::8].copy()
        diametro = 2 * np.mean(cache["r"])
    print(arquivo)
    for inicio, fim in [(8, 77), (150, 240), (260, 343), (401, 449)]:
        angulos, quedas, alcance = [], [], []
        for i in range(inicio, fim - 6):
            x, y, z = p[i].T
            d = np.hypot(x, y)
            # Altura da superfície em anéis, divididos em 12 setores.
            setor = ((np.arctan2(y, x) + np.pi) * 6 / np.pi).astype(int) % 12
            anel = (d / 5).astype(int)
            monte = (z < -9) & (anel >= 1) & (anel < 6)
            topo = np.full((6, 12), -68.0)
            np.maximum.at(topo, (anel[monte], setor[monte]), z[monte])
            perfil = np.median(topo[1:], axis=1)
            angulos.append(np.degrees(np.arctan((perfil[0] - perfil[-1]) / 20)))
            # Mesmos grãos da camada exposta, seis quadros depois.
            ids = np.flatnonzero(monte)
            ids = ids[z[ids] >= topo[anel[ids], setor[ids]] - diametro]
            a, b, c = p[i + 6, ids].T
            dr = np.hypot(a, b) - d[ids]
            descida = (dr > diametro) & (z[ids] - c > diametro / 2)
            quedas.append(descida.sum())
            alcance.extend(dr[descida] / diametro)
        print(
            inicio, fim, "inclinação mediana (graus)", round(np.median(angulos), 1),
            "descidas por janela", round(np.mean(quedas), 1),
            "avanço mediano em diâmetros", round(np.median(alcance), 1) if alcance else 0,
        )


for caminho in sys.argv[1:]:
    medir(caminho)
