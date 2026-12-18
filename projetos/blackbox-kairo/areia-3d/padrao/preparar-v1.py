import bpy,sys
from pathlib import Path
s = bpy.context.scene
rig = next(o for o in s.objects if o.type == "ARMATURE")
rig.name = "kairo | Controles IK"
rig["kairo_padrao"] = "v1"
s.name = "kairo | Modelo padrão"
s.frame_start, s.frame_end = 0, 89
s.timeline_markers.clear()
s.frame_set(0)
rig.animation_data_clear()
for b in rig.pose.bones:
    b.matrix_basis.identity()
for nome, valor, low, high in [("Vazão", 1., 1., 5.1), ("Acelerar areia", 0., 0., 1.)]:
    s[nome] = valor
    s.id_properties_ui(nome).update(min=low, max=high)
for o in s.objects:
    sk = getattr(o.data, "shape_keys", None)
    if not sk or o.name == "Areia fina":
        continue
    sk.animation_data_clear()
    for k in list(sk.key_blocks)[1:]:
        nome = k.name
        if nome not in s:
            s[nome] = 0.
            s.id_properties_ui(nome).update(min=0., max=1.)
        k.value = 0
        dr = k.driver_add("value").driver
        dr.type = "AVERAGE"
        v = dr.variables.new()
        v.type = "SINGLE_PROP"
        v.targets[0].id_type = "SCENE"
        v.targets[0].id = s
        v.targets[0].data_path = f'["{nome}"]'
s.render.filepath = "//render/kairo-####"
s.frame_set(0)
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        sp = area.spaces.active
        sp.overlay.show_overlays = True
        sp.overlay.show_floor = False
        sp.overlay.show_relationship_lines = False
        sp.overlay.show_extras = False
        sp.overlay.show_cursor = False
        sp.region_3d.view_perspective = "CAMERA"
        sp.shading.color_type = "MATERIAL"
    if area.type == "PROPERTIES":
        area.spaces.active.context = "SCENE"
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
bpy.ops.object.mode_set(mode="POSE")
bpy.ops.pose.select_all(action="DESELECT")
bpy.data.texts.load(str(Path(__file__).with_name("LEIAME.md")), internal=True)
