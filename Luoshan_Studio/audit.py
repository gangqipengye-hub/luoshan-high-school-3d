import sys
from pathlib import Path
sys.path.insert(0,'build/blender')
import bpy
p=Path('../罗山高中·新校区').resolve()
bpy.ops.wm.open_mainfile(filepath=str(p/'罗山高中_教学楼.blend'),load_ui=False)
S=bpy.context.scene
cams=[o for o in S.objects if o.type=='CAMERA']
imgs=[o for o in bpy.data.images if o.source=='FILE' and o.type=='IMAGE']
print('cameras:',len(cams),'embedded:',sum(bool(o.packed_file) for o in imgs),'total:',len(imgs))
print('missing:',[o.name for o in imgs if not o.packed_file])
for k in range(9):
 S.frame_set(k*30+1)
 print(S.frame_current,S.camera.name,S.view_settings.exposure)
print('meshes',len(bpy.data.meshes),'triangles',sum(len(m.loop_triangles) for m in bpy.data.meshes))
assert len(cams)==9 and all(i.packed_file for i in imgs)

