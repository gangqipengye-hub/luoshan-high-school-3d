"""Classroom interiors, hardware and exterior ceramic trim."""
from mesh import *
import mesh
from random import Random
material('notices',.81,0,'notice')
material('calligraphy',.86,0,'pillar')
material('enamel',.31,.17)
material('paperGlass',.22,.10,alpha=.205,twosided=True)
material('windowSeal',.61)
material('blind',.82)
material('skirting',.51,0,'pave',.91)
material('cabinet',.44,.15)
ivory='ebebe3';steel='b9bdba';navy='224962';shadow='494d4e';iron='737a7c'
def print_face(x,y,z,w,h,mat,index=0,total=1,normal=-1):
 p=[(x,y-normal*w/2,z-h/2),(x,y+normal*w/2,z-h/2),(x,y+normal*w/2,z+h/2),(x,y-normal*w/2,z+h/2)]
 uv=[(.006,.992),(.994,.992),(.994,.008),(.006,.008)]
 poly(p,W,mat,[((index+(1-u if mesh.flip else u))/total,v) for u,v in uv])
def window_trim(x,y,z,w,h,face,cols,exterior):
 # One projection behind the other, leaving room for the sliding sash.
 end=w/2
 body='c9cdca' if exterior else 'aeb6b7'
 bx=x+face*.041
 for sign in [-1,1]:
  box(x,y+sign*end,z,.16,.056,h+.043,body,'metal',omit='tb')
  box(x,y,z+sign*h/2,.157,w+.07,.049,body,'metal',omit='lk')
  box(x+face*.079,y,z+sign*(h/2-.016),.025,w+.053,.018,ivory,'enamel',omit='kf')
  box(bx,y,z+sign*(h/2-.032),.045,w-.05,.016,shadow,'windowSeal',omit='bfk')
 if h>1.3:
  box(x,y,z+h*.223,.144,w,.049,body,'metal')
  box(bx,y,z+h*.223-.031,.057,w,.014,shadow,'windowSeal')
 for k in range(1,cols):
  yy=y+w*(k/cols-.5)
  box(x,yy,z,.11,.036,h-.021,body,'metal',omit='tb')
  for s in [-1,1]:box(x+.014,yy+.021*s,z,.077,.011,h-.05,'404344','windowSeal',omit='tb')
  if k%2:
   box(bx,yy+.033,z,.092,.026,h-.024,body,'metal',omit='tb')
   box(bx+.048*face,yy+.033,z-.05,.021,.022,.109,iron,'metal')
   box(bx+.066*face,yy+.061,z-.044,.024,.079,.021,steel,'metal')
 box(x,y,z-h/2-.034,.352,w+.127,.057,'dddcd0','stucco')
 box(x+face*.176,y,z-h/2-.046,.01,w+.117,.012,'8f918b','metal')
def leaf(y,opened,variant):
 # Hardwood leaf: inset bottom field, vision light, aluminium lever, ball hinges.
 wood=['834d34','79462b','75442e','825138'][variant%4]
 edge='6c412d'
 box(17.24,y,3.022,.244,1.225,1.019,'f7f5ec','stucco',.8)
 box(17.24,y,2.315,.05,1.135,.436,'7b8e91','paperGlass',omit='ftbkr')
 for j in (-1,1):
  box(17.208,y+j*.58,1.259,.274,.059,2.518,edge,'oak',omit='tb')
  box(17.071,y+j*.591,1.27,.042,.078,2.54,'965e41','oak')
 for z in (2.516,2.111):box(17.191,y,z,.234,1.151,.058,edge,'oak')
 box(17.189,y,2.309,.104,.04,.376,wood,'oak')
 box(17.185,y,.012,.258,1.098,.024,'9b9a92','metal')
 def part(x,v,z,w,d,h,col,mat='oak',omit=''):
  if opened:box(17.345+.531-v,y+.505+x,z,d,w,h,col,mat,omit=omit)
  else:box(17.188+x,y+v,z,w,d,h,col,mat,omit=omit)
 for k in (-1,1):part(0,k*.482,1.055,.061,.113,2.049,wood)
 part(0,0,1.986,.061,.862,.187,wood)
 part(0,0,.74,.061,.858,1.422,wood)
 part(0,0,1.672,.012,.851,.443,'738080','paperGlass')
 for j in (-1,1):
  part(-.026,.423*j,1.674,.041,.029,.47,'a16949')
  part(-.023,0,1.671+j*.226,.041,.878,.035,'a16949')
  part(-.033,0,.738+j*.539,.022,.822,.032,edge)
  part(-.033,.402*j,.736,.022,.034,1.071,edge)
 part(-.035,0,.102,.017,1.044,.122,'837d72','metal')
 for q in [.307,1.296,1.892]:pole(17.11,y+.55,q,.013,.112,steel,'metal',7,False)
 part(-.037,-.453,1.014,.025,.057,.174,'c6b497','metal')
 part(-.068,-.453,1.058,.048,.022,.031,steel,'metal')
 part(-.1,-.395,1.058,.025,.15,.025,'e3d6b8','metal')
 part(-.053,-.454,.978,.012,.014,.022,'3d3d3a','windowSeal')
def extras(y,idx,mirrored,f):
 # Notice sheet clips, light switches and a short branch from the cable tray.
 q=y+1.892
 box(17.084,q,1.763,.053,.724,1.006,'244763','enamel')
 box(17.053,q,1.763,.022,.681,.967,'bdc8c5','metal')
 print_face(17.039,q,1.763,.651,.935,'notices',(idx+f+(1 if mirrored else 0))%4,4)
 for k in (-1,1):
  box(17.059,y+1.896+k*.281,1.763,.018,.01,.95,steel,'metal')
  box(17.078,y-2.247+k*.053,1.374,.043,.097,.112,'e3e5d7','enamel')
  box(17.053,y-2.247+k*.053,1.374,.017,.054,.071,'f9f8ed','enamel')
 box(17.095,y-2.249,2.237,.037,.043,1.65,'cccec6','enamel')
 box(17.062,y-2.245,2.992,.096,.181,.135,'ced2ce','metal')
 box(16.972,y-2.245,3.022,.177,.051,.052,'858e90','metal')
 # Shadow line where skirting meets the glazed dado.
 box(17.069,y,.145,.008,4.88,.012,'b4b6b2','metal')
def classroom_dividers(y,idx,f,mirror):
 # Shells sit behind true door and window openings. Feature room has its own walls.
 if idx!=1 or mirror or f!=3:
  for d in (-1,1):
   if d==1 and idx!=5:continue
   if not mirror and f==3 and idx==2 and d<0:continue
   box(21.403,y+4.2*d,1.763,8.107,.165,3.526,'ebece9','stucco',1.15)
  box(21.392,y-4.073,1.82,5.527,.085,1.54,'394e46','paint')
  box(21.392,y-3.496,.059,5.81,1.183,.118,'bcb4a6','floor')
  box(21.42,y-3.061,.612,1.32,.592,.954,'9a633c','oak')
  box(21.42,y-3.06,1.109,1.453,.71,.066,'bc804a','oak')
  for d in (-1,1):
   v=y+d*2.1
   fall=.311+.15*((f+idx+d*2+(1 if d==1 else 0))%6)
   box(25.328,v,3.176-fall/2,.026,3.029,fall,'b9d0ce' if idx%3 else 'd7ddd5','blind')
   box(25.314,v,3.176-fall,.041,3.07,.034,steel,'metal')
  for u in [18.765,21.383,24.001]:
   for v in [-2.65,0,2.65]:
    box(u,y+v,3.143,.174,1.555,.07,'ebe8db','metal')
    box(u,y+v,3.104,.144,1.443,.026,'f3edce','light',omit='t')
    for j in (-1,1):box(u,y+v+j*.598,3.351,.013,.021,.357,steel,'metal',omit='tb')
def standard_interiors():
 # Shared glTF meshes keep ordinary classrooms light enough for offline viewing.
 for side in (-1,1):
  for variant in range(2):
   rooms=[(f,i) for f in range(4) for i in range(1,6) if (f+i)%2==variant and (side,f,i)!=(1,3,1)]
   def label(f,i):return ('东侧' if side>0 else '西侧')+' / %dF 教室 %d 桌凳'%(f+1,6-i)
   a,b=rooms[0];name=label(a,b)
   group(name,y=(b-3)*8.4,z=a*3.8,mirror=side<0)
   copies[name]=[(label(f,i),(0,(i-b)*8.4,(f-a)*3.8)) for f,i in rooms[1:]]
   random=Random(810+side*3+variant)
   for row in range(6):
    for dx in [-2.8,-2.08,-1.36,-.36,.36,1.36,2.08,2.8]:
     x=21.4+dx;y=-1.935+.917*row+random.uniform(-.031,.031)
     color=random.choice(['a86e38','94562b','96673e','a86c3d'])
     box(x,y,.743,.688,.488,.046,'bd8452','oak')
     box(x,y-.026,.626,.622,.402,.195,color,'oak',omit='t')
     for s in [-1,1]:
      box(x+s*.276,y,.268,.053,.351,.536,color,'oak',omit='tb')
     box(x,y+.39,.43,.363,.272,.051,color,'oak')
     for s in [-1,1]:box(x+s*.133,y+.39,.218,.032,.169,.436,color,'oak',omit='tb')
     if random.random()<.87:
      h=random.uniform(.11,.284)
      box(x-.123,y-.119,.768+h/2,.294,.183,h,'d7cebc','book',omit='b')
      for j in range(6):
       box(x-.249+j*.05,y-.026,.767+h/2,.045,.006,h+.005,random.choice(['e5ab8e','f7edd2','8191a1','b6c5c7','617f88','974233']),'book',omit='rlbtf')
     if random.random()<.74:box(x+.196,y-.05,.821,.217,.273,.112,'eee7d8','book',omit='b')
def condenser(x,y,z):
 # Exterior split unit and steel shelf. Dark intake behind horizontal louvers.
 box(x,y,z,.375,.94,.613,'e0dfd6','enamel')
 box(x+.19,y-.08,z,.032,.681,.501,'465056','windowSeal')
 for i in range(12):box(x+.211,y-.08,z+(i-5.5)*.043,.04,.686,.016,'babdbb','metal',omit='kf')
 for k in (-1,1):
  box(x,y+.346*k,z-.341,.485,.044,.061,'7d888b','metal')
  tube((x+.14,y+.346*k,z-.359),(x-.194,y+.346*k,z-.643),.019,iron,'metal',5)
 tube((x,y+.485,z-.241),(x,y+.61,z+.063),.033,ivory,'paint',7)
 tube((x,y+.61,z+.063),(x-.21,y+.61,z+.221),.033,ivory,'paint',7)
def pillar_letters(i,y):
 # The upright lettering is inspired by the paper rain photograph.
 slot=[3,6,8,11].index(i)
 for edge in [-1,1]:
  for r in range(3):
   box(14.133,y+edge*(.26+r*.022),7.598,.035,.011,14.927,'a34c48','clay',omit='bt')
 print_face(14.15,y,7.782,.49,13.982,'calligraphy',slot,4)


def parapet(z,L):
 # Continuous flashings, expansion joints and paired roof drainage lines.
 for x in [14.56,25.49]:
  box(x,0,z+.079,.179,2*L-.286,.109,'aaa9a2','metal')
  box(x,0,z+.138,.223,2*L-.301,.022,'c2c4be','metal')
  for j in range(14):
   y=-27.3+4.2*j
   box(x,y,z+.156,.143,.248,.031,iron,'windowSeal')
   for k in range(4):box(x,y+(k-1.5)*.061,z+.173,.164,.022,.013,steel,'metal')
 for x in [16.81,21.1,25.14]:
  box(x,0,z+.023,.027,2*L-.291,.015,'877e72','paint')
 for j in range(13):
  y=-25.2+j*4.2
  box(20.02,y,z+.022,11.24,.03,.016,'868076','paint')
 for side in [-1,1]:
  for j in range(3):
   x=23.65+j*.528;y=side*24.72
   box(x,y,z+.13,.408,.418,.24,'b5b6b1','stucco')
   pole(x,y,z+.344,.108,.31,'b3bab7','metal',12)
   pole(x,y,z+.528,.145,.042,steel,'metal',12)
   tube((x,y,z+.549),(x,y,z+.623),.156,'dae1e0','metal',12,True,.033)
def end_block(L,H):
 # Entrance and flanking sash windows on the occluded side of the short link.
 for s in [-1,1]:
  for f in range(4):
   box(s*5.482,L+8.33,f*H-.136,.183,9.07,.242,'eeebe2','stucco')
   for dy in (6.49,10.32):
    box(s*5.521,L+dy,f*H+1.944,.136,2.42,2.04,'415762','skyglass')
    for j in [-1.21,-.42,.42,1.21]:
     box(s*5.606,L+dy+j,f*H+1.941,.103,.053,2.085,'cdd2cf','metal')
    for dz in [1,2.453,2.963]:
     box(s*5.61,L+dy,f*H+dz,.098,2.449,.054,steel,'metal')
    box(s*5.651,L+dy,f*H+.942,.207,2.565,.07,'d9d8c9','stucco')
  for y in [L+4.065,L+12.516]:
   pole(5.637*s,y,7.693,.076,15.475,'e5e2d6','paint',10)
   for f in range(4):
    pole(5.637*s,y,f*H+.43,.089,.062,steel,'metal',10)
    box(5.56*s,y,f*H+.43,.175,.058,.043,iron,'metal')
 for j in range(3):box(0,L+13.173+j*.301,-.062-j*.107,5.486,.686,.132,'c2bfb3','walk')
 box(0,L+13.601,3.088,5.882,1.986,.251,'e6e5df','stucco')
 box(0,L+13.612,3.211,5.993,2.05,.116,'a54b43','clay')
 for x in [-2.61,2.61]:
  box(x,L+14.27,1.482,.245,.244,2.99,'f0ede5','stucco')
  box(x,L+14.27,.43,.288,.287,.86,'a8a6a1','walk')
 box(0,L+12.95,1.357,3.832,.13,2.673,'2e4149','glass')
 for x in [-1.89,-.938,0,.938,1.89]:box(x,L+13.035,1.35,.082,.088,2.682,steel,'metal')
 for z in [.103,2.262,2.678]:box(0,L+13.038,z,3.886,.093,.079,steel,'metal')
 for x in [-.106,.106]:
  pole(x,L+13.166,1.156,.022,.65,steel,'metal',8)
  for h in [.91,1.401]:tube((x,L+13.013,h),(x,L+13.171,h),.02,steel,'metal',7)

