"""Exporta a ação corrente para GLB sem os auxiliares de IK, que ficam no .blend."""

import sys
from pathlib import Path

import bpy

arquivo = Path(sys.argv[-1]).resolve()
if arquivo.exists():
    raise FileExistsError(arquivo)
s = bpy.context.scene
s.frame_end = 450
s.frame_set(0)
bpy.ops.object.select_all(action="DESELECT")
for o in s.objects:
    if o.type in ("ARMATURE", "MESH"):
        o.select_set(True)
    if o.type == "MESH":
        # Hierarquia plana para leitores de glTF. Mantém o modificador de armadura.
        o.parent = None
vidro = bpy.data.objects["Bulbo inferior"]
m = bpy.data.materials.new("Vidro rosado")
m.use_nodes = True
bsdf = m.node_tree.nodes.get("Principled BSDF")
bsdf.inputs["Base Color"].default_value = (0.871, 0.254, 0.347, 1)
bsdf.inputs["Alpha"].default_value = 0.24
bsdf.inputs["Roughness"].default_value = 0.18
m.surface_render_method = "BLENDED"
m.use_backface_culling = True
vidro.data.materials[0] = m
bpy.ops.export_scene.gltf(
    filepath=str(arquivo),
    export_format="GLB",
    use_selection=True,
    export_animation_mode="SCENE",
    export_frame_range=True,
    export_anim_scene_split_object=False,
    export_force_sampling=True,
    export_def_bones=True,
    export_morph_normal=True,
)
