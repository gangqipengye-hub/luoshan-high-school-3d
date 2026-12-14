import os,sys,math,time,json
from pathlib import Path
sys.path.insert(0,'build/blender')
import bpy
from mathutils import Vector
out=Path('../罗山高中·新校区').resolve()
work=Path('build').resolve()
mode=sys.argv[1]
(out/'效果图').mkdir(exist_ok=True)
draft=mode=='draft'
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.name='罗山高中 · 新校区'
bpy.ops.import_scene.gltf(filepath=str(out/'罗山高中_教学楼.glb'),import_pack_images=True,import_shading='NORMALS',merge_vertices=False,loglevel=50)
print('import',len(S.objects),'objects',flush=True)
S.render.engine='CYCLES'
S.cycles.samples=7 if draft else 40
S.cycles.use_denoising=True; S.cycles.use_adaptive_sampling=True
S.cycles.adaptive_threshold=.05 if draft else .021
S.cycles.max_bounces=5;S.cycles.diffuse_bounces=3;S.cycles.glossy_bounces=2
S.cycles.transparent_max_bounces=20;S.cycles.sample_clamp_indirect=5
S.render.resolution_x=960 if draft else 2160;S.render.resolution_y=600 if draft else 1350
S.render.resolution_percentage=100
S.render.use_stamp_filename=False
S.render.use_stamp_date=False
S.render.image_settings.file_format='JPEG';S.render.image_settings.quality=96
S.render.image_settings.color_mode='RGB'
S.view_settings.view_transform='AgX'
S.view_settings.look='AgX - Medium High Contrast'
S.view_settings.exposure=.28
S.render.film_transparent=False
S.render.use_persistent_data=True
S.unit_settings.system='METRIC'
S.world=bpy.data.worlds.new('午后 · 云与天光')
def node(tr,k,x,y):
 n=tr.nodes.new(k);n.location=(x,y);return n
def skydome():
 w=S.world;w.use_nodes=True;tr=w.node_tree;tr.nodes.clear();link=tr.links.new
 final=node(tr,'ShaderNodeOutputWorld',930,0)
 b=node(tr,'ShaderNodeBackground',690,0)
 b.inputs[1].default_value=.83;link(b.outputs[0],final.inputs[0])
 coord=node(tr,'ShaderNodeTexCoord',-990,100)
 sp=node(tr,'ShaderNodeSeparateXYZ',-770,360);link(coord.outputs['Normal'],sp.inputs[0])
 ramp=node(tr,'ShaderNodeValToRGB',-455,390)
 ramp.color_ramp.elements[0].position=.015;ramp.color_ramp.elements[0].color=(1.32,1.53,1.71,1)
 ramp.color_ramp.elements[1].position=.8;ramp.color_ramp.elements[1].color=(.109,.427,1.029,1)
 ramp.color_ramp.elements.new(.32).color=(.194,.539,1.229,1)
 flip=node(tr,'ShaderNodeMath',-626,490);flip.operation='MULTIPLY';flip.inputs[1].default_value=-1
 link(sp.outputs[2],flip.inputs[0]);link(flip.outputs[0],ramp.inputs[0])
 noise=node(tr,'ShaderNodeTexNoise',-402,-80)
 noise.inputs['Scale'].default_value=4.2;noise.inputs['Detail'].default_value=6;noise.inputs['Roughness'].default_value=.62
 vm=node(tr,'ShaderNodeVectorMath',-750,-49);vm.operation='MULTIPLY';vm.inputs[1].default_value=(1.,1.,3.4)
 link(coord.outputs['Normal'],vm.inputs[0]);link(vm.outputs[0],noise.inputs['Vector'])
 curve=node(tr,'ShaderNodeValToRGB',-167,-117);curve.color_ramp.elements[0].position=.51;curve.color_ramp.elements[1].position=.69
 link(noise.outputs[0],curve.inputs[0])
 mix=node(tr,'ShaderNodeMixRGB',193,178)
 mix.inputs[2].default_value=(2.61,2.69,2.64,1)
 link(curve.outputs[0],mix.inputs[0]);link(ramp.outputs[0],mix.inputs[1]);link(mix.outputs[0],b.inputs[0])
skydome()
# group components and name viewpoints
def collect(name):
 co=bpy.data.collections.new(name);S.collection.children.link(co);return co
co={k:collect(k) for k in ['01  西侧教学楼','02  东侧教学楼','03  端部连廊','04  中庭绿化','05  四楼教室','06  树阵与环境','07  摄影机与太阳']}
c=list(co.values())
for o in list(S.objects):
 i=0 if o.name.startswith('西侧') else 1 if o.name.startswith('东侧') else 3 if o.name.startswith('中庭') else 4 if o.name.startswith('四楼') else 5 if o.name.startswith('环境') else 2
 for col in list(o.users_collection):col.objects.unlink(o)
 c[i].objects.link(o)
for col in list(S.collection.children):
 if col.name not in co and not col.all_objects:bpy.data.collections.remove(col)
def sun():
 ld=bpy.data.lights.new('夕照','SUN');ld.color=(1,.795,.552);ld.energy=7.6;ld.angle=math.radians(2.05)
 l=bpy.data.objects.new('夏日 · 斜阳',ld);c[-1].objects.link(l)
 l.location=(24,-10,27);l.rotation_euler=(-l.location).to_track_quat('-Z','Y').to_euler()
 return l
l=sun()
for x in [18.629,21.381,24.12]:
 for y in [-2.46,0,2.46]:
  ld=bpy.data.lights.new('荧光灯','AREA')
  ld.shape='RECTANGLE';ld.size=.197;ld.size_y=1.434;ld.energy=36
  ld.color=(.88,.956,1.0)
  o=bpy.data.objects.new('室内照明',ld);c[-1].objects.link(o);o.location=(x,-16.8+y,14.313)
for side in [-1,1]:
 for sy in [-1,1]:
  for f in range(4):
   ld=bpy.data.lights.new('梯厅吸顶灯','AREA');ld.shape='DISK';ld.size=.47
   ld.energy=47;ld.color=(1.,.963,.892)
   o=bpy.data.objects.new('梯厅照明',ld);c[-1].objects.link(o)
   o.location=(18.074*side,25.2*sy,3.314+3.8*f)
# studio ground beyond the model edge
bpy.ops.mesh.primitive_plane_add(size=2000,location=(0,0,-1.16))
ground=bpy.context.object;ground.name='沙盘底色'
for co2 in list(ground.users_collection):co2.objects.unlink(ground)
c[5].objects.link(ground)
groundmat=bpy.data.materials.new('底色');groundmat.diffuse_color=(.478,.56,.596,1)
ground.data.materials.append(groundmat)
for m in bpy.data.materials:
 if not m.node_tree:continue
 bs=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
 if not bs:continue
 if m.name in ('clear','paperGlass'):
  m.node_tree.nodes.clear()
  tr=m.node_tree
  t=node(tr,'ShaderNodeBsdfTransparent',0,0);op=node(tr,'ShaderNodeOutputMaterial',250,0)
  t.inputs[0].default_value=(.92,.968,1,1) if m.name=='clear' else (.79,.88,.91,1);tr.links.new(t.outputs[0],op.inputs[0])
 if m.name in ('distant','fronds'):
  # Small amount of transmitted skylight in the leaf silhouette.
  bs.inputs['Subsurface Weight'].default_value=0
  bs.inputs['Emission Strength'].default_value=.124
  if bs.inputs['Base Color'].links:m.node_tree.links.new(bs.inputs['Base Color'].links[0].from_socket,bs.inputs['Emission Color'])
 if m.name in ['skyglass','glass','warmglass']:
  bs.inputs['Coat Weight'].default_value=.43;bs.inputs['Coat Roughness'].default_value=.11
 if m.name=='tube':
  bs.inputs['Emission Strength'].default_value=3
 if m.name in ['lawn','foliage','oak','metal','studyWood']:
  tr=m.node_tree
  uv=node(tr,'ShaderNodeTexCoord',-1050,-560);no=node(tr,'ShaderNodeTexNoise',-787,-567)
  no.inputs['Scale'].default_value=30 if m.name not in ['foliage','lawn'] else 17
  no.inputs['Detail'].default_value=3.
  tr.links.new(uv.outputs['Object'],no.inputs[0])
  bump=node(tr,'ShaderNodeBump',-293,-512)
  bump.inputs['Strength'].default_value=.23;bump.inputs['Distance'].default_value=.01 if m.name not in ['lawn','foliage'] else .07
  tr.links.new(no.outputs[0],bump.inputs['Height']);tr.links.new(bump.outputs[0],bs.inputs['Normal'])
cams={}
data=json.load(open('views.json',encoding='utf-8-sig'))
for i,(k,cn,p,t,f) in enumerate(data):
 cam=bpy.data.cameras.new(cn)
 cam.lens=18/math.tan(math.radians(f*.5));cam.clip_start=.038;cam.clip_end=800
 obj=bpy.data.objects.new(f'{i+1:02d}  {cn}',cam);obj.location=p;obj.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();c[-1].objects.link(obj)
 cams[k]=obj
 marker=S.timeline_markers.new(cn,frame=1+30*i);marker.camera=obj
S.frame_end=len(data)*30;S.camera=cams['court']
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   area.spaces.active.region_3d.view_perspective='CAMERA'
   area.spaces.active.overlay.show_overlays=False
   area.spaces.active.shading.color_type='VERTEX'
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=cams['court']
for idx,view in enumerate(cams):
 l.location=(28,18,20) if view in ['hall','room','art','desk'] else (24,-10,27)
 l.rotation_euler=(-l.location).to_track_quat('-Z','Y').to_euler()
 S.view_settings.exposure=.28+dict(room=1.07,hall=.49,art=1.02,stairs=1.11,desk=.91).get(view,0.)
 for pos in [1+30*idx,30+30*idx]:
  l.keyframe_insert(data_path='rotation_euler',frame=pos)
  S.keyframe_insert(data_path='view_settings.exposure',frame=pos)
S.frame_set(1)
S.render.filepath='//中庭.jpg'
S.cycles.device='CPU'
if not draft:
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(out/'罗山高中_教学楼.blend'),compress=True)
 if mode=='save':sys.exit()
if 'CPU' not in sys.argv:
 pref=bpy.context.preferences.addons['cycles'].preferences
 pref.compute_device_type='OPTIX'
 pref.refresh_devices()
 for dev in pref.devices:dev.use=dev.type=='OPTIX'
 if any(dev.use for dev in pref.devices):S.cycles.device='GPU'
for id in sys.argv[2:]:
 if id=='CPU':continue
 n=list(cams.keys()).index(id)
 S.frame_set(1+30*n)
 l.location=(28,18,20) if id in ['hall','room','art','desk'] else (24,-10,27)
 l.rotation_euler=(-l.location).to_track_quat('-Z','Y').to_euler()
 S.camera=cams[id]
 S.view_settings.exposure=.28+dict(room=1.07,hall=.49,art=1.02,stairs=1.11,desk=.91).get(id,0.)
 S.render.filepath=str(work/(id+'.jpg')) if draft else str(out/'效果图'/(f'{n+1 if n<7 else n+5:02d}_'+data[n][1]+'.jpg'))
 print('Rendering',S.render.filepath,flush=True)
 bpy.ops.render.render(write_still=True)
 print('Finished',id,flush=True)

