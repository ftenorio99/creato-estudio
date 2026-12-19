# Fragmento para o MCP do Blender em modo protegido. Carregue as variáveis
# objeto_movido, referencias, primeiro_quadro e ultimo_quadro antes deste trecho.
from mathutils.bvhtree import BVHTree

def arvore_da_malha(objeto, depsgraph):
    avaliado = objeto.evaluated_get(depsgraph)
    malha = avaliado.to_mesh()
    try:
        pontos = [avaliado.matrix_world @ vertice.co for vertice in malha.vertices]
        faces = [face.vertices[:] for face in malha.polygons]
        return BVHTree.FromPolygons(pontos, faces)
    finally:
        avaliado.to_mesh_clear()


def intervalos(quadros):
    faixas = []
    for quadro in quadros:
        if faixas and quadro == faixas[-1][1] + 1:
            faixas[-1][1] = quadro
        else:
            faixas.append([quadro, quadro])
    return ', '.join(str(a) if a == b else f'{a}–{b}' for a, b in faixas) or 'nenhum'


cena = C.scene
if not cena.frame_start <= primeiro_quadro <= ultimo_quadro <= cena.frame_end:
    raise ValueError('O intervalo de inspeção precisa estar dentro da cena.')
if not referencias or len(set(referencias)) != len(referencias) or objeto_movido in referencias:
    raise ValueError('Informe referências diferentes entre si e da peça em movimento.')

movido = cena.objects[objeto_movido]
alvos = [cena.objects[nome] for nome in referencias]
quadro_original = cena.frame_current
subquadro_original = cena.frame_subframe
intersecoes = {alvo.name: [] for alvo in alvos}
try:
    for quadro in range(primeiro_quadro, ultimo_quadro + 1):
        cena.frame_set(quadro)
        depsgraph = C.evaluated_depsgraph_get()
        arvore_movida = arvore_da_malha(movido, depsgraph)
        for alvo in alvos:
            if arvore_movida.overlap(arvore_da_malha(alvo, depsgraph)):
                intersecoes[alvo.name].append(quadro)
finally:
    cena.frame_set(quadro_original, subframe=subquadro_original)

print(f'{movido.name} | {primeiro_quadro}–{ultimo_quadro} | {ultimo_quadro - primeiro_quadro + 1} quadros')
for nome, quadros in intersecoes.items():
    print(f'{nome} | {len(quadros)} | {intervalos(quadros)}')
