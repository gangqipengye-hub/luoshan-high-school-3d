from mesh import *
import facade as fa
from landing import details
import random
rand=random.Random(33)
rr=rand.uniform
H=3.8;B=4.2;N=14;L=29.4;A=14.4;Z=H*4
RED='ad504b';R2='a34a44';R3='b65c57';WHITE='fff8ef';CREAM='eeece8';GREY='838586';TILE='f4efe7';BLUE='27597c';BLUE2='204c6b';SHADOW='454341';BLACK='262729';ALU='dfe3dc';CON='acafae';WOOD='b67942'
material('paint',.87);material('stucco',.85,0,'stucco',3);material('clay',.79,0,'red',3.8)
material('walk',.32,0,'walk',3.2);material('stone',.74,0,'pave',2.6)
material('grid',.26,0,'tile',1.2);material('floor',.34,0,'floor',1.8)
material('roof',.94,0,'walk',4.5);material('metal',.39,.36)
material('rails',.25,.41);material('glass',.17,.22);material('skyglass',.12,.35)
material('warmglass',.22,.19);material('clear',.13,.06,alpha=.12,twosided=True)
material('oak',.49,0,'wood',.83);material('book',.82);material('chalk',.93)
material('light',.3,glow=[.43,.43,.38]);material('tube',.28,glow=[.56,.57,.51])
material('display',.36);material('ground',.92,0,'stucco',4)
material('lawn',.92,0,'lawn',3);material('foliage',.89,0,'leaf',1.5)
material('fronds',.81,0,None,twosided=True);material('distant',.91,0,'leaf',3)
material('bark',.94,0,'wood',1)
for a in ['board','mural','slogan','award','name','poster','banner','clock']:material(a,.76,0,a)
def rails(a,b,h,shade=BLUE):
 # Bottom shoe, vertical powder-coated bars, continuous round handrail
 x,y=a;r,s=b;u=r-x;v=s-y;t=sqrt(u*u+v*v);m=round(t/.132)
 tube((x,y,h+.106),(r,s,h+.106),.021,BLUE2,'rails',5)
 tube((x,y,h+1.085),(r,s,h+1.085),.049,shade,'rails',10,True)
 for j in range(m+1):
  f=j/m;X=x+f*u;Y=y+f*v
  big=j in (0,m,m//2)
  tube((X,Y,h+.056),(X,Y,h+1.08),.024 if big else .0128,shade if big else BLUE2,'rails',5 if big else 4)
  if big and m>10:
   pole(X,Y,h+.099,.04,.018,'65727b','metal',8,False)
   pole(X,Y,h+1.036,.03,.034,'37658a','rails',7,False)
 if abs(v)>3.1 and x>14.27:
  for yy,direct in [(y,1),(s,-1)]:
   tube((x,yy-direct*.024,h+1.085),(x,yy+direct*.028,h+1.085),.079,'405d70','metal',10,True)
def window(x,y,z,w,h,face=1,cols=3,special=False,outer=False):
 fa.window_trim(x,y,z,w,h,face,cols,outer)
 mat='clear' if special else 'paperGlass'
 poly([(x,y-w/2,z-h/2),(x,y+w/2,z-h/2),(x,y+w/2,z+h/2),(x,y-w/2,z+h/2)],'c4e1ee' if special else '6c92aa',mat)
def plaque(y,z,mirror):
 box(17.077,y,z,.047,.69,.235,BLUE,'metal')
 fa.print_face(17.05,y,z,.66,.21,'name')
def wall(y,w):
 box(17.24,y,1.9,.244,w,3.8,WHITE,'stucco',.69,omit='tbkf')
 box(17.106,y,.655,.027,w,1.27,TILE,'grid',.77,omit='tbkfr')
 box(17.096,y,1.298,.035,w,.023,'efeee3','metal')
 box(17.09,y,.071,.046,w,.142,'656461','walk')
def bayRoom(y,feature,mirror,idx,f):
 # 8.4-m facade module with two doors, upper hopper windows and a tiled dado
 for q in (-1,1):
  wall(y+q*3.944,.512)
  opened=feature or (idx*3+f*5+int(mirror)+int(q)*2)%7==1
  fa.leaf(y+q*3.078,opened,idx+f)
  wall(y+q*1.856,1.226)
 box(17.24,y,1.05,.244,2.492,2.1,WHITE,'stucco',.72,omit='bkf')
 box(17.24,y,3.239,.244,2.491,.592,WHITE,'stucco',.78,omit='tkf')
 box(17.106,y,.655,.027,2.493,1.27,TILE,'grid',.67,omit='tbkfr')
 box(17.096,y,1.298,.035,2.495,.023,'efeee3','metal')
 box(17.09,y,.071,.046,2.496,.142,'656461','walk')
 window(17.213,y,2.524,2.48,.833,-1,4,feature)
 plaque(y-1.762,2.24,mirror)
 fa.extras(y,idx,mirror,f)
 fa.classroom_dividers(y,idx,f,mirror)
 # outer wall red and white, interrupted by large panes
 for dy in [-2.1,2.1]:
  for j in [-1,1]:
   box(25.58,y+dy+1.788*j,1.85,.265,.624,3.7,R3,'clay',1.14)
   box(25.437,y+dy+1.788*j,1.85,.034,.625,3.7,WHITE,'stucco',1)
  box(25.58,y+dy,.434,.27,2.957,.868,CREAM,'stucco',1.1)
  box(25.58,y+dy,3.464,.27,2.957,.666,CREAM,'stucco',1.1)
  if feature:
   window(25.57,y+dy,2.,2.96,2.24,1,4,True,True)
  else:window(25.588,y+dy,2.,2.96,2.24,1,4,False,True)
 if (idx+f+int(mirror))%3!=0:fa.condenser(25.946,y+.018,.987)
def lamp(x,y,z=3.458):
 pole(x,y,z+.031,.198,.092,'b7bcbb','metal',16,False)
 pole(x,y,z-.023,.238,.014,'b6b8ba','metal',20,False)
 pole(x,y,z,.229,.065,'8f9194','metal',18)
 tube((x,y,z-.024),(x,y,z-.086),.218,'f1f5fa','light',22,True,.18)
def pipe(x,y,long):
 pole(x,y,long/2,.071,long,'e7e4d9','paint',10)
 for i in range(4):
  for k in [.29,2.82]:
   pole(x,y,k+i*H,.081,.068,'e9e4d8','metal',12,False)
   pole(x,y,k+i*H-.033,.084,.014,'a2a4a0','metal',12,False)
   box(x+.088,y,k+i*H,.061,.052,.079,'d2d0c5','metal')
   for t in (-1,1):box(x+.002,y+t*.082,k+i*H,.031,.039,.05,'9c9e97','metal')
 tube((x,y,.08),(x-.16,y,.025),.081,'d9d8d3','paint',12)
 tube((x-.164,y,.025),(x-.168,y,.024),.07,'565656','paint',12,True)
 pole(x,y,long+.08,.126,.195,'ede9df','paint',10)
for i in range(1,5):material('floor'+str(i),.51,0,'level'+str(i))
# Each of the four end bays is a stair hall, opening onto a long gallery.
# Coordinates are local to the classroom wing, X toward the exterior.
def wing_plate(f):
 def slab(x0,x1,y0,y1,mat='floor',col='cec5ae'):
  a,b=(x0+x1)/2,(y0+y1)/2
  box(a,b,-.145,x1-x0,y1-y0,.284,'f3eee6','stucco',1.21,omit='t')
  box(a,b,-.018,x1-x0,y1-y0,.036,col,mat,.82,omit='brlkf')
 slab(14.289,17.13,-L,L,'walk','999e9c')
 slab(17.13,25.759,-21,21)
 for s in [-1,1]:
  y0,y1=sorted([21*s,L*s])
  slab(17.13,18.92,y0,y1,'walk','a8a9a4')
  if not f:
   slab(18.92,25.759,y0,y1,'walk','a9a9a4')
  else:
   for u,v in [(21,22.69),(27.71,L)]:
    slab(18.92,25.759,*sorted([s*u,s*v]))
   slab(25.43,25.759,*sorted([s*22.69,s*27.71]))
def stairway(sign,sy,f):
 mirror=sign<0
 name=('西侧 / 左' if mirror else '东侧 / 右')+('1' if sy>0 else '7')+' 楼梯'
 group(name+' / '+str(f+1)+'F 梯厅',y=sy*25.2,z=f*H,mirror=mirror)
 details(sy,f,H)
 for t in [-1,1]:
  # jambs and tile wainscot with the same finish as the classroom exterior
  box(17.24,t*3.307,1.897,.244,1.78,3.794,WHITE,'stucco',.72)
  box(17.105,t*3.307,.653,.027,1.78,1.275,TILE,'grid',.6)
  box(17.095,t*3.307,.067,.044,1.78,.134,'676965','walk')
  box(17.093,t*3.307,1.298,.04,1.78,.021,CREAM)
  box(21.4,t*2.506,1.9,8.094,.202,3.8,WHITE,'stucco',.86)
  if f<3:
   box(20.771,t*2.393,1.404,6.842,.025,2.808,TILE,'grid',.73)
  else:box(21.315,t*2.394,.618,7.893,.024,1.236,TILE,'grid',.77)
  box(25.573,t*3.301,1.904,.276,1.797,3.808,RED,'clay',1.2)
 box(17.242,0,3.22,.249,4.836,.583,WHITE,'stucco',1.02)
 box(17.24,0,2.945,.266,4.838,.055,'c0c0b7','metal')
 box(17.24,0,3.642,.245,4.836,.263,CREAM,'stucco')
 box(21.385,-sy*4.04,1.89,8.184,.117,3.78,CREAM,'stucco',1.17)
 box(17.065,-sy*2.872,1.941,.074,.56,.598,BLUE2,'metal')
 # Sign on the gallery side. Reverse UV order on the mirrored west wing.
 n=(-1,0,0);y=-sy*2.872; x=17.025
 p=[(x,y+.26,1.667),(x,y-.26,1.667),(x,y-.26,2.215),(x,y+.26,2.215)]
 uv=[(0,1),(1,1),(1,0),(0,0)]
 if mirror:uv=[(1-u,v) for u,v in uv]
 poly(p,W,'floor'+str(f+1),uv)
 lamp(18.074,0,3.455)
 # tall glazed openings illuminate the turn of the stair
 box(25.581,0,.401,.264,4.827,.802,CREAM,'stucco',.9)
 box(25.581,0,3.55,.264,4.827,.5,RED,'clay',.83)
 window(25.565,0,2.05,4.81,2.5,1,6,True,True)
 for j in range(2):
  box(25.343,0,1.08+j*.894,.048,4.787,.047,ALU,'metal')
 # three inter-storey links. Block only the absent run at top / ground
 if f==3:
  rails((18.861,-sy*2.397),(18.861,0),0)
  return
 group(name+' / '+str(f+1)+'–'+str(f+2)+'F 梯段',y=sy*25.2,z=f*H,mirror=mirror)
 rise=H/22; tread=.29
 box((22.11+25.43)/2,0,H*.5-.114,3.32,4.812,.228,'d4d0c8','stucco',.69,omit='t')
 box(23.77,0,H*.5-.012,3.32,4.812,.024,'b3b3aa','walk',.62,omit='brlfk')
 # broad terrazzo treads over a sloping concrete stringer
 for k in [0,1]:
  cy=sy*(1 if k else -1)*1.22
  x0=22.11 if k else 18.92;dx=-tread if k else tread
  z0=k*H/2
  for j in range(11):
   x=x0+dx*(j+.5);z=z0+(j+1)*rise
   box(x,cy,z-.116,.29,2.334,.192,'b8b7ad','stucco',.74,omit='tb')
   box(x,cy,z-.012,.29,2.342,.024,'cbcbc2','walk',.69,omit='b')
   box(x-dx*.365,cy,z+.0009,.024,2.284,.0018,'737574','metal')
  # diagonal soffit and solid sides; ends meet the shared half landing
  a=18.92;b=22.11
  u=z0+(H*.5 if k else 0);v=z0+(0 if k else H*.5)
  y1=cy-1.169;y2=cy+1.169
  poly([(a,y1,u-.21),(a,y2,u-.21),(b,y2,v-.21),(b,y1,v-.21)],CREAM,'stucco')
  for t in [1,-1]:
   y=cy+t*1.169
   verts=[(a,y,u-.21),(b,y,v-.21),(b,y,v+.02),(a,y,u+.02)]
   poly(verts if t<0 else verts[::-1],'d2d0c7','stucco')
   # handrail and spacing of the balusters
   y=cy+t*1.102
   for n in range(22):
    x=x0+(n+.5)*dx/2
    bot=z0+(n//2+1)*rise
    top=z0+1.04+(n+.5)*rise/2
    pole(x,y,(bot+top)/2,.026 if n in (0,21) else .014,top-bot,BLUE2,'rails',6,False)
   for delta,r in [(.174,.018),(1.042,.04)]:
    tube((a,y,u+delta),(b,y,v+delta),r,BLUE,'rails',9,True)
 # short return linking both inside handrails at the turn
 tube((22.11,-.118,H/2+1.042),(22.11,.118,H/2+1.042),.04,BLUE,'rails',9,True)
 if f:
  tube((18.92,-.118,1.042),(18.92,.118,1.042),.04,BLUE,'rails',9,True)


def long_wing(sign):
 mirror=sign<0;wing='西侧' if mirror else '东侧'
 for f in range(4):
  h=f*H;pre=wing+' / '+str(f+1)+'F '
  group(pre+'外廊与地面',z=h,mirror=mirror)
  wing_plate(f)
  box(25.77,0,-.14,.148,L*2+.34,.38,RED,'clay',2.8)
  for sy in [-L,L]:box(21.521,sy,1.886,8.58,.21,3.775,RED,'clay',1.5)
  if f==0:
   for j in range(3):
    box(14.225-j*.168,0,-.064-j*.108,.32,2*L,.13,'d7d4c8','stucco',2.2)
  for i in range(N+1):
   y=-L+i*B
   box(14.502,y,1.856,.48,.548,3.718,WHITE,'stucco',.93)
   box(14.255,y,1.865,.198,.655,3.813,RED if i%4 else R2,'clay',1.1,omit='tbr')
   box(14.583,y,.604,.371,.564,1.212,TILE,'grid',.58,omit='bl')
   box(14.59,y,1.222,.39,.584,.034,'fcf9ef','paint')
   box(15.914,y,3.366,2.838,.31,.34,'f4efe6','stucco',1)
   box(14.616,y,.05,.353,.581,.104,'909593','walk',omit='bl')
   box(14.345,y,3.471,.109,.628,.053,'dad7ca','stucco')
   if f==0 and i in (3,6,8,11):fa.pillar_letters(i,y)
   if i==N:continue
   middle=y+B/2
   if i%2==1:lamp(15.945,middle)
   # Sheet metal cable trunking in the gallery.
   box(16.834,middle,2.946,.142,4.189,.018,'6d6c69','metal',omit='tkf')
   box(16.84,middle-.52,3.004,.156,.065,.15,'939592','metal')
   if f:
    box(14.265,middle,-.307,.034,3.57,.041,'833e38','clay')
    box(14.315,middle,-.349,.118,3.558,.029,'e5e3d9','stucco')
   balcony=i in (2,7,12)
   x=12.994 if balcony else 14.414
   if f:
    box(x,middle,-.158,.296,B+.008,.387,RED,'clay',.96)
    box(x-.017,middle,.044,.292,B+.009,.071,'f5ede7','paint')
    rails((x,y+.005 if balcony else y+.27),(x,y+B-(.005 if balcony else .27)),.06)
    if balcony:
     box(13.68,middle,-.151,1.443,B+.08,.293,WHITE,'stucco',1,omit='t')
     box(13.70,middle,-.011,1.428,B,.022,'939896','walk',.6,omit='brlkf')
     for yy in [y+.058,y+B-.058]:
      box(13.683,yy,-.133,1.36,.165,.441,RED,'clay')
      box(13.683,yy,.05,1.36,.18,.081,WHITE)
      rails((x,yy),(14.392,yy),.056)
  # suspended conduit and ceiling hanger rods
  box(16.834,0,3.004,.115,2*L,.128,'535554','metal')
  for sx in (16.79,16.882):tube((sx,-L,3.085),(sx,L,3.085),.023,'797974','metal',6)
  for j in range(N):
   cy=-L+j*B
   box(16.846,cy+.661,2.921,.238,.032,.037,'8b8982','metal')
  for i in range(2*N):pole(16.84,-L+B/2*i+.66,3.287,.012,.543,'858a89','metal',5,False)
  group(pre+'门窗与墙裙',z=h,mirror=mirror)
  for c in range(7):
   if c in (0,6):
    # keep the same seeded colours for all the unaffected classroom windows
    for ext in (False,True,True):
     if not ext:rand.choice(range(4))
     rand.choice(range(4))
    continue
   bayRoom(-L+B+c*2*B,not mirror and f==3 and c==1,mirror,c,f)
  # The upper storey has a bulletin case at each end of the corridor.
  for end in (-1,1):
   stairway(sign,end,f)
 group(wing+' / 女儿墙与雨棚',mirror=mirror)
 fa.parapet(Z,L)
 box(20.02,0,Z-.134,11.58,2*L+.31,.268,WHITE,'stucco',1.35,omit='t')
 box(20.02,0,Z+.009,11.588,2*L+.31,.018,'b1aeaa','roof',2,omit='b')
 for dx in [14.314,25.739]:
  box(dx,0,Z+.208,.316,L*2+.51,.853,RED,'clay',1.64)
  box(dx,0,Z+.658,.372,L*2+.591,.081,TILE,'stucco')
  tube((dx,-L,Z+.914),(dx,L,Z+.914),.016,GREY,'metal',6)
  for j in range(29):pole(dx,-L+j*B/2,Z+.773,.014,.276,GREY,'metal',5,False)
 for sy in [-L,L]:
  box(20.033,sy,Z+.282,11.62,.28,.709,RED,'clay',2)
  box(20.033,sy,Z+.646,11.646,.33,.081,WHITE)
 for i in range(15):
  y=-L+i*B
  if i in (1,5,10,14):pipe(14.052,y-.136,Z+.283)
  if i in (2,5,9,12):
   box(20.019,y,Z+.043,11.21,.106,.071,'d4d0c4','stucco')
  if i not in (2,7,12):continue
  y+=B/2
  box(13.618,y,Z-.135,1.56,B+.38,.329,WHITE,'stucco',1)
  for yy in [y-B*.5-.1,y+B*.5+.1]:
   box(13.6,yy,Z+.286,1.636,.24,1.088,RED,'clay')
  box(12.862,y,Z+.34,.269,B+.648,1.254,RED,'clay',1)
  box(12.862,y,Z+.982,.308,B+.68,.064,TILE)
  if i==7:
   for y2 in [y-2.41,y,y+2.41]:
    for xx in [16.28,20.16]:box(xx,y2,Z+1.099,.24,.23,2.198,WHITE)
   box(18.22,y,Z+2.242,4.78,5.866,.299,R2,'clay')
   box(18.22,y,Z+2.418,4.896,5.933,.06,CREAM)

def bridge(far):
 name='大屏端' if far else '入口端';turn=0 if far else pi
 for f in range(4):
  group(name+' / '+str(f+1)+'F 连廊',z=f*H,turn=turn)
  box(0,L+1.864,-.148,28.606,3.901,.293,CREAM,'stucco',1.2,omit='t')
  box(0,L+1.879,-.012,28.609,3.897,.024,'989b96','walk',.67,omit='brlkf')
  for sign in [-1,1]:
   box(sign*15.717,L+1.971,-.152,2.824,3.706,.294,CREAM,'stucco',1.2,omit='t')
   box(sign*15.717,L+1.977,-.012,2.827,3.709,.024,'989b96','walk',.9,omit='brlkf')
   box(sign*17.114,L+1.966,1.815,.232,3.766,3.63,WHITE,'stucco',1)
   lamp(15.79*sign,L+1.829)
   if f:
    rails((14.58*sign,L+3.798),(17.06*sign,L+3.798),.027)
    box(15.776*sign,L+3.815,-.106,2.635,.202,.31,RED,'clay')
   if f==3:
    box(15.776*sign,L+3.807,H+.145,2.822,.308,.787,RED,'clay')
    box(15.776*sign,L+3.811,H+.556,2.878,.364,.098,CREAM)
  points=[-14.4,-10.53,-6.66,-2.79,2.79,6.66,10.53,14.4]
  for x in points:
   for y in [L+.12,L+3.706]:
    box(x,y,1.816,.44,.493,3.637,CREAM,'stucco',1)
    box(x,y-.258 if y<L+1 else y+.26,1.899,.546,.137,3.815,RED,'clay',1.1)
   box(x,L+1.889,3.394,.243,3.789,.285,WHITE,'stucco')
  for i,(x1,x2) in enumerate(zip(points,points[1:])):
   x=(x1+x2)/2;w=x2-x1
   for y in [L-.013,L+3.80]:
    if i==3 and far and y<L+1:continue
    if f>0:
     box(x,y,-.152,w,.25,.38,RED,'clay',1)
     box(x,y,.062,w,.28,.068,WHITE)
     rails((x1+.205,y),(x2-.205,y),.071)
   if i%2:lamp(x,L+1.733)
  if far:
   box(0,L-.022,1.788,5.649,.428,3.865,'ae4441','clay',.84)
   box(0,L-.189,3.512,5.866,.214,.092,WHITE)
   if f!=1:
    for x in [-.639,.639]:
     box(x,L-.266,1.68,1.193,.123,2.389,ALU,'metal')
     for j in [-.272,.272]:
      box(x+j,L-.336,1.668,.498,.06,2.196,'515858','glass' if f==0 else 'warmglass')
     box(x,L-.371,2.11,1.135,.05,.053,ALU,'metal')
   else:
    box(0,L-.462,1.566,6.82,.6,3.418,'dbdacc','metal')
    box(0,L-.782,1.555,6.632,.046,3.198,'272b29','display')
    for k in (-1,1):
     box(k*3.348,L-.795,1.565,.042,.069,3.267,'868582','metal')
     box(0,L-.796,1.566+k*1.618,6.721,.069,.042,'92948c','metal')
    for k in range(1,8):box((k-4)*.829,L-.809,1.556,.011,.012,3.191,'202222','display',omit='tbk')
    for k in (-1,0,1):box(0,L-.81,1.555+k*.8,6.631,.012,.01,'232624','display')
   for x in [-2.977,2.977]:box(x,L-.277,1.719,.132,.167,3.831,WHITE)
  else:
   # windowed landing on either side of the entrance wing
   for x in [-12.42,12.42,-4.78,4.78]:
    poly([(x-1.74,L+3.77,.36),(x+1.74,L+3.77,.36),(x+1.74,L+3.77,3.465),(x-1.74,L+3.77,3.465)],'b3c9d4','clear')
    box(x,L+3.752,.162,3.523,.19,.352,CREAM,'stucco')
    box(x,L+3.661,.381,3.476,.181,.078,'435869','metal')
    box(x,L+3.69,1.158,3.476,.163,.062,'466078','metal')
    box(x,L+3.68,2.064,1.349,.126,.052,'466078','metal')
    for dx in [-1.722,-.64,.64,1.722]:box(x+dx,L+3.686,1.929,.081,.141,3.159,'455360','metal')
    box(x,L+3.679,2.718,3.456,.15,.066,'455360','metal')
 group(name+' / 连廊屋面',turn=turn)
 box(0,L+1.969,Z-.126,34.341,3.865,.25,WHITE,'stucco',1.48,omit='t')
 box(0,L+1.945,Z+.008,34.353,3.902,.02,'b9b7af','roof',1.45)
 for y in [L-.015,L+3.794]:
  box(0,y,Z+.16,34.383,.303,.794,RED,'clay',1.26)
  box(0,y,Z+.58,34.425,.333,.076,WHITE)
 if far:
  box(0,L-.024,Z+.352,6.07,.346,.959,'ad4544','clay')
  box(0,L-.039,Z+.844,6.2,.391,.097,CREAM)
 else:
  fa.end_block(L,H)
  box(0,L+8.291,7.37,10.98,9.045,15.34,RED,'clay',1.5)
  for f in range(4):
   for x in [-2.8,0,2.8]:
    if not f and x==0:continue
    box(x,L+12.843,f*H+1.841,2.32,.152,2.037,'455e69','skyglass')
    for dx in [-1.18,0,1.18]:box(x+dx,L+12.935,f*H+1.84,.071,.126,2.127,ALU,'metal')
    box(x,L+12.93,f*H+1.12,2.407,.12,.074,TILE)
  box(0,L+8.28,Z+.009,11.103,9.163,.41,WHITE,'stucco')
  box(0,L+8.28,Z+.228,10.918,8.996,.03,'a7a6a5','roof')
# callable from the source build script
def assemble():
 for side in [-1,1]:long_wing(side)
 for flag in [True,False]:bridge(flag)
 fa.standard_interiors()
 print('Main structure ready',flush=True)

