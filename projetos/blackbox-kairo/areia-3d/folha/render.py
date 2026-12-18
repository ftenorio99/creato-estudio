"""Vistas do modelo padrão e poses da atuação original, sem alterar os rigs."""
import math
import sys
from pathlib import Path
import bpy
from mathutils import Vector

out = Path(sys.argv[-1]).resolve()
out.mkdir(exist_ok=True)
s = bpy.context.scene
rig = next(o for o in s.objects if o.type == "ARMATURE")
cam = s.camera
s.render.film_transparent = True
s.render.image_settings.file_format = "PNG"
s.render.image_settings.color_mode = "RGBA"
s.render.resolution_percentage = 100
s.render.resolution_x = 840
s.render.resolution_y = 960
s.eevee.taa_render_samples = 12
s.render.image_settings.compression = 20

def foto(nome, angulo=0, altura=0, escala=1.50, centro=.535):
    arquivo = out / (nome + ".png")
    if arquivo.exists():
        raise FileExistsError(arquivo)
    a, h = map(math.radians, [angulo, altura])
    cam.data.ortho_scale = escala
    cam.location = Vector((0,0,centro)) + 3 * Vector((math.sin(a)*math.cos(h), -math.cos(a)*math.cos(h), math.sin(h)))
    cam.rotation_euler = (math.pi/2-h, 0, a)
    s.render.filepath = str(arquivo)
    bpy.ops.render.render(write_still=True)

if rig.get("kairo_padrao"):
    s.frame_set(0)
    for i in range(8):
        foto(f"a{i}", i * 45)
    foto("a8", altura=90)
    foto("a9", altura=-90)
    expressoes = [
        {}, {"curioso":1}, {"surpreso":1}, {"contente":1},
        {"orgulhoso":1}, {"preocupado":1},
        {"preocupado":.45,"piscar":.52,"olhar baixo":.6},
        {"piscar":1,"curioso":.50}, {"apertar":1}, {"olhar baixo":1}
    ]
    for i, valores in enumerate(expressoes):
        for k in set().union(*expressoes):
            s[k] = float(valores.get(k,0))
        s.update_tag()
        s.frame_set(0)
        foto(f"e{i}", escala=1.38)
    s["olhar baixo"] = 0.
    s["contente"] = .55
    s.update_tag()
    ad = rig.animation_data_create()
    ad.action = bpy.data.actions["kairo | Andar"]
    ad.action_slot = ad.action.slots[0]
    s.frame_set(8)
    foto("p5", -36)
else:
    for i, quadro in [(0,0),(1,351),(2,31),(3,435),(4,230),(6,364),(7,100),(8,369),(9,385)]:
        s.frame_set(quadro)
        foto(f"p{i}", escala=1.75, centro=.72)
