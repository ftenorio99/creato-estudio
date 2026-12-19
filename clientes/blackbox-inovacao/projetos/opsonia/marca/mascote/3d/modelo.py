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
        shader.inputs['Base Color'].default_value=(.545,.715,.965,1)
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
        v.co.z-=.038
for n in ['Alca','Borda']:
    for face in D.objects[n].data.polygons:
        face.use_smooth=True
s.camera.data.type="ORTHO"
s.camera.data.ortho_scale=1.32
s.camera.location=(0,-3,.47)
s.camera.rotation_euler=(math.pi/2,0,0)
s.render.resolution_x=860
s.render.resolution_y=860
s.render.resolution_percentage=100
s.render.film_transparent=True
s.render.filepath='//quadros/ops-####'
s.eevee.shadow_pool_size='64'
s.eevee.shadow_resolution_scale=.65
s.world.node_tree.nodes['Background'].inputs[0].default_value=(.24,.27,.35,1)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.4
for nm,loc,pot in [('Stage_Key',(-1.5,-2.2,2.4),143),('Stage_Fill',(1.4,-1.6,1.4),53),('Stage_Rim',(1.2,.8,1.4),34)]:
    luz=D.objects[nm]
    luz.location=loc
    luz.rotation_euler=(Vector((0,0,.43))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    luz.data.energy=pot
    luz.data.color=(1,1,1)
    luz.data.size=1.45
s.frame_start=0
s.frame_end=59
s.frame_set(0)
boca=D.objects['Boca'].data.shape_keys
for key in list(boca.key_blocks)[1:]:
    nome="Boca "+key.name
    a[nome]=0.0
    a.id_properties_ui(nome).update(min=0.,max=1.)
    dr=key.driver_add('value').driver
    dr.type='AVERAGE'
    var=dr.variables.new()
    var.type='SINGLE_PROP'
    var.targets[0].id=a
    var.targets[0].data_path='["'+nome+'"]'
# Itens opcionais, presos ao corpo no espaço local da cesta.
def material(nome,cor):
    mat=D.materials.new(nome)
    mat.diffuse_color=(*cor,1)
    mat.use_nodes=True
    pr=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    pr.inputs['Base Color'].default_value=(*cor,1)
    pr.inputs['Roughness'].default_value=.46
    return mat
papel=material('Compras | Papel',(.895,.913,.939))
detalhe=material('Compras | Cinza',(.315,.35,.39))
def adicionar(nome,pts,faces,mat,grupo):
    dados=D.meshes.new(nome)
    dados.from_pydata(pts,[],faces)
    obj=D.objects.new(nome,dados)
    s.collection.objects.link(obj)
    obj.parent=grupo
    dados.materials.append(mat)
    return obj
def volume(nome,p,raios,mat,grupo,angulo=0):
    verts=[]
    faces=[]
    for i in range(17):
        lat=math.pi*(i/16-.5)
        for j in range(24):
            lon=j*math.pi/12
            verts.append((raios[0]*math.cos(lat)*math.cos(lon),raios[1]*math.cos(lat)*math.sin(lon),raios[2]*math.sin(lat)))
            if i:
                k=(i-1)*24+j
                m=(i-1)*24+(j+1)%24
                faces.append((k,m,m+24,k+24))
    obj=adicionar(nome,verts,faces,mat,grupo)
    obj.location=p
    obj.rotation_euler.y=angulo
    for pol in obj.data.polygons:
        pol.use_smooth=True
    return obj
def cubo(nome,p,x,y,z,mat,g):
    pts=[(p[0]+i*x,p[1]+j*y,p[2]+k*z) for k in [-1,1] for j in [-1,1] for i in [-1,1]]
    obj=adicionar(nome,pts,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(2,6,7,3),(0,4,6,2)],mat,g)
    bevel=obj.modifiers.new('Cantos','BEVEL')
    bevel.width=.004
    bevel.segments=3
    return obj
def grupo(nome,p):
    obj=D.objects.new(nome,None)
    s.collection.objects.link(obj)
    obj.empty_display_size=.045
    obj.parent=a
    obj.parent_type='BONE'
    obj.parent_bone='Corpo'
    obj.rotation_euler.x=-math.pi/2
    obj.location=(p[0],p[2]-.5,-p[1])
    a[nome]=0.
    a.id_properties_ui(nome).update(min=0.,max=1.)
    for idx in range(3):
        dr=obj.driver_add('scale',idx).driver
        dr.type='AVERAGE'
        var=dr.variables.new()
        var.type='SINGLE_PROP'
        var.targets[0].id=a
        var.targets[0].data_path='["'+nome+'"]'
    return obj
leite=grupo('Leite',(-.17,-.048,.436))
cubo('Caixa',(0,0,.104),.062,.056,.105,papel,leite)
cubo('Faixa',(0,0,.144),.063,.057,.025,detalhe,leite)
adicionar('Dobra',[(-.062,-.056,.208),(.062,-.056,.208),(.062,.056,.208),(-.062,.056,.208),(0,-.056,.258),(0,.056,.258)],[(0,1,4),(3,5,2),(1,2,5,4),(0,4,5,3)],papel,leite)
maca=grupo('Maçã',(-.005,-.068,.54))
for x in [-.029,.029]:
    volume('Maçã',(x,0,0),(.07,.076,.083),papel,maca)
volume('Folha',(.018,0,.096),(.019,.012,.052),detalhe,maca,.88)
pao=grupo('Pão',(.121,-.038,.48))
volume('Pão',(.044,0,.108),(.073,.068,.174),papel,pao,.34)
for j in range(3):
    volume('Corte',(.044+.016*j,-.063,.11+.041*j),(.034,.006,.007),detalhe,pao,.52)

def alvos(b,v):
    b.location=b.bone.matrix_local.to_3x3().inverted()@Vector(v)
def gesto(lado,x,y,z):
    b=bones['Pulso.'+lado]
    sinal=1 if lado=='D' else -1
    alvo=Vector((sinal*x,y,z))
    alvos(b,alvo-b.bone.head_local)
def resetar():
    for item in ["Leite","Maçã","Pão"]:
        a[item]=0.0
    for b in bones:
        b.matrix_basis.identity()
    for k in list(boca.key_blocks)[1:]:
        a["Boca "+k.name]=0.
rostos=[
 ('Neutro',1,0,0,0,0),('Curioso',1.08,14,.012,.007,0),('Surpreso',1.22,10,.030,.018,0),
 ('Contente',.72,6,.007,.013,0),('Orgulhoso',.31,-11,.004,.016,0),('Preocupado',.96,22,.004,-.014,.045),
 ('Cansado',.36,8,-.01,-.038,.07),('Dormindo',.085,1,-.014,-.026,-.06),
 ('Atento',.91,4,.011,.006,-.03),('Aliviado',.14,8,.004,.006,.025)]
def rosto(i):
    nome,h,ang,dy,lev,giro=rostos[i]
    for lado,sign in [('E',-1),('D',1)]:
        olho=bones['Olho.'+lado]
        olho.scale=(min(1.11,max(1,h)),h,1)
        alvos(olho,(.006 if i==1 else 0,0,-.013 if i in (6,8) else 0))
        sob=bones['Sobrancelha.'+lado]
        sob.rotation_euler.z=-sign*math.radians(ang)
        alvos(sob,(0,0,dy+(.011*sign if i==1 else 0)))
    bones['Alca'].rotation_euler.z=giro
    alvos(bones['Alca'],(0,0,lev))
    chave=['','Curioso','Surpreso','Contente','Contente','Preocupado','Preocupado','Dormindo','Curioso','Contente'][i]
    if chave:
        a['Boca '+chave]=.54 if i in (4,6,9) else 1.
def pose(i):
    resetar()
    for item in ["Leite","Maçã","Pão"]:
        a[item]=float(i==6)
    rosto([0,4,3,3,1,8,4,3,2,3][i])
    for lado in ['D','E']:
        if i in [1,6,7]:
            gesto(lado,.38,-.075,.246)
        elif i in [2,8]:
            gesto(lado,.505,-.042,.52)
        elif i==3 and lado=='D':
            gesto(lado,.494,-.04,.51)
        elif i==4 and lado=='D':
            gesto(lado,.57,-.026,.393)
        elif i==5:
            gesto(lado,.314,-.201,.348)
    h={7:.83,8:1.14}.get(i,1.)
    bones['Corpo'].scale=(h**-.5,h,h**-.5)
    if i==8:
        alvos(bones['Raiz'],(0,0,.085))
    if i==9:
        alvos(bones['Pe.E'],(0,-.075,.042))
        alvos(bones['Pe.D'],(0,.065,0))
        gesto('D',.445,-.092,.221)
        gesto('E',.436,.085,.21)
def chave(f):
    for item in ["Leite","Maçã","Pão"]:
        a.keyframe_insert('["'+item+'"]',frame=f)
    for b in bones:
        if not b.name.startswith(('Braco','Antebraco')):
            for prop in ['location','rotation_euler','scale']:
                b.keyframe_insert(prop,frame=f)
    for k in list(boca.key_blocks)[1:]:
        a.keyframe_insert('["Boca '+k.name+'"]',frame=f)
def guardar(nome):
    act=a.animation_data.action
    act.name='opsonia | '+nome
    act.slots[0].name_display=a.name
    act.use_fake_user=True
    act.asset_mark()
    a.animation_data_clear()
for i in range(10):
    resetar()
    rosto(i)
    chave(0)
    guardar('Rosto · '+rostos[i][0])
gestos=['Repouso','Cintura','Comemorar','Acenar','Apontar','Segurar','Com compras','Comprimir','Pular','Andar']
for i in range(10):
    if i==9:
        for j in range(0,31,2):
            resetar()
            rosto(3)
            fase=j*math.pi/15
            alvos(bones['Raiz'],(0,0,.016*abs(math.sin(fase))))
            bones['Corpo'].rotation_euler.z=.045*math.sin(fase)
            bones['Alca'].rotation_euler.z=.065*math.sin(fase-.7)
            for l,sg in [('E',1),('D',-1)]:
                k=sg*math.sin(fase)
                alvos(bones['Pe.'+l],(0,.08*sg*math.cos(fase),.059*max(k,0)-.016*abs(k)))
                gesto(l,.439,-.086*k,.213+.029*abs(k))
            chave(j)
    elif i==8:
        for j,k in [(0,0),(7,7),(13,8),(18,8),(24,7),(31,0)]:
            pose(k)
            chave(j)
    elif i==3:
        for j,x,z in [(0,.427,.179),(8,.49,.51),(13,.535,.48),(19,.465,.54),(25,.535,.48),(31,.48,.52),(41,.427,.179)]:
            pose(i)
            gesto('D',x,-.022,z)
            chave(j)
    else:
        pose(i)
        chave(0)
    guardar(gestos[i])
resetar()
s.frame_set(0)
a.show_in_front=True
for b in bones:
    if b.name.startswith(('Braco.','Antebraco.')):
        b.bone.hide_select=True
    if b.name.startswith(('Guia.','Pulso.')):
        raio=.03 if b.name.startswith('Guia.') else .047
        me=D.meshes.new('Círculo '+b.name)
        me.from_pydata([(raio*math.cos(i*math.pi/16),raio*math.sin(i*math.pi/16),0) for i in range(32)],[(i,(i+1)%32) for i in range(32)],[])
        b.custom_shape=D.objects.new('Controle '+b.name,me)
        b.use_custom_shape_bone_size=False
        b.custom_shape_wire_width=3
