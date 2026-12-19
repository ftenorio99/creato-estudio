s = C.scene
rig = D.objects['opsonia | Controles']
leite = D.objects['Leite']
mao = D.objects['Mao.D']
pulso = rig.pose.bones['Pulso.D']
braco = rig.pose.bones['Braco.D']
antebraco = rig.pose.bones['Antebraco.D']

def peso(inicio, fim, quadro):
    t = min(1, max(0, (quadro - inicio) / (fim - inicio)))
    return t * t * (3 - 2 * t)

def limitar(x, a, b):
    return min(b, max(a, x))
# Amostra a tomada antes de alterar as curvas de animação do punho.
originais = []
for quadro in range(95, 294):
    s.frame_set(quadro)
    palma = mao.matrix_world.translation.copy()
    q = leite.matrix_world.inverted() @ palma
    z = limitar(q.z, 0.017, 0.17)
    x = limitar(q.x, -0.045, 0.049)
    # Durante o levantamento, a palma passa para a lateral externa da caixa.
    lado = peso(239, 249, quadro)
    apoio_traseiro = Vector((x, 0.091, z))
    apoio_lateral = Vector((0.091, limitar(q.y, -0.04, 0.047), z))
    alvo_local = apoio_traseiro.lerp(apoio_lateral, lado)
    # Contorna o canto da caixa mantendo o centro da palma a um raio da superfície.
    centro = Vector((limitar(alvo_local.x, -0.055, 0.055), limitar(alvo_local.y, -0.055, 0.055), z))
    normal = alvo_local - centro
    if normal.length > 0.0001:
        alvo_local = centro + normal.normalized() * 0.0335
    alvo = leite.matrix_world @ alvo_local
    mistura = peso(96, 104, quadro) * (1 - peso(271, 277, quadro))
    alvo = palma.lerp(alvo, mistura)
    # Retira a mão pelo alto e só desce quando ela está fora da borda.
    if 272 <= quadro <= 293:
        ref = D.objects['Borda'].matrix_world
        inicio = Vector((0.237, -0.072, 0.585))
        fora = Vector((0.385, -0.34, 0.602))
        retirada = ref @ inicio.lerp(fora, peso(272, 279, quadro))
        alvo = retirada.lerp(palma, peso(280, 293, quadro))
        mistura = 1 - peso(281, 293, quadro)
    pose = pulso.matrix.copy()
    pose.translation = rig.matrix_world.inverted() @ alvo
    local = rig.convert_space(pose_bone=pulso, matrix=pose, from_space='POSE', to_space='LOCAL')
    originais.append((quadro, local.translation.copy(), mistura))
for quadro, alvo, mistura in originais:
    pulso.location = alvo
    pulso.keyframe_insert('location', frame=quadro)
    # Permite alcance extra só no trecho de preensão e soltura.
    for osso in (braco, antebraco):
        osso.ik_stretch = mistura
        osso.keyframe_insert('ik_stretch', frame=quadro)
s.frame_set(76)
