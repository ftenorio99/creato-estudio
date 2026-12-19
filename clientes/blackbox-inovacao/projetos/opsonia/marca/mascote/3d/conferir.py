s=C.scene
a=D.objects['opsonia | Controles']
assert len(a.pose.bones)==19
assert len([act for act in D.actions if act.asset_data])==20
ad=a.animation_data_create()
for action in D.actions:
    ad.action=action
    assert ad.action_slot
    s.frame_set(0)
    if action.name.endswith('Com compras'):
        assert D.objects['Leite'].scale.x==1
    else:
        assert D.objects['Leite'].scale.x==0
    if action.name.endswith('Contente'):
        assert D.objects['Boca'].data.shape_keys.key_blocks['Contente'].value>.99
    if action.name.endswith('Pular'):
        s.frame_set(13)
        assert a.pose.bones['Raiz'].head.z>.06
print('20 ações verificadas')
