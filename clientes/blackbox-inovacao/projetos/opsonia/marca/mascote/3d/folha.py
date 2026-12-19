s=C.scene
a=D.objects["opsonia | Controles"]
s.frame_start=0
s.frame_end=29
cam=s.camera
cam.data.ortho_scale=1.35
s.render.filepath="//vistas/ops-####"
nomes=['Rosto · '+n for n in ['Neutro','Curioso','Surpreso','Contente','Orgulhoso','Preocupado','Cansado','Dormindo','Atento','Aliviado']]
nomes+=['Repouso','Cintura','Comemorar','Acenar','Apontar','Segurar','Com compras','Comprimir','Pular','Andar']
valores=[]
ad=a.animation_data_create()
for i,nome in enumerate(['Repouso']*10+nomes):
    ac=D.actions['opsonia | '+nome]
    ad.action=ac
    ad.action_slot=ac.slots[0]
    s.frame_set({'Acenar':19,'Pular':13,'Andar':8}.get(nome,0))
    valores.append(([(b.name,b.location.copy(),b.rotation_euler.copy(),b.scale.copy()) for b in a.pose.bones if not b.name.startswith(('Braco.','Antebraco.'))],[(k,a[k]) for k in a.keys() if k.startswith('Boca ') or k in ['Leite','Maçã','Pão']]))
a.animation_data_clear()
for i,(transformacoes,dados) in enumerate(valores):
    for nome,loc,rot,esc in transformacoes:
        b=a.pose.bones[nome]
        b.location=loc
        b.rotation_euler=rot
        b.scale=esc
        for prop in ['location','rotation_euler','scale']:
            b.keyframe_insert(prop,frame=i)
    for k,v in dados:
        a[k]=v
        a.keyframe_insert('["'+k+'"]',frame=i)
    az=math.pi/4*i if i<8 else (-.64 if i==29 else 0.)
    h={8:math.pi/2,9:-math.pi/2}.get(i,.105)
    centro=Vector((0,0,.47 if i!=28 else .62))
    cam.location=centro+3*Vector((math.sin(az)*math.cos(h),-math.cos(az)*math.cos(h),math.sin(h)))
    cam.rotation_euler=(math.pi/2-h,0,az)
    cam.keyframe_insert('location',frame=i)
    cam.keyframe_insert('rotation_euler',frame=i)
s.frame_set(0)
