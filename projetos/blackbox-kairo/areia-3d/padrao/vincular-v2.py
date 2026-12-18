import bpy, sys
from pathlib import Path
s=bpy.context.scene
rig=next(o for o in s.objects if o.type=="ARMATURE")
for act in bpy.data.actions:
    if act.name.startswith("kairo |"):
        act.slots[0].name_display=rig.name
rig["kairo_padrao"]="v2"
destino=Path(sys.argv[-1]).resolve()
if destino.exists():
    raise FileExistsError(destino)
bpy.ops.wm.save_as_mainfile(filepath=str(destino),compress=True)
