import bpy
s=bpy.context.scene
a=next(o for o in s.objects if o.type=="ARMATURE")
assert len(a.pose.bones)==26 and not (a.animation_data and a.animation_data.action)
assert len([k for k in bpy.data.actions if k.asset_data and k.name.startswith("kairo |")])==5
obj=s.objects["Areia fina"]
assert obj["partículas"]==18000 and len(obj.data.shape_keys.key_blocks)==91
print("externos",bpy.utils.blend_paths(absolute=True,packed=False))
for k in ("contente","curioso","preocupado","surpreso","orgulhoso","apertar","piscar","olhar baixo"):
    s[k]=1.
    s.update_tag()
    s.frame_set(1)
    assert s.objects["Olho E"].data.shape_keys.key_blocks[k].value>.99,k
    s[k]=0.
s["contente"]=1.
s.update_tag()
a.animation_data_create()
a.animation_data.action=bpy.data.actions["kairo | Pular e girar"]
assert a.animation_data.action_slot is not None
s.frame_set(13)
assert a.pose.bones["Raiz"].location.y > .25
s.frame_end=43
s.frame_set(0)
print("teste",s.objects["Boca"].data.shape_keys.key_blocks["contente"].value)
