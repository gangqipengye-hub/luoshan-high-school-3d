"""Parametric architectural geometry. Local right-handed axes in metres. glTF is Y up."""
import math,struct,sys,os,json,time
from pathlib import Path
from collections import defaultdict
from array import array
import numpy as np
from math import sin,cos,pi,sqrt
sys.path.insert(0,'build/deps')
OUT=Path('../罗山高中·新校区')
DEST=OUT/'罗山高中_教学楼.glb'
def add(a,b):return (a[0]+b[0],a[1]+b[1],a[2]+b[2])
def sub(a,b):return (a[0]-b[0],a[1]-b[1],a[2]-b[2])
def mul(a,f):return (a[0]*f,a[1]*f,a[2]*f)
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def length(a):return sqrt(sum(x*x for x in a))
def norm(a):return mul(a,1/max(1e-9,length(a)))
def gl(p):return (p[0],p[2],-p[1])
def rgb(h):
 if isinstance(h,str):return tuple(int(h[i:i+2],16) for i in (0,2,4))
 return h
def tint(c,t):return tuple(max(0,min(255,round(x*t))) for x in rgb(c))
class Mesh:
 def __init__(self):
  self.pos=array('f');self.dir=array('f');self.uv=array('f')
  self.c=array('B');self.idx=array('I');self.off=array('f')
 def push(self,p,n,uv,c,off):
  self.pos.extend(gl(p)); self.dir.extend(gl(n));self.uv.extend(uv)
  self.c.extend(c);self.off.extend(gl(off))
 def arrays(self):
  self.p=np.frombuffer(self.pos,np.float32).reshape(-1,3)
  self.n=np.frombuffer(self.dir,np.float32).reshape(-1,3)
  self.i=np.frombuffer(self.idx,np.uint32).reshape(-1,3)
  self.color=np.frombuffer(self.c,np.uint8).reshape(-1,3)
  self.offset=np.frombuffer(self.off,np.float32).reshape(-1,3)
groups=defaultdict(lambda:defaultdict(Mesh))
materials={}; texscale={}; copies={}
relief={'walk':.43,'grid':.58,'stone':.65,'clay':.35,'stucco':.29,'roof':.45,'floor':.44}
def material(name,rough=.8,metal=0,texture=None,tile=1,glow=None,alpha=1,twosided=False):
 materials[name]=(rough,metal,texture,glow,alpha,twosided)
 texscale[name]=tile
def group(name,x=0,y=0,z=0,turn=0,mirror=False):
 global current,origin,ax,ay,flip
 current=groups[name];origin=(x,y,z)
 ax=(math.cos(turn)*(-1 if mirror else 1),math.sin(turn)*(-1 if mirror else 1),0)
 ay=(-math.sin(turn),math.cos(turn),0);flip=mirror
def xf(p):
 x,y,z=p;return (origin[0]+x*ax[0]+y*ay[0],origin[1]+x*ax[1]+y*ay[1],origin[2]+z)
def vec(p):return (p[0]*ax[0]+p[1]*ay[0],p[0]*ax[1]+p[1]*ay[1],p[2])
W=(255,255,255)
def poly(points,c,mat='paint',uv=None,ns=None):
 m=current[mat];k=len(m.pos)//3
 pts=[xf(p) for p in points];a,b,d=pts[0],pts[1],pts[-1]
 n=norm(cross(sub(b,a),sub(d,a)))
 if flip:n=mul(n,-1)
 if uv is None:
  t=texscale[mat]
  if abs(n[2])>.68:uv=[(p[0]/t,-p[1]/t) for p in pts]
  else:uv=[((p[1] if abs(n[0])>.62 else p[0])/t,-p[2]/t) for p in pts]
 cen=mul(add(a,pts[2]),.5) if len(pts)==4 else mul(add(a,add(b,d)),1/3)
 col=rgb(c);same=isinstance(col[0],int)
 for j,p in enumerate(pts):
  v=sub(cen,p);off=mul(v,min(.12,.035/max(length(v),.00001)))
  m.push(p,n if ns is None else vec(ns[j]),uv[j],col if same else col[j],off)
 if flip:
  m.idx.extend([k+2,k+1,k])
  if len(pts)==4:m.idx.extend([k+3,k+2,k])
 else:
  m.idx.extend([k,k+1,k+2])
  if len(pts)==4:m.idx.extend([k,k+2,k+3])
def grid(a,u,v,c,mat='paint',step=1.15):
 lu,lv=length(u),length(v)
 def dist(l):
  if l<.54 or not step:return [0,1]
  k=math.ceil(l/step)
  return [0,.108/l]+[i/k for i in range(1,k)]+[1-.108/l,1]
 us,vs=dist(lu),dist(lv)
 n=norm(cross(vec(u),vec(v)))
 if flip:n=mul(n,-1)
 m=current[mat];k=len(m.pos)//3;w=len(us)
 t=texscale[mat];col=rgb(c);start=xf(a);du,dv=vec(u),vec(v)
 for j,y in enumerate(vs):
  for i,x in enumerate(us):
   p=add(start,add(mul(du,x),mul(dv,y)))
   if abs(n[2])>.68:uv=(p[0]/t,-p[1]/t)
   else:uv=((p[1] if abs(n[0])>.62 else p[0])/t,-p[2]/t)
   off=add(mul(du,((x==0)-(x==1))*min(.1,.03/lu)),mul(dv,((y==0)-(y==1))*min(.1,.03/lv)))
   m.push(p,n,uv,col,off)
   if i*j:
    b=k+j*w+i
    m.idx.extend([b,b-w,b-w-1,b-1,b,b-w-1] if flip else [b-w-1,b-w,b,b-w-1,b,b-1])
def box(x,y,z,w,d,h,c,mat='paint',step=0,rot=0,omit=''):
 assert w>0 and d>0 and h>0,(x,y,z,w,d,h)
 u=(w*cos(rot),w*sin(rot),0);v=(-d*sin(rot),d*cos(rot),0);b=(0,0,h)
 o=sub((x,y,z),mul(add(u,add(v,b)),.5))
 for side,start,a,l in [('t',add(o,b),u,v),('b',o,v,u),('f',o,u,b),('r',add(o,u),v,b),('k',add(o,v),b,u),('l',o,b,v)]:
  if side in omit:continue
  if step and max(length(a),length(l))>.75:grid(start,a,l,c,mat,step)
  else:poly([start,add(start,a),add(add(start,a),l),add(start,l)],c,mat)
def panel(x,y,z,w,h,normal,mat,c=W):
 r=norm(cross((0,0,1),normal));u=mul(r,w*.5);v=(0,0,h*.5);p=(x,y,z)
 poly([sub(sub(p,u),v),sub(add(p,u),v),add(add(p,u),v),add(sub(p,u),v)],c,mat,[(0,1),(1,1),(1,0),(0,0)])
def tube(a,b,r,c,mat='metal',sides=8,caps=False,rb=None):
 axis=norm(sub(b,a));t=norm(cross(axis,(0,0,1) if abs(axis[2])<.91 else (1,0,0)));u=cross(axis,t)
 m=current[mat];k=len(m.pos)//3;col=rgb(c);f=rb if rb!=None else r
 for j in range(sides):
  q=2*pi*j/sides;v=add(mul(t,cos(q)),mul(u,sin(q)));n=vec(v)
  m.push(xf(add(a,mul(v,r))),n,(j/sides,0),col,(0,0,0))
  m.push(xf(add(b,mul(v,f))),n,(j/sides,1),col,(0,0,0))
  i=k+2*j;l=k+2*((j+1)%sides)
  m.idx.extend([i,i+1,l,l,i+1,l+1] if flip else [i,l,i+1,l,l+1,i+1])
 if caps:
  for j in range(1,sides-1):
   i=k+2*j
   m.idx.extend([k,i,i+2,k+1,i+3,i+1] if flip else [k,i+2,i,k+1,i+1,i+3])
def pole(x,y,z,r,h,c,mat='metal',sides=10,caps=True):
 tube((x,y,z-h/2),(x,y,z+h/2),r,c,mat,sides,caps)
def compile_meshes(ao):
 occ=[];faces=[];base=0
 for g in groups.values():
  for name,m in g.items():
   m.arrays()
   if name in ['clear','paperGlass','skyglass','light','text','foliage','fronds','distant','grass']:continue
   occ.append(m.p);faces.append(m.i+base);base+=len(m.p)
 if ao:
  from embreex import rtcore_scene
  from embreex.mesh_construction import TriangleMesh
  scene=rtcore_scene.EmbreeScene()
  inp=TriangleMesh(scene,np.vstack(occ),np.vstack(faces).astype(np.int32))
  print('AO • collision mesh',base,flush=True)
 rng=np.random.default_rng(1107)
 lut=np.clip(((np.arange(256)/255+.055)/1.055)**2.4,0,1).astype('f')
 for gn,g in groups.items():
  for name,m in g.items():
   lum=lut[m.color];m.outcolor=np.zeros((len(m.p),4),np.uint8);m.outcolor[:,3]=255
   if ao and name not in ['grass','fronds','distant','light','clear','paperGlass','skyglass','display','glow','tube','foliage']:
    samples=24 if name in ('paint','cement','wall','walk','grid','clay','lawn','stone','stucco','roof','mural') else 8
    if '课桌' in gn:samples=6
    for s in range(0,len(m.p),60000):
     sl=slice(s,s+60000);n=m.n[sl]
     a=np.ascontiguousarray(m.p[sl]+m.offset[sl]+n*.007)
     acc=np.zeros((len(n),1),'f')
     for j in range(samples):
      z=(j+.5)/samples*2-1;theta=j*2.399963
      v=(sqrt(1-z*z)*cos(theta),sqrt(1-z*z)*sin(theta),z)
      rays=n+np.array(v,dtype='f')+rng.uniform(-.12,.12,n.shape).astype('f')
      rays/=np.maximum(1e-7,np.linalg.norm(rays,axis=1,keepdims=True))
      dist=scene.run(a,rays,query="DISTANCE")
      acc+=(.68/(1+dist[:,None]*2.4)+.32/(1+dist[:,None]*.26))
     dark=np.minimum(.8,acc/samples)
     lum[sl]*=(1-dark*np.array([[.96,.93,.89]],'f'))
   m.outcolor[:,:3]=np.clip(lum*255+.5,0,255).astype('u1')
def tangent_frame(m):
 # Architectural maps use a world-aligned UV projection; retain its handedness.
 n=m.n
 u=np.zeros_like(n);v=np.zeros_like(n)
 u[:,0]=1;v[:,1]=-1
 x=(abs(n[:,0])>.62)&(abs(n[:,1])<=.68);h=abs(n[:,1])>.68
 u[x]=(0,0,-1);v[h]=(0,0,1)
 u=u-n*(n*u).sum(1)[:,None]
 u/=np.maximum(1e-8,np.linalg.norm(u,axis=1)[:,None])
 w=np.where((np.cross(n,u)*v).sum(1)<0,-1.,1.)
 return np.column_stack((u,w)).astype('f')
def write(ao=True):
 compile_meshes(ao)
 blob=bytearray()
 doc={'asset':{'version':'2.0','copyright':'2026 gangqipengye-hub | CC BY 4.0 | https://creativecommons.org/licenses/by/4.0/ | https://github.com/gangqipengye-hub/luoshan-high-school-3d','generator':'Luoshan Studio | Open courtyard reconstruction'},'scene':0,'scenes':[{'name':'罗山高中 · 新校区教学楼','nodes':[]}],
 'nodes':[],'meshes':[],'materials':[],'textures':[],'images':[],'bufferViews':[],'accessors':[],'buffers':[]}
 def put(lst,obj):doc[lst].append(obj);return len(doc[lst])-1
 def view(data):
  while len(blob)%4:blob.append(0)
  off=len(blob);blob.extend(data)
  return put('bufferViews',dict(buffer=0,byteOffset=off,byteLength=len(data)))
 def acc(v,kind,bounds=False,normalize=False):
  typ={'f':5126,'B':5121,'H':5123,'I':5125,'L':5125}[v.dtype.char]
  a=dict(bufferView=view(v.tobytes()),componentType=typ,count=len(v),type=kind)
  doc['bufferViews'][a['bufferView']]['target']=34963 if kind=='SCALAR' else 34962
  if bounds:a.update(min=v.min(0).tolist(),max=v.max(0).tolist())
  if normalize:a['normalized']=True
  return put('accessors',a)
 names={};textures={}
 def texture(tex):
  if tex not in textures:
   png=tex.endswith('.png')
   data=Path('build/'+tex+('' if png else '.jpg')).read_bytes()
   im=put('images',dict(mimeType='image/png' if png else 'image/jpeg',name=tex,bufferView=view(data)))
   textures[tex]=put('textures',dict(source=im))
  return dict(index=textures[tex])
 for gn,g in groups.items():
  ps=[]
  for k,m in g.items():
   if k not in names:
    rough,metal,tex,glow,alpha,dbl=materials[k]
    pbr=dict(baseColorFactor=[1,1,1,alpha],roughnessFactor=rough,metallicFactor=metal)
    mat=dict(name=k,pbrMetallicRoughness=pbr)
    if tex:
     pbr['baseColorTexture']=texture(tex)
     if tex.endswith('.png'):mat.update(alphaMode='MASK',alphaCutoff=.45)
     if k in relief:
      mat['normalTexture']=dict(**texture(tex+'_n'),scale=relief[k])
      pbr['metallicRoughnessTexture']=texture(tex+'_r')
      pbr['roughnessFactor']=1.
    if glow:mat.update(emissiveFactor=glow)
    if alpha<1:mat['alphaMode']='BLEND'
    if dbl:mat['doubleSided']=True
    names[k]=put('materials',mat)
   attrs={'POSITION':acc(m.p,'VEC3',True),'NORMAL':acc(m.n,'VEC3'),'COLOR_0':acc(m.outcolor,'VEC4',normalize=True)}
   if materials[k][2]:attrs['TEXCOORD_0']=acc(np.frombuffer(m.uv,'f').reshape(-1,2),'VEC2')
   if k in relief:attrs['TANGENT']=acc(tangent_frame(m),'VEC4')
   i=m.i.reshape(-1)
   if len(m.p)<65536:i=i.astype('uint16')
   ps.append(dict(attributes=attrs,indices=acc(i,'SCALAR'),material=names[k]))
  node=put('nodes',dict(name=gn,mesh=put('meshes',dict(primitives=ps,name=gn))))
  doc['scenes'][0]['nodes'].append(node)
  for name,offset in copies.get(gn,[]):
   dup=put('nodes',dict(name=name,mesh=doc['nodes'][node]['mesh'],translation=gl(offset)))
   doc['scenes'][0]['nodes'].append(dup)
 while len(blob)%4:blob.append(0)
 doc['buffers'].append({'byteLength':len(blob)})
 s=json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode('utf8')
 s+=b' '*(-len(s)%4)
 with DEST.open('wb') as f:
  f.write(struct.pack('<4s4I4s',b'glTF',2,len(blob)+len(s)+28,len(s),0x4e4f534a,s[:4]));f.write(s[4:])
  f.write(struct.pack('<I4s',len(blob),b'BIN\x00'));f.write(blob)
 print('GLB |',DEST,DEST.stat().st_size//1000,'kB |',len(groups),'parts |',sum(len(m.i) for g in groups.values() for m in g.values()),'triangles',flush=True)


