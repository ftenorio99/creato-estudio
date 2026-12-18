"""Duplica o esqueleto sem os quadros de atuação, preservando as chaves de forma."""
from pathlib import Path
import sys
import bpy

origem, destino = map(Path, sys.argv[1:])
if destino.exists():
    raise FileExistsError(destino)
bpy.ops.wm.open_mainfile(filepath=str(origem.resolve()))
cena = bpy.context.scene
rig = next(o for o in cena.objects if o.type == 'ARMATURE')
rig.animation_data_clear()
for b in rig.pose.bones:
    b.matrix_basis.identity()
for obj in cena.objects:
    if obj.type != 'MESH' or obj.data.shape_keys is None:
        continue
    chaves = obj.data.shape_keys
    chaves.animation_data_clear()
    for k in chaves.key_blocks:
        k.value = 0
for a in list(bpy.data.actions):
    if not a.users:
        bpy.data.actions.remove(a)
cena.timeline_markers.clear()
cena.frame_set(0)
cena.render.filepath = '//previa-neutro/'
rig.name = 'kairo | Pose neutra'
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        area.spaces.active.overlay.show_overlays = True
        area.spaces.active.overlay.show_floor = False
        area.spaces.active.overlay.show_axis_x = False
        area.spaces.active.overlay.show_axis_y = False
bpy.ops.object.mode_set(mode='POSE')
bpy.ops.pose.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(destino.resolve()))
