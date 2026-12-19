s=C.scene
a=D.objects["opsonia | Controles"]
bones=a.pose.bones
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGBA'
s.render.image_settings.compression=12
s.eevee.taa_render_samples=8
s.view_settings.view_transform='Standard'
s.view_settings.exposure=-.42
s.render.fps=30
for n,rough in [('Claro',.34),('Ripa',.43),('Marinho',.28),('Vao',.65)]:
    mat=D.materials['Opsonia '+n]
    shader=next(k for k in mat.node_tree.nodes if k.type=='BSDF_PRINCIPLED')
    shader.inputs['Roughness'].default_value=rough
    shader.inputs['Specular IOR Level'].default_value=.28
    if n=='Claro':
        shader.inputs['Base Color'].default_value=(.60,.745,.965,1)
for item in ['Pe.E','Pe.D','Ripas']:
    o=D.objects[item]
    mod=o.modifiers['Cantos']
    mod.segments=6
    mod.width=.026 if item.startswith('Pe') else .009
    mod.harden_normals=True
    o.modifiers.new('Normais de superfície','WEIGHTED_NORMAL')
for l in ['E','D']:
    sinal=1 if l=='D' else -1
    mao=D.objects['Mao.'+l]
    mao.scale*=1.14
    polegar=mao.copy()
    polegar.name='Polegar.'+l
    s.collection.objects.link(polegar)
    polegar.parent_type='OBJECT'
    polegar.parent=mao
    polegar.matrix_parent_inverse=Matrix.Identity(4)
    polegar.location=(-.59*sinal,-.26,.5)
    polegar.rotation_euler=(0,0,0)
    polegar.scale=(.52,.60,.55)
    for n in ['Braco.','Antebraco.']:
        o=D.objects[n+l]
        for face in o.data.polygons:
            face.use_smooth=len(face.vertices)==4
for v in D.objects['Alca'].data.vertices:
    if v.co.z<.54:
        v.co.z-=.048
for n in ['Alca','Borda']:
    for face in D.objects[n].data.polygons:
        face.use_smooth=True
D.objects['Luz.Chave'].data.energy=188
D.objects['Luz.Preench'].data.energy=68
D.objects['Luz.Recorte'].data.energy=35
leite=D.objects['Leite']
for n in ['Leite','Leite.2','Leite.3']:
    ob=D.objects[n]
    mod=ob.modifiers.new('Dobra da embalagem','BEVEL')
    mod.width=.002
    mod.segments=3
    mod.harden_normals=True
    curva=D.curves.new('Volume','FONT')
    curva.body='1 L'
    curva.align_x='CENTER'
    curva.align_y='CENTER'
    curva.size=.026
    label=D.objects.new('Volume '+n,curva)
    s.collection.objects.link(label)
    label.parent=ob
    label.location=(0,-.0565,.060)
    label.rotation_euler.x=math.pi/2
    curva.materials.append(D.materials['Opsonia Marinho'])
    pts=[(0,-.056,.19),(-.015,-.056,.17)]
    for i in range(13):
        q=math.pi+i*math.pi/12
        pts.append((.016*math.cos(q),-.056,.168+.014*math.sin(q)))
    pts.append((.015,-.056,.17))
    mesh=D.meshes.new('Gota de leite')
    mesh.from_pydata(pts,[],[list(range(len(pts)))])
    marca=D.objects.new('Gota '+n,mesh)
    s.collection.objects.link(marca)
    marca.parent=ob
    mesh.materials.append(D.materials['Leite Detalhe'])
def mix(t):
    t=max(0,min(1,t))
    return t*t*(3-2*t)
dados=[]
for i in range(330):
    s.frame_set(i)
    mao=D.objects['Mao.D'].matrix_world.translation.copy()
    caixa=leite.matrix_world.translation.copy()
    lado=mix((i-84)/17)
    toque=mao+Vector((.080*math.cos(2.28*lado),-.084*math.sin(2.28*lado)-.018*lado,-.083))
    peso=mix((i-84)/5)*(1-mix((i-256)/12))
    dados.append((caixa.lerp(toque,peso),bones['Raiz'].location.x,bones['Corpo'].rotation_euler.z,bones['Alca'].rotation_euler.z))
# Oscilação amortecida da alça a partir da aceleração da cesta e da inclinação do corpo.
leite.constraints[0].mute=True
pos=0
vel=0
for i in range(330):
    caixa,x,incl,original=dados[i]
    ax=900*(dados[min(i+1,329)][1]-2*x+dados[max(0,i-1)][1]) if 0<i<329 else 0
    alvo=max(-.11,min(.11,.014*ax-.3*incl))
    for j in range(6):
        vel+=((alvo-pos)*169-12*vel)/180
        pos+=vel/180
    b=bones['Alca']
    b.rotation_euler.z=original*.40+pos*.58
    b.keyframe_insert('rotation_euler',index=2,frame=i)
    if 0<=i<=329:
        leite.location=caixa
        leite.keyframe_insert('location',frame=i)
s.frame_set(0)
s.render.resolution_percentage=100
s.eevee.taa_render_samples=5
s.eevee.shadow_pool_size="64"
s.eevee.shadow_resolution_scale=.65
D.objects['Luz.Preench'].data.use_shadow=False
D.objects['Luz.Recorte'].data.use_shadow=False
s.render.filepath='//quadros-v2/q####'
