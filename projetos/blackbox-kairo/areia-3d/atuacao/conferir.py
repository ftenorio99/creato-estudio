"""Teste local do rig salvo. Rode no Blender com o arquivo animado ou o neutro."""

from math import isfinite

import bpy
from mathutils import Matrix

s = bpy.context.scene
rig = next(o for o in s.objects if o.type == "ARMATURE")
assert len(rig.data.bones) == 26
assert (s.frame_start, s.frame_end, s.render.fps) == (0, 449, 30)
assert s.render.engine == "BLENDER_EEVEE"
for l in ("D", "E"):
    ik = rig.pose.bones["Cotovelo." + l].constraints["Alcance da mão"]
    assert ik.target == rig and ik.use_stretch is False and ik.chain_count == 2
    assert ik.subtarget == "Pulso." + l and ik.pole_subtarget == "Guia." + l
    assert rig.pose.bones[ik.subtarget].custom_shape is not None
for obj in s.objects:
    if obj.type == "MESH":
        assert any(m.type == "ARMATURE" and m.object == rig for m in obj.modifiers)
        assert all(
            abs(sum(g.weight for g in v.groups) - 1) < 1e-5 for v in obj.data.vertices
        )
acoes = [a for a in bpy.data.actions if a.asset_data]
assert len(acoes) == 5
if not rig.animation_data or not rig.animation_data.action:
    assert all(b.matrix_basis == Matrix.Identity(4) for b in rig.pose.bones)
    assert all(not k.animation_data for k in bpy.data.shape_keys)
    rig.animation_data_create()
    for a in acoes:
        rig.animation_data.action = a
        rig.animation_data.action_slot = a.slots[0]
        assert a.frame_range[0] == 0 and a.frame_range[1] > 0
        for f in range(int(a.frame_range[1]) + 1):
            s.frame_set(f)
            assert all(isfinite(v) for b in rig.pose.bones for v in b.head)
        print(a.name, a.frame_range[:])
else:
    for f in range(450):
        s.frame_set(f)
        for l in ("D", "E"):
            p = rig.pose.bones
            assert (p["Cotovelo." + l].tail - p["Mao." + l].head).length < 1e-5
            if not (96 < f < 109 or 364 < f < 382):
                assert abs(p["Pe." + l].head.z) < 1e-5
    print("450 quadros verificados")
