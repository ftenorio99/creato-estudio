s = C.scene
a = D.objects['opsonia | Controles']
mao = D.objects['Mao.D']
caixa = D.objects['Leite']
borda = D.objects['Borda']
pulso = a.pose.bones['Pulso.D']

def suave(t):
    return t * t * (3 - 2 * t)

def peso(inicio, fim, i):
    return suave(max(0, min(1, (i - inicio) / (fim - inicio))))

def curva(pontos, i):
    for (f0, v0), (f1, v1) in zip(pontos, pontos[1:]):
        if f0 <= i <= f1:
            return Vector(v0).lerp(Vector(v1), suave((i - f0) / (f1 - f0)))
    return Vector(pontos[-1][1])
dados = []
for i in range(76, 308):
    s.frame_set(i)
    ref = borda.matrix_world.copy()
    inv = ref.inverted()
    base = inv @ caixa.matrix_world.translation
    palmo = inv @ mao.matrix_world.translation
    alvo = base.copy()
    if 89 <= i <= 253:
        ajuste = peso(89, 99, i)
        alvo.y = min(base.y, base.y * (1 - ajuste) - 0.286 * ajuste)
    if 251 <= i <= 285:
        # Eleva a base acima da borda antes de deslocar a caixa sobre a abertura.
        zona = curva([
            (251, (0.235, -0.286, 0.270)),
            (257, (0.235, -0.286, 0.381)),
            (261, (0.222, -0.280, 0.476)),
            (264, (0.215, -0.255, 0.543)),
            (267, (0.195, -0.167, 0.550)),
            (271, (0.158, -0.066, 0.545)),
            (274, (0.115, -0.066, 0.514)),
            (279, (0.080, -0.066, 0.338)),
            (283, (0.075, -0.066, 0.262)),
            (287, (0.075, -0.066, 0.253)),
            (307, (0.075, -0.066, 0.253)),
        ], i)
        alvo = alvo.lerp(zona, peso(251, 255, i))
    desloc = alvo - base
    if 251 <= i <= 271:
        pegada = Vector((0.016, 0.089, 0.018)).lerp(Vector((0.075, -0.018, 0.03)), peso(267, 271, i))
        desloc = desloc.lerp(alvo + pegada - palmo, peso(251, 260, i))
    if i > 271:
        desloc = Vector((0, -0.047, 0.035)) * (1 - peso(272, 284, i))
    pose = pulso.matrix.copy()
    pose.translation += a.matrix_world.inverted().to_3x3() @ (ref.to_3x3() @ desloc)
    controle = a.convert_space(pose_bone=pulso, matrix=pose, from_space='POSE', to_space='LOCAL').translation.copy()
    dados.append((i, ref @ alvo, controle))
for i, alvo, controle in dados:
    caixa.location = alvo
    caixa.keyframe_insert('location', frame=i)
    if i >= 279:
        caixa.scale = (1, 1, 1)
        caixa.keyframe_insert('scale', frame=i)
    pulso.location = controle
    pulso.keyframe_insert('location', frame=i)
# Abre o interior do painel escuro que, na cena original, é uma peça sólida.
nucleo = D.objects['Nucleo']
malha = D.meshes.new('Volume interno da cesta')
cantos = [(x, y, z) for z in (0.227, 0.62) for y in (-0.145, 0.145) for x in (-0.3, 0.3)]
malha.from_pydata(cantos, [], [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)])
recorte = D.objects.new('Recorte interno da cesta', malha)
s.collection.objects.link(recorte)
s.frame_set(76)
recorte.parent = nucleo
recorte.matrix_parent_inverse = Matrix.Identity(4)
recorte.hide_render = True
recorte.display_type = 'WIRE'
abertura = nucleo.modifiers.new('Interior aberto para a caixa de leite', 'BOOLEAN')
abertura.operation = 'DIFFERENCE'
abertura.object = recorte
s.frame_set(76)
